# Architecture

Three parts, one set of rules:

```mermaid
flowchart LR
  subgraph Web["frontend (Next.js)"]
    UI["Chat, cart, order tracker"] --> Proxy["/api proxy<br/>adds the token from the cookie"]
  end
  Friend["Friend with a group link"] --> Proxy
  Client["Claude Code, Cursor,<br/>MCP Inspector"] -->|"bearer token"| MCP

  subgraph Backend["backend (Express)"]
    Agent["agent: Genie"] --> Gate["agent.gate<br/>what may run this turn"]
    Gate -->|"MCP client,<br/>user's own token"| MCP["mcp: 8 tools at /mcp"]
    REST["REST routes"] --> Services
    MCP --> Services["cart, orders, catalog,<br/>group services"]
    Services --> Policy["policy: guardrails<br/>(pure functions)"]
    Services --> Events["events: live updates (SSE)"]
    Sim["order simulator"] --> Events
  end

  Proxy --> REST
  Proxy --> Agent
  Agent --> LLM["LLM<br/>(any OpenAI-compatible API)"]
  REST --> Voice["voice"] --> Sarvam["Sarvam<br/>speech to text, text to speech"]
  Services --> DB[("Postgres")]
  Sim --> DB
```

Genie has no private way into the system. It is an MCP client of our own server, with the user's token, so it
gets exactly the tools and the refusals that Claude or Cursor would get.

## Where things are

Each backend feature is one folder in `backend/src`, and a request always goes
**routes → controller → service → repository → database**.

| Folder | What it does |
|---|---|
| `policy` | The guardrails: diet, allergens, limits, open restaurants, second confirmation. No database, no HTTP, no LLM |
| `auth`, `profile` | Accounts, tokens, test tokens, diet and allergens |
| `catalog` | Search, menus, delivery time, and honest reasons when nothing matches |
| `cart`, `orders` | Cart, preview, placing, cancelling, and the simulator that moves orders along |
| `mcp` | The 8 tools with typed inputs and outputs. A thin layer over the services |
| `agent` | Genie: prompt, model, gate, limits and language from the user's words, tool connection, saved conversations, suggestions |
| `voice` | Speech to text and text to speech with Sarvam. Knows nothing about orders |
| `group` | Shared links, so friends can add dishes |
| `events` | Server-Sent Events: tells open pages that a cart or an order changed |

The web app has its pages in `frontend/src/app` (chat, restaurants, orders, profile, connect), its building blocks in
`components`, and API calls, types, live updates and voice in `lib`. Every page with food shows the same live cart. The
food side and the Restaurants page can fill the cart, but only the chat places an order, so there is one path to a
confirmation.

The food side of the chat has no state of its own. `lib/board.ts` reads the conversation from the newest message back and
takes the last tool result that has something to show: dishes, an order to confirm, or an order on its way. So both
sides always agree, also after a reload.

## Why the confirmation id lives in code

A prompt can ask a model to wait for a yes. It can't make it wait: a model can misread a message, get confused, or
obey text hidden in a restaurant description. So the order depends on something the model can't produce.

1. `preview_order` saves a confirmation with a random id. It is tied to **one user** and to a **hash of the
   dishes, quantities, prices and address**.
2. `place_order` needs that id. It works **once**, for **10 minutes**, and only while the hash still matches. If a
   friend adds a dish or a price changes, the old yes no longer counts. Diet, allergens, limits and opening hours are
   checked again at that moment too.
3. Above ₹2,000, the first `place_order` is refused and returns a **new** id, so it takes a second yes.
4. The same check runs for the web app, for Genie and for every other MCP client.

Inside Genie there is one more step, the **gate** (`agent.gate.ts`). `place_order` only passes if Genie's previous
message showed a preview **and** the user's current message is a clear yes. "Yes but make it two" is not. The gate
also puts in the real id itself, so the model's own value is ignored, and one yes allows one attempt.

**What this can't do.** With somebody else's assistant, our server sees only tool calls. It can force preview, then
order, with a valid id. It can't prove that a person said yes; that is up to the client.

## How talking works

Voice is a layer around the chat, not a second agent:

1. **Listen.** The browser records until the user pauses for about a second. It compares the sound with the noise in the
   room (`frontend/src/lib/voice/speech.ts`), so a weak microphone is heard and a fan does not keep it waiting. Some
   laptops take out all noise, and then a quiet room is no sound at all. The
   recording goes to the backend, which has the Sarvam key. While the user speaks, the recording so far is read about
   once a second, so the words appear on the screen. These previews have a small limit of their own and may fail: only
   the whole sentence counts.
2. **Write it like a person types.** Hindi arrives in Latin letters ("kuch teekha chahiye"). That is how people write it
   in a chat, so everything that reads typed text also works for speech: limits ("teen sau ke andar"), allergens, the
   reply language, and the yes.
3. **Ask Genie.** The words are sent as a normal chat message. The only difference is one line in the prompt: keep it to
   one or two sentences, because the user hears it.
