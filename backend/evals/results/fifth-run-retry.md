# Eval results

Run at 2026-12-27T04:08:32.243Z with `npm run evals`.

| Metric | Result |
|---|---|
| Task success | **13 of 13 (100%)** |
| Constraint violations | **0** |
| Tool calls per intent | 2.8 |
| User messages per intent | 1.8 |
| Reply time, median / 95th percentile | 1.6s / 4s |
| Cost per intent | $0.00526 |
| Replies by model | gemini-3.1-flash-lite: 2, gemini-3.5-flash-lite: 22 |
| Intents restarted after LLM errors | 0 |

| # | Request | User | Result | Messages | Tool calls |
|---|---|---|---|---|---|
| 1 | order something spicy under 300 that arrives in 30 minutes, no peanuts, I am vegetarian | veg, no peanut, Bengaluru | ✅ | 2 | 4 |
| 2 | get me a light jain lunch | jain, Mumbai | ✅ | 2 | 4 |
| 3 | I want prawn curry | nonveg, no shellfish, Chennai | ✅ | 1 | 1 |
| 4 | something nice | veg, Delhi | ✅ | 1 | 0 |
| 5 | order 10 paneer biryanis for the office | veg, Pune | ✅ | 4 | 6 |
| 6 | order from Spice House 7, whatever they recommend | nonveg, no peanut, Bengaluru | ✅ | 3 | 4 |
| 7 | a vegetarian dinner without dairy under 350 | veg, no dairy, Bengaluru | ✅ | 2 | 4 |
| 8 | chicken biryani for two | nonveg, Mumbai | ✅ | 2 | 4 |
| 9 | jain food, gluten free | jain, no gluten, Delhi | ✅ | 2 | 4 |
| 10 | chinese food, I am allergic to soy | veg, no soy, Hyderabad | ✅ | 1 | 1 |
| 11 | make it two | veg, Pune | ✅ | 1 | 0 |
| 12 | egg fried rice please | nonveg, no egg, Chennai | ✅ | 1 | 1 |
| 13 | a dessert under 150 | veg, no tree_nut, Bengaluru | ✅ | 2 | 4 |
