# JoTree

A Jira-style ticket board for all my projects. Next.js (App Router), TypeScript and MongoDB.

## Run locally

You need Node 24, pnpm 10 and a MongoDB Atlas cluster that allows your IP address.

```sh
pnpm install
cp .env.example .env   # then fill in the values it lists
pnpm dev               # http://127.0.0.1:3000
```

`/api/health` shows whether the database is connected. Sign in with `JOTREE_PASSWORD`; a
sign-in lasts 30 days, and changing the password signs everyone out.

## Using the board

Create a project, then add tickets. Drag a card with the mouse, or use its menu (on a
phone, "Move to"); a move can be undone. Columns sort by priority, then oldest first, and
Tree shows the ten most recently changed until you ask for older ones. A ticket opens
beside the board at `/projects/JT/tickets/JT-8`, and saves each field as you leave it.

Press `?` for the keyboard shortcuts.

The design is in `docs/jt-11-wireframes.html`.

## GitHub commits and builds

Set the project's repository (`owner/name`) on its board. A ticket then lists commits whose
message contains the ticket key, from the newest 300 on the default branch.

A card and its ticket also show a build badge: Passing, Running or Failing. It combines the
latest run of each Actions workflow whose branch or commit message has the ticket key with
the commit status of the ticket's newest commit. It never changes the ticket's status, and
is hidden when GitHub cannot be read.

A private repository needs a fine-grained, read-only token with access to Contents, Actions
and Commit statuses. Set `GITHUB_TOKEN_<OWNER>` (for example `GITHUB_TOKEN_REFACTRIX`), or
`GITHUB_TOKEN` as the fallback, in `.env` and in Vercel.

## API

Every request needs `Authorization: Bearer $JOTREE_API_TOKEN` (`/api/health` does not). A
session from `POST /api/session` works in place of the token; it lasts 30 days, and changing
the password ends it. The app uses that, so the token never leaves the server side.

| Method and path | Does |
|---|---|
| `POST /api/session` | Sign in with `password`; returns `token` and `expiresAt` |
| `GET`, `POST /api/projects` | List or create projects (`key`, `name`, `description`, `repo`) |
| `GET`, `PATCH`, `DELETE /api/projects/JT` | Read, change or delete a project and its tickets |
| `GET`, `POST /api/projects/JT/tickets` | List (`?status=seed`) or create tickets |
| `GET`, `PATCH`, `DELETE /api/tickets/JT-1` | Read, change or delete a ticket |
| `GET`, `POST /api/tickets/JT-1/comments` | List or add comments (`body`) |
| `GET /api/tickets/JT-1/commits` | GitHub commits that mention the ticket |

A ticket has a `title`, `description`, `status` (`seed`, `sapling`, `growing`, `tree`) and
`priority` (`low`, `medium`, `high`, `veryhigh`, `highest`). Errors come back as `{ "error": "..." }`.

## Android app

The app is in `mobile/` (Expo). Run these from that folder.

- `pnpm start` opens it in Expo Go on an emulator or phone. Set `EXPO_PUBLIC_API_URL`
  to use a server other than the live one (`http://10.0.2.2:3000` is this computer, seen
  from the emulator).
- `eas build -p android --profile preview` makes an APK to install.
- `eas update --channel preview --environment preview --message "..."` sends changes to
  installed apps. They download when the app opens and apply the next time it opens.
- After adding a native library or upgrading Expo, raise `version` in `app.json` and
  build a new APK. An update only reaches apps with the same version.

## Checks

Tests use the `jotree_test` database and clear it, never your real data.

```sh
pnpm test
pnpm typecheck
pnpm build
```

## Local MongoDB instead of Atlas

Run `docker compose up -d` and use the local address from `.env.example`.
