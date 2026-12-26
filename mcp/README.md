# JoTree MCP server

A remote MCP server for Claude, written in Rust with the official `rmcp` SDK.
It calls JoTree's HTTP API and never touches MongoDB.

| Tool             | What it does                                  |
| ---------------- | --------------------------------------------- |
| `list_projects`  | All projects                                  |
| `create_project` | New project                                   |
| `list_tickets`   | A project's tickets, optionally one column    |
| `get_ticket`     | One ticket with its comments                  |
| `create_ticket`  | New ticket                                    |
| `update_ticket`  | Change title, description, status, priority or type |
| `add_comment`    | Comment on a ticket                           |
| `ping`           | Check the server is reachable                 |

There is no delete tool.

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
2. Claude, Settings, Connectors, Add custom connector: the address above,
   sign-in method "API key", send as `Authorization: Bearer`, then paste the
   token on its own.

## Layout

| File            | What it holds                              |
| --------------- | ------------------------------------------ |
| `src/server.rs` | The tools                                  |
| `src/api.rs`    | Calls to JoTree                            |
| `src/auth.rs`   | The token check                            |
| `src/lib.rs`    | HTTP settings and routes                   |
| `src/main.rs`   | Starts the server on this computer         |
| `api/mcp.rs`    | Starts the same server as a Vercel Function |

The server is stateless, because Vercel may send each request to a different
instance. It only answers to known `Host` names; add a custom domain with
`MCP_ALLOWED_HOSTS`.

## Reaching JoTree

The token above only lets Claude reach this server. The server uses a second
one, `JOTREE_API_TOKEN`, to reach JoTree: add it to the `jotree-mcp` project
(Production, Sensitive) with the same value the web app has, then redeploy. It
is only ever sent in the request header, never returned or logged.

`JOTREE_URL` changes which JoTree is used (default
https://jo-tree.vercel.app). It must use https, except on this computer.
