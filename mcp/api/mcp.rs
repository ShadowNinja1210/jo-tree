//! Runs the same server as a Vercel Function.

use tower::ServiceBuilder;
use vercel_runtime::{Error, axum::VercelLayer, run};

#[tokio::main]
async fn main() -> Result<(), Error> {
    let app = jotree_mcp::app(
        jotree_mcp::allowed_hosts(),
        jotree_mcp::Token::from_env(),
        jotree_mcp::JoTree::new(jotree_mcp::Api::from_env()),
    );
    run(ServiceBuilder::new().layer(VercelLayer::new()).service(app)).await
}
