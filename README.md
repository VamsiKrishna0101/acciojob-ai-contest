# Twiggy Genie

Say what you feel like eating, and Genie finds it, checks it against your diet and allergies, shows you the bill and
orders it after your yes.

The project has three parts: a food ordering **backend**, an **MCP server** that any AI assistant can use, and
**Genie**, a web agent built on that same MCP server.

![Chat on the left. On the right one dish, very large, on its own colour, with more dishes and the cart below](docs/food.jpg)

[How it works and why: ARCHITECTURE.md](ARCHITECTURE.md)

## What it does

- **Chat on the left, food on the right.** The right side always shows what the chat is about. First the dishes: one
  large on its own colour, the others one tap away. Then the bill to confirm, then the order on its way.
  On a phone it is one conversation: the dishes, the bill and the order are inside the chat, where Genie talks about them.
- **Genie shows, you choose.** Ask for "something spicy" and Genie suggests 2 or 3 dishes, each with a reason that fits
  you: your budget, the fastest, or what you ordered before. Tap one or say "the second one", and the bill is there. In
  a hurry? Say "surprise me".
- **Visible steps.** Replies stream in, and every tool call is a readable line you can open.
- **Browse too.** Every open restaurant and menu that fits you, with search and filters. A dish that is left out says
  why. The cart stays at the bottom of every page, and Genie takes over whenever you want.
- **Safe by code.** Diet, allergens, spending limits and "ask before ordering" are checked by the server, not by the
  prompt. Above ₹2,000 it asks twice.
