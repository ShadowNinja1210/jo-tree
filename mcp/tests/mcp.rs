//! Sends real MCP requests to the app, without opening a network port.

use axum::{body::Body, http::Request};
use http_body_util::BodyExt;
use serde_json::{Value, json};
use tower::ServiceExt;

async fn send(host: &str, message: Value) -> (u16, String) {
    let request = Request::post("/mcp")
        .header("host", host)
        .header("content-type", "application/json")
        .header("accept", "application/json, text/event-stream")
        .body(Body::from(message.to_string()))
        .unwrap();
    let app = jotree_mcp::app(vec!["localhost".to_string()]);
    let response = app.oneshot(request).await.unwrap();
    let status = response.status().as_u16();
    let bytes = response.into_body().collect().await.unwrap().to_bytes();
    (status, String::from_utf8(bytes.to_vec()).unwrap())
}

#[tokio::test]
async fn lists_the_ping_tool() {
    let message = json!({"jsonrpc": "2.0", "id": 1, "method": "tools/list"});
    let (status, body) = send("localhost", message).await;
    assert_eq!(status, 200, "{body}");
    let reply: Value = serde_json::from_str(&body).unwrap();
    assert_eq!(reply["result"]["tools"][0]["name"], "ping");
}

#[tokio::test]
async fn ping_echoes_the_message() {
    let message = json!({
        "jsonrpc": "2.0", "id": 2, "method": "tools/call",
        "params": {"name": "ping", "arguments": {"message": "hi"}}
    });
    let (status, body) = send("localhost", message).await;
    assert_eq!(status, 200, "{body}");
    let reply: Value = serde_json::from_str(&body).unwrap();
    assert_eq!(reply["result"]["content"][0]["text"], "pong: hi");
}

#[tokio::test]
async fn rejects_an_unknown_host() {
    let message = json!({"jsonrpc": "2.0", "id": 3, "method": "tools/list"});
    let (status, _) = send("evil.example", message).await;
    assert_eq!(status, 403);
}
