# JoTree MCP server

A remote MCP server for Claude, written in Rust with the official `rmcp` SDK.
So far it has one tool, `ping`.

## Run it

```sh
cd mcp
cargo run    # http://127.0.0.1:8787/mcp
cargo test
```

Live at https://jotree-mcp.vercel.app/mcp.

## Token

Every request needs `Authorization: Bearer <token>`. The server reads the
expected value from `MCP_AUTH_TOKEN` (at least 32 characters) and refuses
everything while it is unset.

Make one in PowerShell; it goes to the clipboard without being shown:

```powershell
$b = New-Object byte[] 32
[Security.Cryptography.RandomNumberGenerator]::Create().GetBytes($b)
-join ($b | ForEach-Object { $_.ToString('x2') }) | Set-Clipboard
```

1. Vercel, project `jotree-mcp`, Settings, Environment Variables: add
   `MCP_AUTH_TOKEN` for Production, marked Sensitive. Then redeploy.
2. Claude, Settings, Connectors, Add custom connector: the address above, with
   the request header `Authorization` set to `Bearer <token>`.

## Layout

| File            | What it holds                              |
| --------------- | ------------------------------------------ |
| `src/server.rs` | The tools                                  |
| `src/auth.rs`   | The token check                            |
| `src/lib.rs`    | HTTP settings and routes                   |
| `src/main.rs`   | Starts the server on this computer         |
| `api/mcp.rs`    | Starts the same server as a Vercel Function |

The server is stateless, because Vercel may send each request to a different
instance. It only answers to known `Host` names; add a custom domain with
`MCP_ALLOWED_HOSTS`.

This token only lets Claude reach the server. The server will use a different
one, `JOTREE_API_TOKEN`, to reach JoTree.
