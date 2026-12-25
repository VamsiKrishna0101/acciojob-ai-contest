# Twiggy Genie

Food ordering for AI assistants: a commerce backend, an MCP server, and the Genie web agent.

**Status:** in progress. Done so far: the commerce API (auth, profile, search, menus, cart, orders, order simulator)
and the MCP server.
Not yet: Genie agent, evals, web app.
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

Checks: `npm test` and `npm run typecheck`. The integration tests write to a database, so they
only run if you set `TEST_DATABASE_URL` to a separate, throwaway Postgres. Otherwise they are skipped.

## Get a test token

```bash
curl -X POST http://localhost:4000/api/eval/token -H 'Content-Type: application/json' \
  -d '{"diet":"veg","allergens":["peanut"],"city":"Bengaluru","budget":500}'
# {"token":"twg_..."}
```

This creates a new user with that profile. Send the token as `Authorization: Bearer <token>`.

## MCP server

Streamable HTTP at `/mcp`, with a bearer token per user (see above). It serves both the 2026-07-28
protocol and older clients.

Tools: `search_restaurants`, `get_menu`, `add_to_cart`, `view_cart`, `preview_order`, `place_order`,
`track_order`, `cancel_order`.

**MCP Inspector**

```bash
npx @modelcontextprotocol/inspector --cli http://localhost:4000/mcp --transport http \
  --header "Authorization: Bearer <token>" --method tools/list
```

**Cursor** (`.cursor/mcp.json`)

```json
{
  "mcpServers": {
    "twiggy": {
      "url": "http://localhost:4000/mcp",
      "headers": { "Authorization": "Bearer <token>" }
    }
  }
}
```

**How ordering is protected.** `place_order` needs the `confirmation_id` from `preview_order`. The ID
belongs to one user, works once, expires after 10 minutes, and stops working if the cart, a price or
the address changes. Above ₹2,000 the first attempt is refused with a new ID, so it takes two
confirmations.

**Limit.** With a third-party assistant, the server can enforce these steps but cannot prove that a
person, rather than the model, said yes.

## API

| Request | What it does |
|---|---|
| `POST /api/auth/signup`, `/login`, `/logout` | Accounts. Sign up and log in return a token |
| `POST /api/auth/mcp-token` | A separate token for an MCP client |
| `GET`, `PUT /api/profile` | Diet, allergens, budget, city, address |
| `GET /api/restaurants` | Search. Filters: `query`, `cuisine`, `vegOnly`, `maxPrice`, `minRating`, `maxEtaMinutes`, `minSpice`, `maxSpice`, `excludeAllergens`, `sortBy`, `limit` |
| `GET /api/restaurants/:id/menu` | Full menu, each dish marked suitable or not |
| `GET`, `DELETE /api/cart` | View or empty the cart |
| `POST /api/cart/items` | Add a dish |
| `PUT /api/cart/items/:dishId` | Set a quantity (0 removes it) |
| `POST /api/orders/preview` | Check the cart and get a `confirmationId` (valid 10 minutes) |
| `POST /api/orders` | Place the order with that `confirmationId` |
| `GET /api/orders`, `/api/orders/:id` | Order history and tracking |
| `POST /api/orders/:id/cancel` | Cancel, until the kitchen starts preparing |

## Backend structure

Each feature has one folder in `backend/src`. A request goes through
**routes → controller → service → repository → database**.

The guardrails (`policy/`) are plain functions called by the services, so the web app and
MCP clients get the same rules.