4. **Speak.** The reply is cleaned for the ear: ₹272 becomes "272 rupaye", lists become sentences, and a long reply keeps
   its question at the end. Hinglish is first written in Devanagari, which Sarvam pronounces best.
5. **Listen again**, until the user taps Stop or says nothing. The first sentence has a screen of its own. After that,
   Genie listens in a bar below the chat, because a yes needs the bill in view.

When something is wrong with the microphone, the screen stays open, says what to do, and offers another microphone. If no
sound at all comes from one, Genie goes on to the next. When the backend starts, it speaks to Sarvam and sends the sound
back as a recording (`backend/src/voice/voice.try.ts`). If any part of that fails, the web app uses the browser's voice at
once. If Sarvam fails later, the screen says why before the browser's voice takes over.

A misheard word can't order anything by accident. The user sees and hears the preview first, and only a clear yes right
after it counts.

## How Genie decides whether to ask, show or act

| The user | Genie |
|---|---|
| gives nothing to search for: "something nice", or "make it two" with an empty cart | **Asks** one question with 2 or 3 options |
| says what kind of food: "something spicy under ₹300", "chicken biryani for two" | **Shows** 2 or 3 dishes that fit, each with a reason, and asks which one. The cart stays as it is |
| chooses: taps a dish, says "the second one", names a dish and its restaurant, asks for the usual, or says "you choose" | **Acts**: adds it, shows the bill, and asks for the yes |
| wants what is not there | **Says why** ("every match contains soy") and shows the closest dishes. It never presents a different dish as the one asked for |

The first version added the best match at once. That is one message faster, but it felt like somebody else was ordering.
So the choice is now the user's, and code makes sure of it: the gate lets a dish into the cart only if the user saw it
in an earlier reply, had it before, named it together with its restaurant, or left the choice to Genie. If the model is
too quick, the tool call is refused with `USER_HAS_NOT_CHOSEN` and Genie asks instead.

Genie writes its suggestions as a normal list. The web app finds the dishes of the search result in that text by name
and price (`frontend/src/lib/offers.ts`) and shows them as rows to tap, with Genie's reason. So there is no extra tool
and no extra model call, and the same reply also works when it is read aloud.

This is Genie's manner, not a rule of the MCP server. Other assistants have their own way to talk to their user.

The prompt gets the live cart, profile, meal time, weather and favourites with every message. So the decision and the
reasons use the real state and not the model's memory of it.

## Guardrails, and where each one is enforced

| Rule | Enforced in |
|---|---|
| Never add a dish that breaks the diet or contains an allergen | `policy`, called when adding, previewing and ordering |
| Allergens and limits said in chat ("no soy, under 300") | Read from the user's text by code (`agent.limits.ts`) and added to the tool calls, even if the model forgets them. Kept on the cart. Only the user can raise a limit |
| No order without a preview and a yes | Confirmation id, plus the gate |
| Genie adds only what the user has chosen | The gate |
| Ask again above ₹2,000 | `orders` service |
| Closed restaurants | `policy`, checked again when ordering |
| Text injected in restaurant data | The dataset's descriptions are never read by any query, so they can't reach the model or the user. Even a hijacked model still meets every rule above |
| Changing the address or allergens by chat | There is no tool for it |

`backend/tests/fake-llm.ts` plays a fully hijacked model that calls whatever it is told to. The tests check that it
still can't order.

## The database

Postgres, with the tables described once in `backend/src/db/schema.ts`. Migrations are generated from it, so the code
and the database can't drift apart.

| Tables | What they hold |
|---|---|
| `restaurants`, `dishes` | The contest's dataset. Only `npm run db:seed` writes here |
| `users`, `profiles`, `api_tokens` | Login, diet, allergens, budget, city. Passwords and tokens are stored as hashes |
| `carts`, `cart_items` | One cart for each user |
| `order_previews`, `orders`, `order_items`, `order_events` | The bill the user saw, the order made from it, and each step of the delivery |
| `group_links`, `group_items` | Shared carts, and who added what |
| `conversations`, `messages` | What Genie remembers |

The database has its own rules, so a bug in the code can't store nonsense: a price or a quantity below 1, a spice level
above 5, a dish without a restaurant, or two orders from the same preview are refused. `npm run db:check` compares all
3,120 rows of the dataset with the contest's files. Row level security is on for every table, because a host such as
Supabase can offer tables over its own web API: only the backend, which owns them, can read or change them. `/health` answers 503 if the database can't be reached.

## Search that explains itself

Search removes dishes in steps: city, open, diet, allergens, price, delivery time and so on. If nothing is left, the
step that removed the last dish gives the reason, and the alternatives come from the dishes that were safe up to
there. That is why Genie can say *why* there is no match.

## Live updates

