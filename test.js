// Run with: node test.js
const assert = require('node:assert/strict');
const { norm, guessAisle, buildGrocery, autoFill, findTimers, isoDate, mondayOf } = require('./logic.js');

const recipe = (id, ...ings) => ({
  id,
  ingredients: ings.map(([name, qty, unit, aisle = '']) => ({ name, qty, unit, aisle })),
});
const list = (...recipes) => buildGrocery(
  Object.fromEntries(recipes.map((r, i) => [`${i}-0`, r.id])), recipes);

// Plurals merge
for (const [a, b] of [['Tomato', 'tomatoes'], ['egg', 'Eggs'], ['berry', 'berries'], ['cookie', 'cookies'], ['peach', 'peaches']]) {
  assert.equal(norm(a), norm(b), `${a} / ${b}`);
}
assert.equal(norm('hummus'), 'hummus');

// Units convert and add up
assert.equal(list(recipe('a', ['flour', 500, 'g']), recipe('b', ['Flour', 1, 'kg']))[0].amount, '1.5 kg');
assert.equal(list(recipe('a', ['milk', 1, 'cup']), recipe('b', ['milk', 100, 'ml']))[0].amount, '336.6 ml');
assert.equal(list(recipe('a', ['oil', 1, 'tbsp']), recipe('b', ['oil', 3, 'tsp']))[0].amount, '2 tbsp');
assert.equal(list(recipe('a', ['cumin', 1, 'tsp']))[0].amount, '1 tsp');
assert.equal(list(recipe('a', ['egg', 2, 'piece']), recipe('b', ['eggs', 3, 'piece']))[0].amount, '5 pcs');

// Different kinds of unit share one line
const mixed = list(recipe('a', ['rice', 200, 'g']), recipe('b', ['rice', 1, 'cup']));
assert.equal(mixed.length, 1);
assert.equal(mixed[0].amount, '200 g + 236.6 ml');

// The same recipe in two slots counts twice
const toast = recipe('t', ['bread', 2, 'piece']);
assert.equal(buildGrocery({ '0-0': 't', '1-0': 't' }, [toast])[0].amount, '4 pcs');

// No quantity: listed without an amount. Unknown recipe: ignored.
assert.equal(list(recipe('a', ['salt', 0, 'g']))[0].amount, '');
assert.deepEqual(buildGrocery({ '0-0': 'gone' }, []), []);

// Aisles
const aisles = {
  'Produce': ['tomatoes', 'eggplant', 'bell pepper', 'green beans', 'watermelon', 'garlic', 'peas'],
  'Meat & Seafood': ['chicken breast', 'steak', 'prawns'],
  'Dairy & Eggs': ['eggs', 'milk', 'butter'],
  'Pantry & Dry Goods': ['chicken stock', 'tomato paste', 'olive oil', 'coconut milk', 'black beans', 'rice'],
  'Spices & Baking': ['black pepper', 'salt', 'plain flour'],
  'Frozen': ['frozen peas', 'ice cream'],
};
for (const [aisle, names] of Object.entries(aisles)) {
  for (const name of names) if (name !== 'watermelon') assert.equal(guessAisle(name), aisle, name);
}
assert.equal(guessAisle('watermelon'), 'Other');

// An explicit aisle wins over the guess, including "Other"
assert.equal(list(recipe('a', ['milk', 1, 'l', 'Other']))[0].aisle, 'Other');

// Week keys use the local date
assert.equal(isoDate(mondayOf(0, new Date(2026, 11, 11))), '2026-12-07');
assert.equal(isoDate(mondayOf(0, new Date(2026, 11, 13, 23, 59))), '2026-12-07');
assert.equal(isoDate(mondayOf(1, new Date(2026, 11, 28))), '2027-01-04');

// Servings scale quantities; version 1 slots (a bare id) still count once
const soup = { ...recipe('s', ['carrot', 2, 'piece']), servings: 2 };
assert.equal(buildGrocery({ '0-0': { id: 's', servings: 6 } }, [soup])[0].amount, '6 pcs');
assert.equal(buildGrocery({ '0-0': 's' }, [soup])[0].amount, '2 pcs');

// Auto-fill keeps meals, respects what a recipe suits and spreads repeats
const book = [{ id: 'b', meals: [0], servings: 1 }, { id: 'x', meals: [1, 2], servings: 2 }, { id: 'y', meals: [2], servings: 4 }];
const week = autoFill({ '0-0': { id: 'y', servings: 9 } }, book, () => 0);
assert.deepEqual(week['0-0'], { id: 'y', servings: 9 });
assert.equal(Object.keys(week).length, 21);
for (let d = 1; d < 7; d++) assert.equal(week[`${d}-0`].id, 'b');
for (let d = 0; d < 7; d++) assert.equal(week[`${d}-1`].id, 'x');
assert.ok(Object.values(week).filter(s => s.id === 'y').length > 1);
assert.deepEqual(autoFill({}, []), {});

// Timers
assert.deepEqual(findTimers('Fry for 1 minute, then simmer for 12 minutes.'), [60, 720]);
assert.deepEqual(findTimers('Bake 20-25 mins'), [1200]);
assert.deepEqual(findTimers('Rest for 1.5 hours'), [5400]);
assert.deepEqual(findTimers('Add 2 eggs'), []);

// Demo recipes use known units, and every ingredient lands in a real aisle
const { SAMPLES } = require('./samples.js');
const { UNITS } = require('./logic.js');
for (const r of SAMPLES) {
  for (const i of r.ingredients) {
    assert.ok(UNITS[i.unit], `${r.name}: ${i.unit}`);
    assert.notEqual(guessAisle(i.name), 'Other', `${r.name}: ${i.name}`);
  }
}

console.log('All tests passed.');
