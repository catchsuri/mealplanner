# Meal Planner

A simple, no-backend meal planner. Store recipes, drag them onto a weekly
breakfast / lunch / dinner calendar, and get a grocery list grouped by
supermarket aisle with duplicates and units merged.

## Features

- **Recipes**: name, servings, ingredients (quantity, unit, aisle) and steps.
- **Weekly planner**: drag a recipe onto a slot, or pick it from the slot's dropdown (works on touch screens).
- **Auto grocery list**: ingredients across the week are merged by name, units are converted (g/kg/oz/lb, ml/l/tsp/tbsp/cup) and grouped by aisle.
- **Pantry**: tick "Have it" on items you already own. They drop off the list (into "Already at home") and stay ticked for future weeks.

## Run locally

No build step. Open `index.html` in a browser, or serve the folder:

```bash
npx serve .
```

## Deploy to Vercel

This is a static site. Import the GitHub repo into Vercel with the
"Other" framework preset and no build command, or run `npx vercel --prod`.

## Data

Everything is stored in the browser's `localStorage`, so data is per device
and per browser. Clearing site data erases it.

## Project structure

```
index.html   markup and tabs
logic.js     units, aisles and grocery aggregation
test.js      tests for logic.js: node test.js
style.css    styling (responsive)
app.js       state, planner, recipes, grocery list
```
