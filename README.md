# JoTree

A Jira-style ticket board for all my projects. Next.js (App Router), TypeScript and MongoDB.

## Run locally

You need Node 24, pnpm 10 and a MongoDB Atlas cluster that allows your IP address.

```sh
pnpm install
cp .env.example .env   # then put your Atlas connection string in .env
pnpm dev               # http://127.0.0.1:3000
```

`/api/health` shows whether the database is connected. The app has no login yet,
so it listens only on this computer.

## Checks

```sh
pnpm test
pnpm typecheck
pnpm build
```

## Local MongoDB instead of Atlas

Run `docker compose up -d` and use the local address from `.env.example`.
