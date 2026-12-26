//! Calls the tools against a stand-in for JoTree's API on a local port.

use std::sync::{Arc, Mutex};

use axum::{Router, body::Body, extract::State, http::Request, http::StatusCode};
use http_body_util::BodyExt;
use jotree_mcp::{Api, JoTree, Token};
use serde_json::{Value, json};
use tower::ServiceExt;

const MCP_TOKEN: &str = "test-token-that-is-long-enough-to-count";
const API_TOKEN: &str = "secret-jotree-token";

/// What the fake API received: "METHOD path?query body".
/// `Arc<Mutex<..>>` lets the server task and the test share one list.
type Seen = Arc<Mutex<Vec<String>>>;

async fn fake_api(State(seen): State<Seen>, request: Request<Body>) -> (StatusCode, String) {
    let (parts, body) = request.into_parts();
    let expected = format!("Bearer {API_TOKEN}");
    if parts
        .headers
        .get("authorization")
        .and_then(|v| v.to_str().ok())
        != Some(&expected)
    {
        return (
            StatusCode::UNAUTHORIZED,
            json!({"error": "Unauthorized"}).to_string(),
        );
    }
    let body = body.collect().await.unwrap().to_bytes();
    let body = String::from_utf8_lossy(&body);
    let line = format!("{} {} {body}", parts.method, parts.uri);
    seen.lock().unwrap().push(line.trim_end().to_string());

    if parts.uri.path().contains("JT-404") {
        return (
            StatusCode::NOT_FOUND,
            json!({"error": "Ticket not found"}).to_string(),
        );
    }
    let reply = if parts.uri.path().ends_with("/comments") {
        json!([{"body": "first"}])
    } else {
        json!({"key": "JT-8"})
    };
    (StatusCode::OK, reply.to_string())
}

async fn start_fake() -> (String, Seen) {
    let seen = Seen::default();
    let app = Router::new().fallback(fake_api).with_state(seen.clone());
    // Port 0 asks the system for any free port.
    let listener = tokio::net::TcpListener::bind("127.0.0.1:0").await.unwrap();
    let url = format!("http://{}", listener.local_addr().unwrap());
    tokio::spawn(async move { axum::serve(listener, app).await.unwrap() });
    (url, seen)
}

/// Sends one MCP message to the server and returns its reply.
async fn send(api: Result<Api, String>, message: Value) -> Value {
    let request = Request::post("/mcp")
        .header("authorization", format!("Bearer {MCP_TOKEN}"))
        .header("host", "localhost")
        .header("content-type", "application/json")
        .header("accept", "application/json, text/event-stream")
        .body(Body::from(message.to_string()))
        .unwrap();
    let token = Token::new(Some(MCP_TOKEN.to_string()));
    let app = jotree_mcp::app(vec!["localhost".to_string()], token, JoTree::new(api));
    let response = app.oneshot(request).await.unwrap();
    let bytes = response.into_body().collect().await.unwrap().to_bytes();
    serde_json::from_slice(&bytes).unwrap()
}

/// Calls one tool and returns its text and whether it reported an error.
async fn call(api: Result<Api, String>, tool: &str, arguments: Value) -> (String, bool) {
    let message = json!({
        "jsonrpc": "2.0", "id": 1, "method": "tools/call",
        "params": {"name": tool, "arguments": arguments}
    });
    let reply = send(api, message).await;
    let text = reply["result"]["content"][0]["text"]
        .as_str()
        .unwrap_or_else(|| panic!("no text in {reply}"));
    assert!(!text.contains(API_TOKEN), "the token leaked: {text}");
    (text.to_string(), reply["result"]["isError"] == json!(true))
}

