# JoTree

A Jira-style ticket board for all my projects. Next.js (App Router), TypeScript and MongoDB.

## Run locally

You need Node 24, pnpm 10 and a MongoDB Atlas cluster that allows your IP address.

```sh
pnpm install
cp .env.example .env   # then fill in MONGODB_URI and JOTREE_API_TOKEN
pnpm dev               # http://127.0.0.1:3000
```

`/api/health` shows whether the database is connected. The web app has no login yet,
so it listens only on this computer.

## Using the board

Open the app, create a project, then add tickets. Drag a card by its handle, or use the
status menu on the card. Select a card's title to edit the ticket, comment on it or delete it.

## API

Every request needs `Authorization: Bearer $JOTREE_API_TOKEN` (`/api/health` does not).

| Method and path | Does |
|---|---|
| `GET`, `POST /api/projects` | List or create projects (`key`, `name`, `description`) |
| `GET`, `PATCH`, `DELETE /api/projects/JT` | Read, change or delete a project and its tickets |
| `GET`, `POST /api/projects/JT/tickets` | List (`?status=seed`) or create tickets |
| `GET`, `PATCH`, `DELETE /api/tickets/JT-1` | Read, change or delete a ticket |
| `GET`, `POST /api/tickets/JT-1/comments` | List or add comments (`body`) |

A ticket has a `title`, `description`, `status` (`seed`, `sapling`, `growing`, `tree`) and
`priority` (`low`, `medium`, `high`, `urgent`). Errors come back as `{ "error": "..." }`.

## Checks

Tests use the `jotree_test` database and clear it, never your real data.

```sh
pnpm test
pnpm typecheck
pnpm build
```

## Local MongoDB instead of Atlas

Run `docker compose up -d` and use the local address from `.env.example`.
