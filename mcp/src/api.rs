//! Talks to JoTree's HTTP API. This is the only place the API token is used.

use std::time::Duration;

use reqwest::{Client, Method, Url, redirect};
use serde_json::Value;

const DEFAULT_URL: &str = "https://jo-tree.vercel.app";

/// A configured connection to JoTree.
///
/// There is deliberately no `#[derive(Debug)]`: without it, the compiler refuses
/// any attempt to print this struct, so the token cannot end up in a log.
#[derive(Clone)]
pub struct Api {
    base: Url,
    token: String,
    client: Client,
}

impl Api {
    /// Reads `JOTREE_URL` and `JOTREE_API_TOKEN` from the environment.
    pub fn from_env() -> Result<Self, String> {
        let url = std::env::var("JOTREE_URL").unwrap_or_else(|_| DEFAULT_URL.to_string());
        let token = std::env::var("JOTREE_API_TOKEN").unwrap_or_default();
        Self::new(&url, &token)
    }

    pub fn new(url: &str, token: &str) -> Result<Self, String> {
        let token = token.trim();
        if token.is_empty() {
            return Err(
                "The MCP server has no JOTREE_API_TOKEN, so it cannot reach JoTree.".into(),
            );
        }

        // `map_err` swaps the library's error for our own message.
        let base = Url::parse(url.trim()).map_err(|_| "JOTREE_URL is not a valid address.")?;
        let local = matches!(base.host_str(), Some("localhost" | "127.0.0.1" | "[::1]"));
        if base.scheme() != "https" && !local {
            return Err("JOTREE_URL must use https, or the token would travel unencrypted.".into());
        }

        let client = Client::builder()
            .timeout(Duration::from_secs(15))
            // A redirect could send the token somewhere else.
            .redirect(redirect::Policy::none())
            .build()
            .map_err(|_| "Could not set up the HTTP client.")?;

        Ok(Self {
            base,
            token: token.to_string(),
            client,
        })
    }

    pub async fn get(&self, path: &str) -> Result<Value, String> {
        self.send(Method::GET, path, None).await
    }

    pub async fn post(&self, path: &str, body: Value) -> Result<Value, String> {
        self.send(Method::POST, path, Some(body)).await
    }

    pub async fn patch(&self, path: &str, body: Value) -> Result<Value, String> {
        self.send(Method::PATCH, path, Some(body)).await
    }

    async fn send(&self, method: Method, path: &str, body: Option<Value>) -> Result<Value, String> {
        let url = self.base.join(path).map_err(|_| "Bad request path.")?;
        let writes = method != Method::GET;

        let mut request = self.client.request(method, url).bearer_auth(&self.token);
        if let Some(body) = body {
            request = request.json(&body);
        }

        // If a write gets no answer, JoTree may still have done it. Say so, so
        // that nobody blindly repeats it and creates a duplicate.
        let lost = |what: &str| {
            if writes {
                format!("{what} The change may or may not have been saved: check before retrying.")
            } else {
                what.to_string()
            }
        };

        let response = request
            .send()
            .await
            .map_err(|_| lost("JoTree did not answer."))?;
        let status = response.status();

        if status.is_success() {
            return response
                .json()
                .await
                .map_err(|_| lost("JoTree sent a reply that could not be read."));
        }

        if status.as_u16() == 401 {
            return Err("JoTree rejected the MCP server's JOTREE_API_TOKEN.".into());
        }
        // JoTree reports problems as {"error": "..."}.
        let reply: Value = response.json().await.unwrap_or_default();
        let reason = reply["error"].as_str().unwrap_or("no details");
        Err(format!("JoTree answered {}: {reason}", status.as_u16()))
    }
}

/// Accepts `jt` or `JT` and returns `JT`. Anything else is refused.
pub fn project_key(input: &str) -> Result<String, String> {
    let key = input.trim().to_ascii_uppercase();
    let valid = (2..=10).contains(&key.len())
        && key.starts_with(|c: char| c.is_ascii_uppercase())
        && key.chars().all(|c| c.is_ascii_alphanumeric());
    if valid {
        Ok(key)
    } else {
        Err("A project key is 2-10 letters or digits, such as JT.".into())
    }
}

/// Accepts `jt-8` and returns `JT-8`. Anything else is refused.
pub fn ticket_key(input: &str) -> Result<String, String> {
    let wrong = || "A ticket key looks like JT-8.".to_string();
    let (project, number) = input.trim().split_once('-').ok_or_else(wrong)?;
    let project = project_key(project).map_err(|_| wrong())?;
    if number.is_empty() || !number.chars().all(|c| c.is_ascii_digit()) {
        return Err(wrong());
    }
    Ok(format!("{project}-{number}"))
}
