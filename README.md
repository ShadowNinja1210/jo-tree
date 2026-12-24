# JoTree

A Jira-style ticket board for all my projects. Next.js (App Router), TypeScript and MongoDB.

## Run locally

You need Node 24, pnpm 10 and Docker Desktop (running).

```sh
pnpm install
cp .env.example .env.local
docker compose up -d   # MongoDB on 127.0.0.1:27017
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

Stop MongoDB with `docker compose down`. Your data stays in a Docker volume.
