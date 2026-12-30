# System design

## The problem

One WebSocket server only knows its own clients. With several servers, a message
received by server A must also reach the users connected to server B. Saving every
message straight to the database also ties chat speed to database health.

## Architecture

```mermaid
flowchart LR
  B[Browser] --> P[nginx proxy]
  P -->|pages| W[Next.js web]
  P -->|WebSocket| S[Chat servers x N]
  S <-->|publish / subscribe| R[(Redis)]
  S -->|produce| K[(Kafka)]
  K -->|consume| S
  S -->|save, read history| D[(PostgreSQL)]
```

| Part | Job |
| --- | --- |
| nginx | One public address. Spreads connections over the server copies. |
| Next.js | Serves the chat page. |
| Chat server | Holds WebSocket connections, checks input, and saves messages. |
| Redis pub/sub | Copies each message to every server. Stores nothing. |
| Kafka | Durable queue between "message sent" and "message saved". |
| PostgreSQL | Permanent history. |

## Sending a message, step by step

```mermaid
sequenceDiagram
  participant A as Sender
  participant S1 as Server 1
  participant K as Kafka
  participant R as Redis
  participant S2 as Server 2
  participant B as Other user
  participant DB as PostgreSQL
  A->>S1: event:message {username, message}
  S1->>S1: rate limit and validate, add id and time
  S1->>K: produce
  S1->>R: publish
  R->>S1: deliver
  R->>S2: deliver
  S1->>A: message
  S2->>B: message
  S1->>A: ack ok
  K->>S1: consume (one server in the group)
  S1->>DB: insert, skip if the id exists
```

1. The sender's server checks the input and gives the message an id and a time.
2. It writes the message to Kafka. If this fails, the sender gets an error.
3. It publishes to Redis. Every server sends the message to its own clients.
4. One consumer in the group `chat-db-writer` reads it from Kafka and saves it.

## Loading history

On every connect or reconnect the browser sends `event:history`. The server returns
the newest 50 messages. The browser merges them with live messages by id.

## Design decisions

- **Only the receiving server produces to Kafka.** If every subscriber did it, N servers
  would write each message N times.
- **Kafka may deliver twice.** The insert skips existing ids, so duplicates are harmless.
- **One topic partition.** This keeps messages in order. Only one server consumes at a
  time, and another takes over if it stops.
- **WebSocket transport only.** Socket.IO's polling fallback would need sticky sessions.
  The cost: networks that block WebSockets cannot connect.
- **Database outage.** The insert throws, the offset is not committed, and Kafka retries.

## Failure behaviour

| Down | Effect |
| --- | --- |
| One chat server | Its users reconnect to another and reload history. |
| PostgreSQL | Live chat works. History fails. Messages wait in Kafka, then get saved. |
| Kafka | Sending fails with an error. |
| Redis | Messages are saved but not delivered live. They appear after a reload. |

## Limits and next steps

- A user who connects in the moment between a message being sent and saved may miss it
  until the next reconnect. A recent-message list in Redis would close this gap.
- Kafka, Redis and Postgres are single copies on one machine. This scales the chat
  servers, not the whole system, and it is not highly available.
- Kafka keeps messages for 7 days by default. A database outage longer than that loses data.
- No login, rooms or message deletion. The rate limit is per connection, not per person.
- Database backups are not set up.
