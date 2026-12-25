//! Sends real MCP requests to the app, without opening a network port.

use axum::{body::Body, http::Request};
use http_body_util::BodyExt;
use jotree_mcp::{Api, JoTree, Token};
use serde_json::{Value, json};
use tower::ServiceExt;

const TOKEN: &str = "test-token-that-is-long-enough-to-count";

async fn send(host: &str, message: Value) -> (u16, String) {
    let header = format!("Bearer {TOKEN}");
    send_with(Some(TOKEN), Some(&header), host, message).await
}

async fn send_with(
    configured: Option<&str>,
    authorization: Option<&str>,
    host: &str,
    message: Value,
) -> (u16, String) {
    let mut builder = Request::post("/mcp");
    if let Some(value) = authorization {
        builder = builder.header("authorization", value);
    }
    let request = builder
        .header("host", host)
        .header("content-type", "application/json")
        .header("accept", "application/json, text/event-stream")
        .body(Body::from(message.to_string()))
        .unwrap();
    let token = Token::new(configured.map(String::from));
    let jotree = JoTree::new(Api::new("http://127.0.0.1:1", "unused"));
    let app = jotree_mcp::app(vec!["localhost".to_string()], token, jotree);
    let response = app.oneshot(request).await.unwrap();
    let status = response.status().as_u16();
    let bytes = response.into_body().collect().await.unwrap().to_bytes();
    (status, String::from_utf8(bytes.to_vec()).unwrap())
}

#[tokio::test]
async fn lists_every_tool() {
    let message = json!({"jsonrpc": "2.0", "id": 1, "method": "tools/list"});
    let (status, body) = send("localhost", message).await;
    assert_eq!(status, 200, "{body}");
    let reply: Value = serde_json::from_str(&body).unwrap();
    let mut names: Vec<&str> = reply["result"]["tools"]
        .as_array()
        .unwrap()
        .iter()
        .map(|tool| tool["name"].as_str().unwrap())
        .collect();
    names.sort();
    let expected = [
        "add_comment",
        "create_project",
        "create_ticket",
        "get_ticket",
        "list_projects",
        "list_tickets",
        "ping",
        "update_ticket",
    ];
    assert_eq!(names, expected);
}

#[tokio::test]
async fn ping_answers() {
    let message = json!({
        "jsonrpc": "2.0", "id": 2, "method": "tools/call",
        "params": {"name": "ping", "arguments": {}}
    });
    let (status, body) = send("localhost", message).await;
    assert_eq!(status, 200, "{body}");
    let reply: Value = serde_json::from_str(&body).unwrap();
    assert_eq!(reply["result"]["content"][0]["text"], "pong");
}

#[tokio::test]
async fn rejects_an_unknown_host() {
    let message = json!({"jsonrpc": "2.0", "id": 3, "method": "tools/list"});
    let (status, _) = send("evil.example", message).await;
    assert_eq!(status, 403);
}

fn list_tools() -> Value {
    json!({"jsonrpc": "2.0", "id": 4, "method": "tools/list"})
}

#[tokio::test]
async fn rejects_a_missing_or_wrong_token() {
    let wrong = format!("Bearer {}", "x".repeat(TOKEN.len()));
    for sent in [None, Some(wrong.as_str()), Some(TOKEN), Some("Bearer ")] {
        let (status, body) = send_with(Some(TOKEN), sent, "localhost", list_tools()).await;
        assert_eq!(status, 401, "{sent:?}: {body}");
    }
}

#[tokio::test]
async fn refuses_everything_without_a_usable_token() {
    for configured in [None, Some(""), Some("short")] {
        let sent = configured.map(|value| format!("Bearer {value}"));
        let (status, _) = send_with(configured, sent.as_deref(), "localhost", list_tools()).await;
        assert_eq!(status, 503, "{configured:?}");
    }
}