#[tokio::test]
async fn each_tool_calls_the_matching_route() {
    let (url, seen) = start_fake().await;
    let calls = [
        ("list_projects", json!({}), "GET /api/projects"),
        (
            "create_project",
            json!({"key": "ab", "name": "Second"}),
            r#"POST /api/projects {"key":"AB","name":"Second"}"#,
        ),
        (
            "list_tickets",
            json!({"project": "jt", "status": "growing"}),
            "GET /api/projects/JT/tickets?status=growing",
        ),
        (
            "create_ticket",
            json!({"project": "JT", "title": "New", "priority": "high", "type": "bug"}),
            r#"POST /api/projects/JT/tickets {"priority":"high","title":"New","type":"bug"}"#,
        ),
        (
            "update_ticket",
            json!({"ticket": "jt-8", "status": "tree"}),
            r#"PATCH /api/tickets/JT-8 {"status":"tree"}"#,
        ),
        (
            "add_comment",
            json!({"ticket": "JT-8", "body": "Done"}),
            r#"POST /api/tickets/JT-8/comments {"body":"Done"}"#,
        ),
    ];
    for (tool, arguments, expected) in calls {
        let api = Api::new(&url, API_TOKEN);
        let (text, is_error) = call(api, tool, arguments).await;
        assert!(!is_error, "{tool}: {text}");
        assert_eq!(
            seen.lock().unwrap().pop().as_deref(),
            Some(expected),
            "{tool}"
        );
    }
}

#[tokio::test]
async fn an_unknown_ticket_type_never_reaches_jotree() {
    let (url, seen) = start_fake().await;
    let message = json!({
        "jsonrpc": "2.0", "id": 1, "method": "tools/call",
        "params": {"name": "update_ticket", "arguments": {"ticket": "JT-8", "type": "chore"}}
    });
    let reply = send(Api::new(&url, API_TOKEN), message).await;
    assert_eq!(reply["result"]["isError"], json!(true), "{reply}");
    assert!(seen.lock().unwrap().is_empty());
}

#[tokio::test]
async fn the_top_priorities_are_sent_as_jotree_spells_them() {
    let (url, seen) = start_fake().await;
    for priority in ["veryhigh", "highest"] {
        let arguments = json!({"ticket": "JT-8", "priority": priority});
        let (text, is_error) = call(Api::new(&url, API_TOKEN), "update_ticket", arguments).await;
        assert!(!is_error, "{text}");
        let sent = format!(r#"PATCH /api/tickets/JT-8 {{"priority":"{priority}"}}"#);
        assert_eq!(seen.lock().unwrap().pop(), Some(sent));
    }
}

#[tokio::test]
async fn get_ticket_includes_the_comments() {
    let (url, _) = start_fake().await;
    let (text, _) = call(
        Api::new(&url, API_TOKEN),
        "get_ticket",
        json!({"ticket": "JT-8"}),
    )
    .await;
    let ticket: Value = serde_json::from_str(&text).unwrap();
    assert_eq!(ticket["comments"][0]["body"], "first");
}

#[tokio::test]
async fn problems_are_reported_as_tool_errors() {
    let (url, seen) = start_fake().await;
    let ticket = |key: &str| json!({"ticket": key});

    let (text, is_error) = call(Api::new(&url, API_TOKEN), "get_ticket", ticket("JT-404")).await;
    assert!(is_error && text.contains("404: Ticket not found"), "{text}");

    let (text, is_error) = call(Api::new(&url, "wrong"), "list_projects", json!({})).await;
    assert!(is_error && text.contains("rejected"), "{text}");

    let (text, is_error) = call(Api::new(&url, ""), "list_projects", json!({})).await;
    assert!(is_error && text.contains("no JOTREE_API_TOKEN"), "{text}");

    // A key that tries to reach another route never leaves the server.
    seen.lock().unwrap().clear();
    let (_, is_error) = call(
        Api::new(&url, API_TOKEN),
        "get_ticket",
        ticket("JT-1/../.."),
    )
    .await;
    assert!(is_error);
    assert!(seen.lock().unwrap().is_empty());
}

#[test]
fn the_token_is_only_sent_over_https_or_to_this_machine() {
    assert!(Api::new("http://jo-tree.example", API_TOKEN).is_err());
    assert!(Api::new("https://jo-tree.example", API_TOKEN).is_ok());
    assert!(Api::new("http://localhost:3000", API_TOKEN).is_ok());
}
