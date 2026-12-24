//! The MCP server itself: which tools exist and what they do.

use rmcp::{handler::server::wrapper::Parameters, schemars, tool, tool_handler, tool_router};
use serde::Deserialize;

/// The server. It holds no data yet; the JoTree API client will live here later.
#[derive(Clone, Default)]
pub struct JoTree;

/// Arguments of the `ping` tool.
#[derive(Deserialize, schemars::JsonSchema)]
pub struct PingParams {
    /// Optional text to send back.
    pub message: Option<String>,
}

#[tool_router]
impl JoTree {
    #[tool(
        description = "Check that the JoTree MCP server is reachable.",
        annotations(read_only_hint = true)
    )]
    fn ping(&self, Parameters(PingParams { message }): Parameters<PingParams>) -> String {
        match message {
            Some(text) => format!("pong: {text}"),
            None => "pong".to_string(),
        }
    }
}

#[tool_handler(name = "jotree", instructions = "Tools for the JoTree ticket board.")]
impl rmcp::ServerHandler for JoTree {}
