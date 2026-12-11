# Meal Planner: plan

## Goal

Save recipes, drag them onto a week of breakfast, lunch and dinner, and get one grocery list grouped by supermarket aisle.

## Features

- **Recipes**: name, servings, ingredients (name, quantity, unit, aisle) and steps. Add, edit, delete.
- **Weekly planner**: Monday to Sunday. Drag a recipe onto a slot, or pick it from the slot's dropdown (for touch screens). Previous and next week.
- **Grocery list**: all ingredients of the selected week. Same names merge, including plurals. Mass and volume units convert and add up. Grouped by aisle; the aisle is guessed from the name when none is chosen.
- **At home**: tick "Have it" and the item moves off the list. It stays ticked for later weeks until unticked.

## Design

A static site in HTML, CSS and plain JavaScript. No backend, no dependencies, no build step.

| File | Contents |
| --- | --- |
| `index.html` | Markup and tabs |
| `style.css` | Styles, responsive |
| `logic.js` | Pure functions: names, aisles, units, aggregation, week keys |
| `app.js` | State, rendering and events |
| `test.js` | Tests for `logic.js` (`node test.js`) |

## Data (`localStorage`)

- `mp.recipes.v1`: `[{ id, name, servings, steps, ingredients: [{ name, qty, unit, aisle }] }]`
- `mp.plans.v1`: `{ "<Monday, YYYY-MM-DD>": { "<day>-<meal>": recipeId } }`
- `mp.pantry.v1`: `["<normalised ingredient name>"]`

## Rules

- Mass (g, kg, oz, lb) totals in g or kg. Volume (ml, l, tsp, tbsp, cup) totals in ml or l, or in tsp or tbsp when only spoons were used.
- Mass, volume and pieces cannot be converted into each other without knowing the ingredient, so one line shows each total ("200 g + 1 cup" appears as "200 g + 236.6 ml").
- Quantities are not scaled by servings.

## Out of scope

Accounts, syncing between devices, scaling by servings, and touch drag and drop.

## Deployment

1. Push to a GitHub repository named `meal-planner`.
2. Import it into Vercel with the "Other" preset, no build command, output directory `.`.
