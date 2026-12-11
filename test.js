// Run with: node test.js
const assert = require('node:assert/strict');
const { norm, guessAisle, buildGrocery, isoDate, mondayOf } = require('./logic.js');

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

console.log('All tests passed.');
