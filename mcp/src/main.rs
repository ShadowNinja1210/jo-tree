//! Runs the server on this computer: `cargo run`.

#[tokio::main]
async fn main() -> Result<(), Box<dyn std::error::Error>> {
    let port = std::env::var("PORT").unwrap_or_else(|_| "8787".to_string());
    let listener = tokio::net::TcpListener::bind(format!("127.0.0.1:{port}")).await?;
    println!("JoTree MCP server on http://{}/mcp", listener.local_addr()?);

    axum::serve(
        listener,
        jotree_mcp::app(
            jotree_mcp::allowed_hosts(),
            jotree_mcp::Token::from_env(),
            jotree_mcp::JoTree::new(jotree_mcp::Api::from_env()),
        ),
    )
    .with_graceful_shutdown(async {
        let _ = tokio::signal::ctrl_c().await;
    })
    .await?;
    Ok(())
}
