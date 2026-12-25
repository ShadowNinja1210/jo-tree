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
- JT-6 login: protect all web pages and server actions, only I can access
- JT-7 deploy to Vercel with MongoDB Atlas, only after JT-6 is merged
- JT-8 Rust MCP server
- JT-9 optional home-server copy
- JT-10 Expo app
- JT-11 UI redesign, following `docs/jt-11-wireframes.html`
- JT-14 one GitHub token per account, and build status on tickets (never changes
  a ticket's status)
- JT-15 more depth and colour on the board; layout and behaviour unchanged
- JT-16 the whole ticket card opens the ticket
- JT-17 the ticket opens as a centred dialog on wide screens
- JT-18 to JT-21 the closer-to-Jira redesign, following `docs/jt-18-wireframes.html`:
  stage colours, columns and cards; top bar, project header and Settings tab;
  ticket dialog; phone screens
- JT-22 what is left to match `docs/jt-22-board-mockup.html`

Each ticket has a title, description, status and priority.

## Rules
- One branch per ticket.
- Small commits, with the ticket key in every message.
- Author is ShadowNinja1210. No AI attribution.
- Merge into `main` once it works.
- After every ticket, push.