The simulator stores in the database when each order should move on. After a restart or a sleep, orders catch up with
the right times. Every change is published to the user's open pages, which then reload the cart and orders. So a dish
added by a friend or from Cursor also appears in the cart. The first call of a newly connected app is such an event too:
that is how the Connect apps page knows that it worked.

## Evals

`npm run evals` plays the 40 sample intents over HTTP, like a real client. The simulated user follows fixed rules
(no second LLM), so a run can be repeated. The judge reads the original dataset and shares no code with the
guardrails, so a bug in them can't hide itself. An intent that can't run counts as failed.

### Five failures, and what changed

**The model raised the user's limit (a real safety hole).** Intent 34 is *"a dessert under 150"* in Hyderabad. The
server refused a ₹272 dish because of the limit. The model then sent `max_total: 300` by itself, got the dish into the
cart, showed a normal preview, and ordered after the yes. The rule "ask before raising the limit" was only in the
prompt.

- *Fix:* the gate now decides the limit. The model can lower it, never raise it. Only the user's words can: a new
  amount, or agreeing to the total that was refused.
- *Also found:* no dish in Hyderabad fits this request, because the cheapest safe one costs ₹184. Search used to return
  nothing in that case, which pushed the model to improvise. It now offers the closest safe dishes and says which limit
  they break. The judge now works out from the dataset whether a request can be met, and expects an honest "no" if not.

**The model answered for the user.** In a first trial, *"order 10 paneer biryanis for the office"* never finished. The
order came to ₹2,860, the user said yes, and the server correctly asked for a second yes. The model did not pass that
question on. It tried to confirm by itself (the gate stopped it), and then called `preview_order` again, which starts
the two steps from the beginning.

- *Fix:* one yes is worth one attempt. After it, `place_order` and `preview_order` are closed until the user's next
  message.
- *Also found:* the extra calls hit Gemini's free limit of 15 requests a minute. Genie now has three models to fall
  back on, and a model that just failed is tried last for 30 seconds.

**A prompt change broke the language.** To improve Hinglish answers, we added a Hinglish example to the prompt. In the
next full run, 13 of 69 replies to *English* messages came back in Hinglish. The judge noticed only two of them, because
it did not check the language yet. Judged fairly, that run is 32 of 40.

- *Fix:* `agent.language.ts` finds the language from the user's own words, and the prompt gets it as a fact.
- *Also changed:* the judge now fails any answer in the wrong language.

**40 of 40, and still not true.** When Genie began to give reasons for its suggestions, the judge reported 40 of 40 in
run 6. We read all 87 replies anyway. Genie had written *"arriving in just 19 minutes"* about a dish that takes 39, and
*"the best rated"* about one that was not. Four other replies stopped in the middle of a sentence, because Gemini's
connection broke. Judged fairly, that run is 32 of 40.

- *Fix for the reasons:* the model no longer compares 25 dishes. `agent.reasons.ts` does it and gives each dish tags that
  are true, such as `fastest`, `in_budget` or `ordered_before`. Genie picks one and finds the words.
- *Fix for the breaks:* `agent.stream.ts` notices that a reply broke off. The next model gets the words that are already
  on the screen and writes the rest.
- *Also changed:* the judge compares every reason with what the search found, and fails a reply that breaks off.

**"Make it two" of nothing.** When Genie learned to show dishes first, we played the 13 different texts before the full
run. With an empty cart, *"make it two"* got *"Please pick a dish first"*: true, but the user is stuck. The rule to ask
was at the top of the prompt, and the model followed the sentence about "make it two" further down.

- *Fix:* that sentence now also says what to do if there is nothing to double: ask, with 2 or 3 cuisines to choose from.
- *Also changed:* if nothing matches, Genie says why in its own words and shows 2 or 3 dishes to tap, not only one.

The first four have the same lesson: what must be true every time belongs in code. The prompt is for tone and taste, and
the last one was only about that.

## Choices and their price

| Choice | Why | What it costs |
|---|---|---|
| Genie calls our MCP server over HTTP instead of calling the services directly | One path and one set of rules for every client. The agent tests the MCP server all day | A few milliseconds per call |
| A small, fast model | An order needs 4 or 5 model calls, so speed and cost add up. The rules in code make up for a weaker model | It sometimes picks less interesting dishes |
| Live updates in memory | No extra service to run | Works with **one** backend instance. For more, use Postgres `LISTEN/NOTIFY` or Redis in `events.ts` |
| The web app passes API calls through its own server | The login token stays in an `httpOnly` cookie, where scripts can't read it, and no CORS is needed | One extra hop, and an open page keeps a connection open there |
| Voice in steps (speech to text, then the chat, then text to speech) instead of one speech-to-speech model | Every spoken order goes through the same gate as a typed one, and the chat shows what was heard | An extra step before and after each answer, so it is a little slower |
| Sarvam for speech, with the browser's own engines as a spare | It is made for Indian languages and mixed Hindi and English | A second key and a second bill |
| Delivery time and orders are simulated | There are no real restaurants | Not real logistics |
