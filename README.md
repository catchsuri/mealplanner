# Meal Planner

A simple, no-backend meal planner. Store recipes, drag them onto a weekly
breakfast / lunch / dinner calendar, and get a grocery list grouped by
supermarket aisle with duplicates and units merged.

## Features (version 2)

- **Servings per meal**: grocery quantities follow.
- **Smart week**: auto-fill empty slots, copy last week, clear with undo.
- **Shopping mode**: tick items off, add your own, share, copy or print.
- **Cook mode**: one step at a time, with timers and the screen kept awake.
- **Installable, works offline**.

## Demo data

**Load demo data** at the bottom of any screen adds 14 sample recipes, fills last week and this week, and starts a shopping list. It only fills gaps, and it can be undone from the message that appears.

## Basics

- **Recipes**: name, servings, ingredients (quantity, unit, aisle) and steps.
- **Weekly planner**: drag a recipe onto a slot, or tap + and pick one (works on touch screens).
- **Auto grocery list**: ingredients across the week are merged by name, units are converted (g/kg/oz/lb, ml/l/tsp/tbsp/cup) and grouped by aisle.
- **Pantry**: press "Have it" on items you already own. They drop off the list (into "Already at home") and stay there for future weeks.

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
index.html   markup
logic.js     units, aisles, aggregation, auto-fill, timers
samples.js   sample recipes
sw.js        offline support (manifest.webmanifest, icon-*.png: install)
test.js      tests for logic.js: node test.js
style.css    styling (responsive)
app.js       state, rendering and events
```
