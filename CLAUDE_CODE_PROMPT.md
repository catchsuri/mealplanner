Build a simple Meal Planner web app as a static site (HTML/CSS/vanilla JS, no framework, no backend), then put it on GitHub and deploy it to Vercel.

1. Plan: write PLAN.md with features, data model, screens and the deployment steps.
2. Build:
   - Recipes: name, servings, ingredients (name, quantity, unit, aisle) and steps. Add, edit, delete. Stored in localStorage.
   - Weekly planner: Mon–Sun by Breakfast / Lunch / Dinner. Drag a recipe onto a slot, or pick it from the slot dropdown (touch-friendly). Remove from a slot. Previous/next week navigation.
   - Grocery list: aggregate ingredients for the selected week. Merge duplicate names. Convert units (g/kg/oz/lb for mass, ml/l/tsp/tbsp/cup for volume) to a base unit and show the total. Group by aisle (Produce, Meat & Seafood, Dairy & Eggs, Bakery, Pantry & Dry Goods, Spices & Baking, Frozen, Beverages, Other). Guess the aisle from the ingredient name when none is set.
   - Pantry: a "Have it" checkbox on each grocery item. Checked items drop off the list (shown struck through) and stay checked for future weeks.
   - Responsive layout. Keep it simple and clean.
3. Test: add a small test script for the unit conversion and aggregation logic (plain Node, no dependencies) and make it pass. Check the UI manually in a browser.
4. Git: `git init`, commit with a clear message. Create a public GitHub repo named "meal-planner" with `gh repo create meal-planner --public --source=. --push`.
5. Deploy: `npx vercel --prod` (static, no build command, output directory "."). Give me the live URL and the GitHub repo URL.

Keep the code simple, with no unnecessary dependencies. Tell me each decision you make that I didn't specify.
