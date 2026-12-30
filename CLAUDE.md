# CLAUDE.md

Real-time chat that scales horizontally: Socket.IO + Redis pub/sub + Kafka + Postgres.
Yarn 1 workspaces with Turborepo. Read `docs/SYSTEM_DESIGN.md` for the message flow.

## Layout

- `apps/server/src`
  - `index.ts` startup, `/health`, shutdown
  - `config.ts` every environment variable
  - `message.ts` message shape and input validation
  - `services/socket.ts` socket events
  - `services/kafka.ts` producer and database-writing consumer
  - `services/redis.ts`, `services/prisma.ts`
- `apps/server/prisma` schema and migrations
- `apps/web` Next.js 14 app router; `context/SocketProvider.tsx` owns the socket
- `docker/`, `Dockerfile`, `docker-compose.yml` production; `docker-compose.dev.yml` local services
- `scripts/smoke-test.mjs` end-to-end test
- `packages/` shared ESLint and TypeScript config

## Commands

```sh
yarn install
yarn dev                                  # needs the dev services and apps/server/.env
yarn test
yarn workspace web lint
docker compose up -d --build              # needs POSTGRES_PASSWORD
node scripts/smoke-test.mjs               # stops and starts Postgres; never run on production
```

## Socket protocol

- `event:message` `{username, message}`, ack `{ok}` or `{ok:false, error}`
- `event:history` ack `{ok, messages}`
- server emits `message` with a JSON string `{id, username, text, createdAt}`

## Rules that must stay true

- Only the server that receives a message produces it to Kafka. Never produce from the
  Redis subscriber, or each server copy writes a duplicate.
- The consumer must throw when saving fails, so Kafka retries. Inserts must stay idempotent.
- Treat all socket payloads as `unknown` and validate them.
- Schema changes need a new Prisma migration; never edit an applied one.
- The web app is same-origin in production. Do not hardcode a server URL.
- Caddy (`docker/Caddyfile`) reaches the apps by the aliases `relaychat-web` and `relaychat-server`. Plain names
  can collide with other apps on Dokploy's shared network.
- The client and server both use the `websocket` transport only.
