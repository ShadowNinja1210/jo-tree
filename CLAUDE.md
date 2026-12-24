# JoTree

A Jira-style ticket board for all my projects. Runs locally first.

## Stack
- Next.js (App Router) with TypeScript and MongoDB Atlas, one app at the repo root.
  Connection string is `MONGODB_URI` in `.env`; never commit or print it.
- Web UI must be mobile-friendly.
- JT-8: MCP server in Rust with the official `rmcp` SDK, in `mcp/`. It calls
  JoTree's HTTP API with authentication, never MongoDB directly, and must work
  as a remote connector for Claude. Explain the Rust code along the way; I'm
  learning it.
- JT-10, later: React Native (Expo) app using the same API.

## Tickets
- JT-1 project skeleton
- JT-2 projects and tickets API
- JT-3 drag-and-drop board (Seed, Sapling, Growing, Tree)
- JT-4 ticket page with comments
- JT-5 GitHub commits shown on each ticket
- JT-8 Rust MCP server
- JT-10 Expo app

Each ticket has a title, description, status and priority.

## Rules
- One branch per ticket.
- Small commits, with the ticket key in every message.
- Author is ShadowNinja1210. No AI attribution.
- Merge into `main` once it works.
- After every ticket, push.
