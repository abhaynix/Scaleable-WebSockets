# Scalable Chat

A real-time chat app that runs on several server copies at once.

**Stack:** Next.js, Socket.IO, Node.js, Redis, Kafka, PostgreSQL (Prisma), Docker.

How it works: [docs/SYSTEM_DESIGN.md](docs/SYSTEM_DESIGN.md)

## Features

- Real-time messages across all server copies
- Usernames and chat history (last 50 messages)
- Messages are queued in Kafka, so a short database outage does not lose them
- Input validation and rate limiting
- Health check and graceful shutdown

There is **no login**. Anyone who can open the site can read the history and use any name.

## Run with Docker

Needs Docker with Compose, and about 2 GB of free memory.

```sh
cp .env.example .env      # then set POSTGRES_PASSWORD
docker compose up -d --build
```

Open http://localhost:3000. Run more chat servers with `SERVER_REPLICAS=3`.

## Deploy on Dokploy

1. Create a **Compose** service and connect this repository. Compose path: `docker-compose.yml`.
2. In **Environment**, set `POSTGRES_PASSWORD` (generate with `openssl rand -hex 24`).
   Set `APP_PORT` to a free port if 3000 is taken on the server.
3. In **Domains**, add your domain for the `proxy` service, container port `80`, with HTTPS on.
4. Deploy.

Notes:

- Postgres stores the password when its volume is first created. Changing
  `POSTGRES_PASSWORD` later causes error `P1000`. Change it inside Postgres too.
- `APP_PORT` is also opened on the server itself, without HTTPS. Block it in your firewall.

## Local development

Needs Node.js 20.6+ and Yarn 1.

```sh
yarn install
docker compose -f docker-compose.dev.yml up -d
cp apps/server/.env.example apps/server/.env
(cd apps/server && yarn prisma migrate deploy)
yarn dev
```

Web: http://localhost:3000. Server: http://localhost:8000/health.

## Tests

```sh
yarn test                      # unit tests
node scripts/smoke-test.mjs    # end to end, with the Docker stack running
```

The smoke test stops and restarts Postgres, so do not run it against a live deployment.
GitHub Actions runs both on every pull request.
