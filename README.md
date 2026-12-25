# Twiggy Genie

Food ordering for AI assistants: a commerce backend, an MCP server, and the Genie web agent.

**Status:** in progress. Done so far: database schema, dataset seed, guardrail rules and ETA.
Files containing only a `TODO (step N)` comment are not built yet.

## Run the backend

Needs Node 22+ and a Postgres database.

```bash
cd backend
npm install
cp .env.example .env    # then set DATABASE_URL
npm run db:migrate
npm run db:seed         # 120 restaurants, 3,000 dishes; safe to run again
npm run dev             # http://localhost:4000/health
```

Checks: `npm test` and `npm run typecheck`. The tests don't need a database.

## Backend structure

Each feature has one folder in `backend/src`. A request goes through
**routes → controller → service → repository → database**.

The guardrails (`policy/`) are plain functions called by the services, so the web app and
MCP clients get the same rules.
