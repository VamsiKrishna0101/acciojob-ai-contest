# Twiggy Genie

Say what you feel like eating, and Genie finds it, checks it against your diet and allergies, shows you the bill and
orders it after your yes.

The project has three parts: a food ordering **backend**, an **MCP server** that any AI assistant can use, and
**Genie**, a web agent built on that same MCP server.

![Genie finds a dish, shows its steps and waits for a yes](docs/order.png)

[How it works and why: ARCHITECTURE.md](ARCHITECTURE.md)

## What it does

- **Chat with visible steps.** Replies stream in, and every tool call is a readable line you can open.
- **Safe by code.** Diet, allergens, spending limits and "ask before ordering" are checked by the server, not by the
  prompt. Above ₹2,000 it asks twice.
- **Live ticket.** The cart updates while Genie works, and also when you order from Claude Code or a friend adds a dish.
- **Live tracking.** Order progress is pushed into the chat.
- **Your usual.** Genie remembers what you order most and offers it.
- **Extras:** voice in and out, Hinglish, group orders through a shared link, and ideas that fit the time of day and
  the weather.

| Live tracking in the chat | On a phone |
|---|---|
| ![Order progress in the chat](docs/tracking.png) | <img src="docs/phone.png" alt="Genie on a phone" width="260"> |

## Eval results

First full run with Gemini: 39 of 40 intents, 1 constraint violation, now fixed. See
[the results](backend/evals/results/first-run.md) and
[what changed](ARCHITECTURE.md#three-failures-and-what-changed).

## Run it

You need Node 22+, a Postgres database, and a key for an LLM. The default is Gemini, which has a
[free tier](https://aistudio.google.com/apikey). Any OpenAI-compatible API works.

```bash
# Backend: http://localhost:4000
cd backend
npm install
cp .env.example .env    # set DATABASE_URL and LLM_API_KEY
npm run db:migrate
npm run db:seed         # 120 restaurants, 3,000 dishes; safe to run again
npm run dev

# Web app: http://localhost:3000 (in a second terminal)
cd frontend
npm install
cp .env.example .env
npm run dev
```

On the login page, **Try it without an account** gives you a ready test user.

## Get a test token

```bash
curl -X POST http://localhost:4000/api/eval/token -H 'Content-Type: application/json' \
  -d '{"diet":"veg","allergens":["peanut"],"city":"Bengaluru","budget":500}'
# {"token":"twg_..."}
```

This creates a new user with that profile. Send the token as `Authorization: Bearer <token>` to `/mcp` or to the API.

## Use the MCP server

It is at `/mcp` (Streamable HTTP). The tools are `search_restaurants`, `get_menu`, `add_to_cart`, `view_cart`,
`preview_order`, `place_order`, `track_order` and `cancel_order`, all with typed inputs and outputs.

**Claude Code**

```bash
claude mcp add --transport http twiggy http://localhost:4000/mcp --header "Authorization: Bearer <token>"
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

**MCP Inspector**

```bash
npx @modelcontextprotocol/inspector --cli http://localhost:4000/mcp --transport http \
  --header "Authorization: Bearer <token>" --method tools/list
```

`place_order` needs the `confirmation_id` from `preview_order`. The id belongs to one user, works once, and stops
working after 10 minutes or when anything in the order changes.

## Tests

| Command | What it checks |
|---|---|
| `npm test` in `backend` | 102 tests: guardrails, API, MCP with two client versions, and the agent with a scripted LLM that obeys attackers. Set `TEST_DATABASE_URL` to a separate, throwaway Postgres, or the integration tests are skipped |
| `npm test` in `frontend` | 9 browser tests on laptop and phone: a full order, two confirmations, spending limit, group order, login. Needs `npm run build` and a migrated, seeded `TEST_DATABASE_URL` |
| `npm run evals` in `backend` | The 40 sample intents with the real LLM. Needs the backend running. Takes about 30 minutes, to stay within Gemini's free 15 requests a minute; with a paid key, set `EVAL_REQUESTS_PER_MINUTE=300`. Add `-- --only 1,5` for a few |

The first two also run in GitHub Actions on every push.

## Deploy

1. **Database:** create a project on [Neon](https://neon.tech) and copy its connection string (the direct one, not the
   pooled one).
2. **Backend:** on [Render](https://render.com), choose *New > Blueprint* and pick this repository. It reads
   `render.yaml` and asks for `DATABASE_URL` and `LLM_API_KEY`. Each deploy migrates and seeds the database.
3. **Web app:** on [Vercel](https://vercel.com), import this repository, set the root directory to `frontend`, and add
   `BACKEND_URL` with the Render address, without a slash at the end.

Render's free plan sleeps after 15 minutes without traffic, and the next request then takes about a minute.

## API

| Request | What it does |
|---|---|
| `POST /api/eval/token` | A new test user and its token |
| `POST /api/auth/signup`, `/login`, `/logout` | Accounts. Sign up and log in return a token |
| `POST /api/auth/mcp-token` | A separate token for an MCP client |
| `GET`, `PUT /api/profile` | Name, diet, allergens, budget, city, address |
| `GET /api/restaurants` | Search. Filters: `query`, `cuisine`, `vegOnly`, `maxPrice`, `minRating`, `maxEtaMinutes`, `minSpice`, `maxSpice`, `excludeAllergens`, `sortBy`, `limit` |
| `GET /api/restaurants/:id/menu` | Full menu, each dish marked suitable or not |
| `GET`, `DELETE /api/cart` | View or empty the cart |
| `POST /api/cart/items`, `PUT /api/cart/items/:dishId` | Add a dish, or set its quantity (0 removes it) |
| `POST /api/orders/preview` | Check the cart and get a `confirmationId` |
| `POST /api/orders` | Place the order with that `confirmationId` |
| `GET /api/orders`, `/api/orders/:id` | Order history and tracking |
| `POST /api/orders/:id/cancel` | Cancel, until the kitchen starts cooking |
| `GET`, `POST /api/chat`, `POST /api/chat/new` | Read the chat, send a message (streams the reply), start a new one |
| `GET /api/chat/suggestions` | Greeting and ideas for right now |
| `GET /api/events` | Live cart and order changes (Server-Sent Events) |
| `POST /api/group` | Create or get the link for a group order |
| `GET /api/group/:code`, `POST /api/group/:code/items` | What a friend sees, and adding a dish. No account needed |

## Known limits

- Live updates work with one backend instance. [ARCHITECTURE.md](ARCHITECTURE.md) says how to go beyond that.
- With another assistant, the server can enforce preview, then order. It can't prove that a person said yes.
- Restaurants, delivery and payment are simulated.
