# JoTree MCP server

A remote MCP server for Claude, written in Rust with the official `rmcp` SDK.
So far it has one tool, `ping`.

## Run it

```sh
cd mcp
cargo run    # http://127.0.0.1:8787/mcp
cargo test
```

## Layout

| File            | What it holds                              |
| --------------- | ------------------------------------------ |
| `src/server.rs` | The tools                                  |
| `src/lib.rs`    | HTTP settings and routes                   |
| `src/main.rs`   | Starts the server on this computer         |
| `api/mcp.rs`    | Starts the same server as a Vercel Function |

The server is stateless, because Vercel may send each request to a different
instance. It only answers to known `Host` names; add a custom domain with
`MCP_ALLOWED_HOSTS`.

There is no authentication yet. Do not add tools that read or change tickets
until there is.
