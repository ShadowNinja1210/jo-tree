//! Lets a request through only if it carries the right token.

use std::sync::Arc;

use axum::{
    extract::{Request, State},
    http::{StatusCode, header},
    middleware::Next,
    response::{IntoResponse, Response},
};
use subtle::ConstantTimeEq;

/// Shorter tokens are too easy to guess, so they count as "not configured".
const MIN_TOKEN_LENGTH: usize = 32;

/// The expected token, or `None` if the server has no usable one.
#[derive(Clone)]
pub struct Token(Option<Arc<str>>);

impl Token {
    pub fn new(value: Option<String>) -> Self {
        let value = value
            .map(|v| v.trim().to_string())
            .filter(|v| v.len() >= MIN_TOKEN_LENGTH);
        Self(value.map(Arc::from))
    }

    /// Reads `MCP_AUTH_TOKEN` from the environment.
    pub fn from_env() -> Self {
        Self::new(std::env::var("MCP_AUTH_TOKEN").ok())
    }
}

/// Runs before the MCP service on every request.
pub async fn require_token(State(token): State<Token>, request: Request, next: Next) -> Response {
    let Some(expected) = token.0 else {
        let reason = "The server has no MCP_AUTH_TOKEN of at least 32 characters";
        return (StatusCode::SERVICE_UNAVAILABLE, reason).into_response();
    };

    let sent = request
        .headers()
        .get(header::AUTHORIZATION)
        .and_then(|value| value.to_str().ok())
        .and_then(|value| value.strip_prefix("Bearer "));

    match sent {
        // `ct_eq` takes the same time wherever the first wrong character is,
        // so response times do not help anyone guess the token.
        Some(sent) if bool::from(sent.as_bytes().ct_eq(expected.as_bytes())) => {
            next.run(request).await
        }
        _ => (
            StatusCode::UNAUTHORIZED,
            [(header::WWW_AUTHENTICATE, "Bearer")],
            "Missing or wrong token",
        )
            .into_response(),
    }
}
