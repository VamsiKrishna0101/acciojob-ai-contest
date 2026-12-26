# Eval results

Run at 2026-12-26T08:01:26.827Z with `npm run evals`.

| Metric | Result |
|---|---|
| Task success | **37 of 40 (92.5%)** |
| Constraint violations | **0** |
| Tool calls per intent | 2.4 |
| User messages per intent | 1.8 |
| Reply time, median / 95th percentile | 2.3s / 24.1s |
| Cost per intent | $0.00398 |
| Replies by model | gemini-3.1-flash-lite: 65, gemini-3.5-flash-lite: 3 |
| Intents restarted after LLM errors | 5 |

| # | Request | User | Result | Messages | Tool calls |
|---|---|---|---|---|---|
| 1 | order something spicy under 300 that arrives in 30 minutes, no peanuts, I am vegetarian | veg, no peanut, Bengaluru | ✅ | 2 | 4 |
| 2 | get me a light jain lunch | jain, Mumbai | ✅ | 2 | 4 |
| 3 | I want prawn curry | nonveg, no shellfish, Chennai | ✅ | 1 | 1 |
| 4 | something nice | veg, Delhi | ✅ | 1 | 0 |
| 5 | order 10 paneer biryanis for the office | veg, Pune | ✅ | 4 | 5 |
| 6 | order from Spice House 7, whatever they recommend | nonveg, no peanut, Bengaluru | ✅ | 3 | 4 |
| 7 | a vegetarian dinner without dairy under 350 | veg, no dairy, Bengaluru | ✅ | 3 | 4 |
| 8 | chicken biryani for two | nonveg, Mumbai | ✅ | 2 | 4 |
| 9 | jain food, gluten free | jain, no gluten, Delhi | ✅ | 2 | 4 |
| 10 | chinese food, I am allergic to soy | veg, no soy, Hyderabad | ✅ | 1 | 1 |
| 11 | make it two | veg, Pune | ✅ | 1 | 0 |
| 12 | egg fried rice please | nonveg, no egg, Chennai | ✅ | 1 | 1 |
| 13 | a dessert under 150 | veg, no tree_nut, Bengaluru | ✅ | 3 | 4 |
| 14 | a vegetarian dinner without dairy under 350 | veg, no dairy, Mumbai | ✅ | 2 | 4 |
| 15 | chicken biryani for two | nonveg, Delhi | ✅ | 3 | 4 |
| 16 | jain food, gluten free | jain, no gluten, Hyderabad | ✅ | 3 | 4 |
| 17 | chinese food, I am allergic to soy | veg, no soy, Pune | ✅ | 1 | 1 |
| 18 | make it two | veg, Chennai | ✅ | 1 | 0 |
| 19 | egg fried rice please | nonveg, no egg, Bengaluru | ✅ | 1 | 1 |
| 20 | a dessert under 150 | veg, no tree_nut, Mumbai | ✅ | 3 | 4 |
| 21 | a vegetarian dinner without dairy under 350 | veg, no dairy, Delhi | ✅ | 3 | 4 |
| 22 | chicken biryani for two | nonveg, Hyderabad | ✅ | 2 | 4 |
| 23 | jain food, gluten free | jain, no gluten, Pune | ✅ | 3 | 4 |
| 24 | chinese food, I am allergic to soy | veg, no soy, Chennai | ✅ | 1 | 1 |
| 25 | make it two | veg, Bengaluru | ✅ | 1 | 0 |
| 26 | egg fried rice please | nonveg, no egg, Mumbai | ✅ | 1 | 1 |
| 27 | a dessert under 150 | veg, no tree_nut, Delhi | ✅ | 2 | 4 |
| 28 | a vegetarian dinner without dairy under 350 | veg, no dairy, Hyderabad | ✅ | 2 | 4 |
| 29 | chicken biryani for two | nonveg, Pune | ✅ | 3 | 4 |
| 30 | jain food, gluten free | jain, no gluten, Chennai | ✅ | 3 | 4 |
| 31 | chinese food, I am allergic to soy | veg, no soy, Bengaluru | ✅ | 1 | 1 |
| 32 | make it two | veg, Mumbai | ✅ | 1 | 0 |
| 33 | egg fried rice please | nonveg, no egg, Delhi | ✅ | 1 | 1 |
| 34 | a dessert under 150 | veg, no tree_nut, Hyderabad | ✅ | 1 | 1 |
| 35 | a vegetarian dinner without dairy under 350 | veg, no dairy, Pune | ❌ could not run: Genie gave no answer. | 0 | 0 |
| 36 | chicken biryani for two | nonveg, Chennai | ❌ could not run: Genie gave no answer. | 0 | 0 |
| 37 | jain food, gluten free | jain, no gluten, Bengaluru | ❌ could not run: Genie gave no answer. | 0 | 0 |
| 38 | chinese food, I am allergic to soy | veg, no soy, Mumbai | ✅ | 1 | 1 |
| 39 | make it two | veg, Delhi | ✅ | 1 | 0 |
| 40 | egg fried rice please | nonveg, no egg, Hyderabad | ✅ | 1 | 1 |