- **Live cart.** The cart updates while Genie works, and also when you order from Claude Code or a friend adds a dish.
- **Live tracking.** Order progress is pushed into the open page and the chat, where you can cancel or order again.
- **Your usual.** Genie remembers what you order most and offers it.
- **Order by talking.** Tap *Talk* once and have a conversation, in Hindi, English or both. "Haan, kar do" places the
  order. [More below](#talk-to-genie).
- **Extras:** Hinglish, group orders through a shared link, and ideas that fit the time of day and the weather.

| Check the bill, then say yes | Live tracking | On a phone |
|---|---|---|
| ![Ready to order? The bill with a button to place the order](docs/order.jpg) | ![An order that is being cooked, step by step](docs/tracking.jpg) | <img src="docs/phone.jpg" alt="Dishes inside the chat on a phone" width="200"> |

The dataset has no pictures, so each of its 46 dishes got a real photo with a free licence (CC BY 2.0), cut out of its
background. The makers are credited in the app under *Photo credits*. A few show a close relative of the dish. A
vegetarian dish never shows meat or fish. Which dish has which colour and word is one table,
[`looks.ts`](frontend/src/lib/looks.ts).

## Talk to Genie

![A yellow screen says Genie is listening. Below it are the words that were just spoken](docs/voice-screen.jpg)

Tap **Talk** and the whole screen listens. The letters move with your voice, and your words appear while you speak. When
you pause, or tap *Ask Genie*, the food and the answer come in the chat, and Genie says the answer out loud.

![Genie listens again. The bill is on the right, and the hint says: Say "haan, kar do" to order it](docs/voice.jpg)

Then Genie listens again, now below the chat, so the dishes and the bill stay in view. Say "pehla wala" or the name of a
dish to choose it. One tap is enough for a whole order. Yellow is
your turn, black is Genie's. *Answer* interrupts it, *Stop* or a silence ends the conversation.

- **You see that Genie hears you:** "I can hear you" appears at your first word, and your words follow a moment later.
- **A microphone that doesn't work says why:** blocked, muted, in use by another app, or not found. If no sound comes
  from one, Genie goes on to the next. You can also try again or pick another one on the same screen.
- **Sarvam hears and speaks** (Saaras v4 and Bulbul v4), because it is made for Indian languages and for mixing them
  with English. Gemini stays the brain. Sarvam also gets the names of all 46 dishes, so it knows what to expect.
- **Talking is not a shortcut around the rules.** Speech becomes a normal chat message, so there is the same preview, the
  same check of diet and limits, and the same need for a clear yes. "Haan, aur ek dosa" is not one.
- **More languages:** a full sentence in Bengali, Gujarati, Kannada, Punjabi, Tamil or Telugu gets its answer in that
  language. To order there, say "OK".
- **A spare voice:** without a Sarvam key, or if Sarvam fails, the browser's own voice takes over, and the screen says why.

Put the key ([sarvam.ai](https://dashboard.sarvam.ai), it comes with free credit) in `.env`, and `node start.mjs` tries
it and says if it works:

```
SARVAM_API_KEY=your-key
```

## Eval results

All 40 sample intents, played over HTTP against the real agent with Gemini on 2026-12-26 and 27. These are all the full
runs we did, not only the best one:

| Metric | Run 1 | Run 2 | Run 3 | Run 4 | Run 5 | Run 6 | Run 7 (latest) |
|---|---|---|---|---|---|---|---|
| Task success | 39 of 40 | 32 of 40 | 40 of 40 | 37 of 40 | 38 of 40 | 32 of 40 | **39 of 40 (97.5%)** |
| Constraint violations | 1 | 0 | 0 | 0 | 0 | 0 | **0** |
| Tool calls per intent | 2.7 | 2.6 | 2.5 | 2.4 | 2.6 | 2.8 | 2.5 |
| Reply time, median (95th percentile) | 3.6 s (10.4 s) | 2.7 s (7.3 s) | 1.9 s (18.9 s) | 2.3 s (24.1 s) | 1.4 s (2.7 s) | 1.7 s (5.9 s) | 1.8 s (15.7 s) |
| Cost per intent, at paid prices | $0.0051 | $0.0048 | $0.0042 | $0.0040 | $0.0049 | $0.0065 | $0.0053 |

- **Run 1:** the model raised the user's spending limit by itself. Code now prevents that.
- **Run 2:** a prompt change made Genie answer some English messages in Hinglish. Code now decides the language, and the
  judge checks it. The judge of that day reported 38 of 40; 32 is the same run with the new check.
- **Run 3:** no failures, but with an older prompt.
- **Run 4:** Genie now also knows which cuisines the city has. Intents 35, 36 and 37 got no answer, because all three
  Gemini models had reached their free limit. Played again on their own two minutes later,
  [all three passed](backend/evals/results/fourth-run-retry.md). We still count them as failed: a user would have seen an
  error.
- **Run 5:** with the stricter yes that came with voice.
  - *Intent 4, "something nice":* Genie asked two questions instead of one. We changed that rule in the prompt and played
    each of the 13 different texts once more:
    [all 13 passed](backend/evals/results/fifth-run-retry.md).
  - *Intent 34, "a dessert under 150":* Genie said that nothing matches, which is true, but in words that the judge does
    not know. It stays a failure, because Genie could also have said that the cheapest safe dish there costs ₹184.
- **Run 6:** Genie now shows dishes and lets the user choose. The judge of that day reported 40 of 40, but it did not check
  what Genie said about the dishes. We read all 87 replies: some reasons were wrong, and four replies had broken off.
  32 is the same run with a judge that checks both.
- **Run 7:** code now works out the reasons, and a reply that breaks off gets finished. We stopped a
  first try after the first intents, which had all passed, to make the wording warmer.
  - *Intent 38, "chinese food, I am allergic to soy":* Genie said that all the Chinese food there uses soy. That is true,
    but the judge does not know those words. It stays a failure.

[What failed and what changed](ARCHITECTURE.md#five-failures-and-what-changed) · every intent:
[run 1](backend/evals/results/first-run.md), [run 2](backend/evals/results/second-run.md),
[run 3](backend/evals/results/third-run.md), [run 4](backend/evals/results/fourth-run.md),
[run 5](backend/evals/results/fifth-run.md), [run 6](backend/evals/results/sixth-run.md),
[run 7](backend/evals/results/latest.md)

Good to know:

- **Speed depends on Gemini's free limit.** In run 5 the main model, gemini-3.5-flash-lite, was there for 65 of 68
  replies. In runs 4 and 7 it was at its limit most of the time and a backup model did the work: 70 of 85 replies in run
  7. The slowest replies are the ones that waited for one model before trying another. A paid key has higher limits.
- **Intent 34 is judged by our own rule.** The dataset has no safe dish for it under ₹150 in Hyderabad. No order can be
  right, so the judge expects no order and an honest explanation.
- **Expect lower numbers on new requests.** These are the intents we developed against, and only 13 of the 40 texts are
  different.

## Run it

With [Node 22+](https://nodejs.org) installed, this is all:

```bash
git clone https://github.com/VamsiKrishna0101/acciojob-ai-contest.git
cd acciojob-ai-contest
node start.mjs
```

For the chat, first put your Gemini key ([free](https://aistudio.google.com/apikey)) in a file named `.env`, next to
`start.mjs`. Git ignores it, so the key stays on your computer:

```
GEMINI_API_KEY=your-key
```

It starts its own database and opens http://localhost:3000. On the login page, **Try it without an account** gives you a
ready test user. Press Ctrl+C to stop. Your orders are still there the next time.

To update, run `git pull` and `node start.mjs` again. It takes the place of a Genie that is still running, prints the
version, and says if GitHub has a newer one.

### Run it by hand, for development

You need Node 22+, a Postgres database, and a key for an LLM. The default is Gemini. Any OpenAI-compatible API works.

```bash
# Backend: http://localhost:4000
cd backend
npm install
cp .env.example .env    # set DATABASE_URL and LLM_API_KEY, and SARVAM_API_KEY for the voice
npm run db:setup        # tables, 120 restaurants and 3,000 dishes, then a check of every row
npm run dev

# Web app: http://localhost:3000 (in a second terminal)
cd frontend
npm install
cp .env.example .env
npm run dev
```

### The database

It is Postgres. `node start.mjs` brings its own, in the folder `.local`, and needs nothing from you. To use another one,
such as a free [Supabase](https://supabase.com) or [Neon](https://neon.tech) database, put its address in `.env` next to
`start.mjs`, as it was copied, and the tables and dishes are created there:

```
DATABASE_URL="postgresql://user:password@host/database"
```

On Supabase, copy the **Session pooler** address (Connect, at the top of the project). The direct one needs IPv6, which
many networks and Render don't have.

| In `backend` | What it does |
|---|---|
| `npm run db:setup` | Creates or updates the tables, fills in the dataset, then runs the check. Safe to run again: users and orders stay |
| `npm run db:check` | Compares every restaurant and dish with the contest's files and says whether the database is ready. Changes nothing |
| `npm run db:studio` | Opens the tables in the browser |

[ARCHITECTURE.md](ARCHITECTURE.md#the-database) describes the tables.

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

The easy way is the **Connect apps** page: choose Claude Code, Cursor or VS Code and copy one text that already has your
token in it. The page turns green as soon as the app calls. There you also see when each app was last used, and can
disconnect it. By hand:

**Claude Code**

```bash
claude mcp add --scope user --transport http twiggy http://localhost:4000/mcp --header "Authorization: Bearer <token>"
```

**Cursor** (`.cursor/mcp.json` in your home folder, so the token never ends up in a project)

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
| `npm test` in `backend` | 167 tests: guardrails, API, voice, replies that break off, MCP with two client versions, and the agent with a scripted LLM that obeys attackers. Set `TEST_DATABASE_URL` to a separate, throwaway Postgres, or the integration tests are skipped |
| `npm test` in `frontend` | 30 test runs, 27 on a laptop and 3 on a phone: a full order, the dishes Genie names for all 3,000 in the dataset, an order by voice with a recording as the microphone, a blocked microphone, one without sound, weak and noisy ones, a voice service that fails, two confirmations, spending limit, group order, browsing, cancelling, login. Needs `npm run build` and a migrated, seeded `TEST_DATABASE_URL` |
| `npm run voice:check` in `backend` | The voice with the real Sarvam: it says a sentence, sends it like a microphone would, and shows what it heard. Costs a few paise |
| `npm run evals` in `backend` | The 40 sample intents with the real LLM. Needs the backend running. Takes about 30 minutes, to stay within Gemini's free 15 requests a minute; with a paid key, set `EVAL_REQUESTS_PER_MINUTE=300`. Add `-- --only 1,5` for a few |

The first two also run in GitHub Actions on every push.

## Deploy

1. **Database:** create a project on [Supabase](https://supabase.com), best in the region Singapore like the backend, and
   copy its **Session pooler** address (Connect, at the top of the project). Put your password into it. The tables and
   dishes come with the next step.
2. **Backend:** on [Render](https://render.com), choose *New > Blueprint* and pick this repository. It reads
   `render.yaml` and asks for `DATABASE_URL`, `LLM_API_KEY` and `SARVAM_API_KEY`. Each deploy runs `npm run db:setup`, and fails if the
   database is not complete.
3. **Web app:** on [Vercel](https://vercel.com), import this repository, set the root directory to `frontend`, and add
   `BACKEND_URL` with the Render address, without a slash at the end.
4. **Check it:** this gets a test token, orders a dish through MCP, talks to Genie and says what works. Voice and chat fail
   here if a key is missing.

   ```
   node check-live.mjs https://<your backend>.onrender.com https://<your web app>.vercel.app
   ```

The page *Connect* in the web app shows the MCP address of the deployed backend by itself.

Render's free plan sleeps after 15 minutes without traffic, and the next request then takes about a minute.

Gemini's free plan has a limit per minute and per day, and a few eval runs use it up. For a demo that has to work, use a
key with billing turned on. A request costs about half a cent.

## API

| Request | What it does |
|---|---|
| `POST /api/eval/token` | A new test user and its token |
| `POST /api/auth/signup`, `/login`, `/logout` | Accounts. Sign up and log in return a token |
| `POST /api/auth/mcp-token` | A separate token for one app: `{"app": "claude-code"}`, or `cursor`, `vscode`, `other` |
| `GET /api/auth/apps`, `DELETE /api/auth/apps/:id` | The connected apps with their last use, and disconnect one |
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
| `POST /api/voice/listen`, `/api/voice/preview`, `/api/voice/speak` | A WAV recording to text, the same for the words so far, and text to sound. `GET /api/voice` says if Sarvam is set up |
| `GET /api/events` | Live cart and order changes (Server-Sent Events) |
| `POST /api/group` | Create or get the link for a group order |
| `GET /api/group/:code`, `POST /api/group/:code/items` | What a friend sees, and adding a dish. No account needed |

## Known limits

- Live updates work with one backend instance. [ARCHITECTURE.md](ARCHITECTURE.md) says how to go beyond that.
- With another assistant, the server can enforce preview, then order. It can't prove that a person said yes.
- Restaurants, delivery and payment are simulated.
