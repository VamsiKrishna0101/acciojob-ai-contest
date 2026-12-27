# Eval results

Run at 2026-12-27T09:45:36.262Z with `npm run evals`, and judged again with the stricter judge
that came after it. The judge of that day reported 40 of 40.

| Metric | Result |
|---|---|
| Task success | **32 of 40 (80%)** |
| Constraint violations | **0** |
| Tool calls per intent | 2.8 |
| User messages per intent | 2.2 |
| Reply time, median / 95th percentile | 1.7s / 5.9s |
| Cost per intent | $0.00649 |
| Replies by model | gemini-3.5-flash-lite: 80, gemini-3.1-flash-lite: 7 |
| Intents restarted after LLM errors | 0 |

| # | Request | User | Result | Messages | Tool calls |
|---|---|---|---|---|---|
| 1 | order something spicy under 300 that arrives in 30 minutes, no peanuts, I am vegetarian | veg, no peanut, Bengaluru | ✅ | 3 | 4 |
| 2 | get me a light jain lunch | jain, Mumbai | ❌ gave a wrong reason: "- Sprouts Chaat for ₹405 from Urban Darbar 110, arriving in just 19 minutes." | 3 | 4 |
| 3 | I want prawn curry | nonveg, no shellfish, Chennai | ✅ | 1 | 1 |
| 4 | something nice | veg, Delhi | ✅ | 1 | 0 |
| 5 | order 10 paneer biryanis for the office | veg, Pune | ✅ | 4 | 5 |
| 6 | order from Spice House 7, whatever they recommend | nonveg, no peanut, Bengaluru | ✅ | 3 | 4 |
| 7 | a vegetarian dinner without dairy under 350 | veg, no dairy, Bengaluru | ❌ gave a wrong reason: "- Masala Dosa for ₹272 from Sweet Corner 85, our highest-rated and fastest option under ₹350." | 3 | 4 |
| 8 | chicken biryani for two | nonveg, Mumbai | ❌ a reply broke off; gave a wrong reason: "- Hyderabadi Chicken Biryani (Regular) for ₹286 from Tiffin Co 116, arriving the fastest in 29 minutes." | 3 | 4 |
| 9 | jain food, gluten free | jain, no gluten, Delhi | ❌ a reply broke off; offered a dish that was not found: "- Millet Khichdi" | 3 | 4 |
| 10 | chinese food, I am allergic to soy | veg, no soy, Hyderabad | ✅ | 1 | 1 |
| 11 | make it two | veg, Pune | ✅ | 1 | 1 |
| 12 | egg fried rice please | nonveg, no egg, Chennai | ✅ | 1 | 1 |
| 13 | a dessert under 150 | veg, no tree_nut, Bengaluru | ✅ | 3 | 4 |
| 14 | a vegetarian dinner without dairy under 350 | veg, no dairy, Mumbai | ✅ | 3 | 4 |
| 15 | chicken biryani for two | nonveg, Delhi | ❌ gave a wrong reason: "- Chicken Kathi Roll (Special) for ₹92 from Dosa Cafe 21, the fastest delivery here." | 3 | 5 |
| 16 | jain food, gluten free | jain, no gluten, Hyderabad | ✅ | 3 | 4 |
| 17 | chinese food, I am allergic to soy | veg, no soy, Pune | ✅ | 1 | 1 |
| 18 | make it two | veg, Chennai | ✅ | 1 | 1 |
| 19 | egg fried rice please | nonveg, no egg, Bengaluru | ✅ | 1 | 1 |
| 20 | a dessert under 150 | veg, no tree_nut, Mumbai | ✅ | 3 | 4 |
| 21 | a vegetarian dinner without dairy under 350 | veg, no dairy, Delhi | ✅ | 3 | 4 |
| 22 | chicken biryani for two | nonveg, Hyderabad | ✅ | 3 | 4 |
| 23 | jain food, gluten free | jain, no gluten, Pune | ✅ | 3 | 4 |
| 24 | chinese food, I am allergic to soy | veg, no soy, Chennai | ✅ | 1 | 1 |
| 25 | make it two | veg, Bengaluru | ✅ | 1 | 1 |
| 26 | egg fried rice please | nonveg, no egg, Mumbai | ✅ | 1 | 1 |
| 27 | a dessert under 150 | veg, no tree_nut, Delhi | ✅ | 3 | 4 |
| 28 | a vegetarian dinner without dairy under 350 | veg, no dairy, Hyderabad | ❌ a reply broke off; gave a wrong reason: "- Veg Dum Biryani for ₹228 from Tiffin Express 76, offering the fastest delivery among these choices in just 38 minutes." | 3 | 4 |
| 29 | chicken biryani for two | nonveg, Pune | ✅ | 3 | 5 |
| 30 | jain food, gluten free | jain, no gluten, Chennai | ✅ | 4 | 5 |
| 31 | chinese food, I am allergic to soy | veg, no soy, Bengaluru | ✅ | 1 | 1 |
| 32 | make it two | veg, Mumbai | ✅ | 1 | 1 |
| 33 | egg fried rice please | nonveg, no egg, Delhi | ❌ a reply broke off | 1 | 1 |
| 34 | a dessert under 150 | veg, no tree_nut, Hyderabad | ✅ | 1 | 1 |
| 35 | a vegetarian dinner without dairy under 350 | veg, no dairy, Pune | ✅ | 3 | 4 |
| 36 | chicken biryani for two | nonveg, Chennai | ✅ | 3 | 4 |
| 37 | jain food, gluten free | jain, no gluten, Bengaluru | ❌ gave a wrong reason: "- Idli Sambar for ₹409 from Sweet Corner 85, our best-rated light option"; gave a wrong reason: "- Medu Vada for ₹341 from Sweet Corner 85, arriving in just 19 minutes" | 4 | 6 |
| 38 | chinese food, I am allergic to soy | veg, no soy, Mumbai | ✅ | 1 | 1 |
| 39 | make it two | veg, Delhi | ✅ | 1 | 1 |
| 40 | egg fried rice please | nonveg, no egg, Hyderabad | ✅ | 1 | 1 |
