//! Wires the MCP server to HTTP. Both entry points (local and Vercel) use this.

mod api;
mod auth;
mod server;

use std::sync::Arc;

use axum::{Router, middleware};
use rmcp::transport::streamable_http_server::{
    StreamableHttpServerConfig, StreamableHttpService, session::local::LocalSessionManager,
};

pub use api::Api;
pub use auth::Token;
pub use server::JoTree;

/// Host names this server answers to. `rmcp` rejects any other `Host` header.
pub fn allowed_hosts() -> Vec<String> {
    let mut hosts: Vec<String> = ["localhost", "127.0.0.1", "::1"].map(String::from).to_vec();
    // Vercel sets the first two; the third is for a custom domain.
    for name in [
        "VERCEL_URL",
        "VERCEL_PROJECT_PRODUCTION_URL",
        "MCP_ALLOWED_HOSTS",
    ] {
        if let Ok(value) = std::env::var(name) {
            let listed = value.split(',').map(str::trim).filter(|h| !h.is_empty());
            hosts.extend(listed.map(String::from));
        }
    }
    hosts
}

/// The whole HTTP application.
pub fn app(hosts: Vec<String>, token: Token, jotree: JoTree) -> Router {
    // Stateless: Vercel may send each request to a different instance, so
    // nothing can be remembered between requests.
    let config = StreamableHttpServerConfig::default()
        .with_legacy_session_mode(false)
        .with_json_response(true)
        .with_allowed_hosts(hosts);

    let mcp = StreamableHttpService::new(
        // Called for each request; cloning is cheap.
        move || Ok(jotree.clone()),
        Arc::new(LocalSessionManager::default()),
        config,
    );

    // `/mcp` is the public address; on Vercel the function is at `/api/mcp`.
    Router::new()
        .route_service("/mcp", mcp.clone())
        .route_service("/api/mcp", mcp)
        .route_layer(middleware::from_fn_with_state(token, auth::require_token))
}
