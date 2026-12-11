# Meal Planner: plan

## Goal

Save recipes, put them on a week of breakfast, lunch and dinner, and shop from one grocery list grouped by supermarket aisle.

## Version 1

Recipes (name, servings, ingredients, steps), a drag-and-drop weekly planner, a grocery list that merges duplicates and units, and "Have it" for things already at home.

## Version 2: redesign and five features

### Design

- Warm, food-first look: cream and deep green with a coral accent, serif headings, recipe covers with an emoji and colour.
- Day cards in place of the table: seven across on a wide screen, one column on a phone, with a bottom tab bar on phones.
- A searchable recipe picker, dialogs for editing, and undo in place of "are you sure?".
- Light and dark themes. Sample recipes for a first visit.

### Features

1. **Servings scaling**: each planned meal has its own servings, and the grocery quantities follow.
2. **Smart week**: auto-fill empty slots (respecting which meals a recipe suits, avoiding repeats), copy last week, clear week.
3. **Shopping mode**: tick items as they go in the trolley with a progress bar, add your own items, share or copy the list, print it.
4. **Cook mode**: full-screen ingredients and one step at a time, timers picked up from the step text, screen kept awake.
5. **Install and work offline**: web app manifest and service worker.

## Design of the code

A static site in HTML, CSS and plain JavaScript. No backend, no dependencies, no build step.

| File | Contents |
| --- | --- |
| `index.html` | Markup |
| `style.css` | Themes, layout, print |
| `logic.js` | Pure functions: names, aisles, units, aggregation, auto-fill, timers |
| `samples.js` | Sample recipes |
| `app.js` | State, rendering and events |
| `sw.js`, `manifest.webmanifest`, `icon-*.png` | Install and offline |
| `test.js` | Tests for `logic.js` (`node test.js`) |

## Data (`localStorage`)

Version 1 data still loads.

- `mp.recipes.v1`: `[{ id, name, emoji, minutes, meals: [0|1|2], servings, steps, ingredients: [{ name, qty, unit, aisle }] }]`
- `mp.plans.v1`: `{ "<Monday>": { "<day>-<meal>": { id, servings } } }` (version 1 stored the id alone)
- `mp.pantry.v1`: `["<ingredient key>"]`
- `mp.got.v1`: `{ "<Monday>": ["<item key>"] }`
- `mp.extras.v1`: `{ "<Monday>": [{ id, name }] }`
- `mp.theme`: `"light"` or `"dark"`; absent follows the system

## Rules

- A planned meal uses `quantity × meal servings ÷ recipe servings`.
- Mass totals in g or kg; volume in ml or l, or tsp or tbsp when only spoons were used. Different kinds show side by side ("200 g + 236.6 ml").
- Auto-fill and copy only fill empty slots.

## Out of scope

Accounts, syncing between devices and touch drag and drop.

## Deployment

Push to `main` on GitHub; Vercel redeploys.
