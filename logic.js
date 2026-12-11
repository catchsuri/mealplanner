/* Meal Planner logic: pure functions, shared by the app and the tests. */

const AISLES = ['Produce', 'Meat & Seafood', 'Dairy & Eggs', 'Bakery', 'Pantry & Dry Goods',
  'Spices & Baking', 'Frozen', 'Beverages', 'Other'];

// unit -> [family, factor to base unit (g for mass, ml for volume, pieces for count)]
const UNITS = {
  g: ['mass', 1], kg: ['mass', 1000], oz: ['mass', 28.35], lb: ['mass', 453.6],
  ml: ['vol', 1], l: ['vol', 1000], tsp: ['vol', 4.93], tbsp: ['vol', 14.79], cup: ['vol', 236.6],
  piece: ['count', 1],
};
const UNIT_OPTIONS = Object.keys(UNITS);

// Keyword guess for the aisle, matched on whole words of the normalised (singular) name.
// Order matters: the first match wins, so specific phrases come before single words.
const AISLE_HINTS = [
  ['Frozen', 'frozen|ice cream'],
  ['Pantry & Dry Goods', 'stock|broth|sauce|paste|oil|vinegar|coconut milk|peanut butter|tin|tinned|canned|chickpea'],
  ['Produce', 'bell pepper|red pepper|green pepper|yellow pepper|green bean|spring onion|eggplant|butternut'],
  ['Spices & Baking', 'salt|black pepper|white pepper|^pepper|cumin|paprika|cinnamon|oregano|spice|chilli powder|chili powder|chilli flake|chili flake|sugar|flour|baking|vanilla|yeast'],
  ['Meat & Seafood', 'chicken|beef|steak|pork|ham|fish|salmon|tuna|lamb|bacon|sausage|shrimp|prawn|mince|turkey'],
  ['Dairy & Eggs', 'milk|cheese|butter|yogurt|yoghurt|cream|egg|parmesan|mozzarella|cheddar|feta'],
  ['Bakery', 'bread|tortilla|bun|pita|bagel|wrap|roll'],
  ['Produce', 'lettuce|onion|garlic|tomato|apple|banana|carrot|spinach|lemon|lime|potato|basil|cilantro|coriander|parsley|avocado|cucumber|ginger|herb|fruit|vegetable|mushroom|broccoli|zucchini|courgette|celery|pepper|chilli|chili|pea|berry|strawberry|blueberry|orange|mango|cabbage|kale'],
  ['Beverages', 'juice|water|coffee|tea|soda|wine|beer'],
  ['Pantry & Dry Goods', 'rice|pasta|spaghetti|noodle|bean|lentil|oat|cereal|honey|syrup|nut|quinoa|couscous'],
].map(([aisle, words]) => [new RegExp(`\\b(?:${words})\\b`), aisle]);

// Key used to merge ingredients: lower case, single spaces, last word singular.
// It only has to be the same for "tomato" and "tomatoes"; it is never shown.
function norm(name) {
  const n = String(name || '').trim().toLowerCase().replace(/\s+/g, ' ');
  if (n.length <= 3) return n;
  if (/ies?$/.test(n)) return n.replace(/ies?$/, 'y');
  if (/(oes|ches|shes|sses|xes)$/.test(n)) return n.slice(0, -2);
  if (n.endsWith('s') && !/(ss|us|is)$/.test(n)) return n.slice(0, -1);
  return n;
}

function guessAisle(name) {
  const n = norm(name);
  // "berries" normalises to "berry", "cookies" to "cooky"
  for (const [re, aisle] of AISLE_HINTS) if (re.test(n)) return aisle;
  return 'Other';
}

function round(n) { return Math.round(n * 100) / 100; }

function formatAmount(family, base, spoonsOnly) {
  if (family === 'count') return `${round(base)} ${round(base) === 1 ? 'pc' : 'pcs'}`;
  if (family === 'mass') return round(base) >= 1000 ? `${round(base / 1000)} kg` : `${round(base)} g`;
  if (spoonsOnly) {
    const tbsp = base / UNITS.tbsp[1];
    return round(tbsp) >= 1 ? `${round(tbsp)} tbsp` : `${round(base / UNITS.tsp[1])} tsp`;
  }
  return round(base) >= 1000 ? `${round(base / 1000)} l` : `${round(base)} ml`;
}

// A slot holds { id, servings }; version 1 stored the recipe id alone.
function slotOf(value) {
  return typeof value === 'string' ? { id: value } : value;
}

// plan: { slot: { id, servings } }. Returns one item per ingredient name.
function buildGrocery(plan, recipes) {
  const byId = new Map(recipes.map(r => [r.id, r]));
  const items = new Map();

  for (const value of Object.values(plan || {})) {
    const slot = slotOf(value);
    const r = byId.get(slot.id);
    if (!r) continue;
    const scale = slot.servings && r.servings ? slot.servings / r.servings : 1;
    for (const ing of r.ingredients) {
      const key = norm(ing.name);
      if (!key) continue;
      let item = items.get(key);
      if (!item) {
        item = { key, name: ing.name.trim(), aisle: '', totals: {}, spoonsOnly: true };
        items.set(key, item);
      }
      // Keep the first explicit aisle choice made by any recipe
      if (!item.aisle && ing.aisle) item.aisle = ing.aisle;
      const qty = Number(ing.qty) || 0;
      if (qty <= 0) continue;
      const [family, factor] = UNITS[ing.unit] || UNITS.piece;
      item.totals[family] = (item.totals[family] || 0) + qty * factor * scale;
      if (family === 'vol' && ing.unit !== 'tsp' && ing.unit !== 'tbsp') item.spoonsOnly = false;
    }
  }

  return [...items.values()].map(({ key, name, aisle, totals, spoonsOnly }) => ({
    key,
    name,
    aisle: aisle || guessAisle(name),
    amount: ['mass', 'vol', 'count']
      .filter(f => totals[f])
      .map(f => formatAmount(f, totals[f], spoonsOnly))
      .join(' + '),
  }));
}

// Fills the empty slots of a week. Picks, among recipes that suit the meal, one
// of those used least so far. Returns a new plan; existing meals are kept.
function autoFill(plan, recipes, random = Math.random) {
  const result = { ...plan };
  const used = new Map(recipes.map(r => [r.id, 0]));
  for (const value of Object.values(result)) {
    const { id } = slotOf(value);
    if (used.has(id)) used.set(id, used.get(id) + 1);
  }
  for (let day = 0; day < 7; day++) {
    for (let meal = 0; meal < 3; meal++) {
      const key = `${day}-${meal}`;
      if (result[key]) continue;
      const suited = recipes.filter(r => !r.meals?.length || r.meals.includes(meal));
      if (!suited.length) continue;
      const least = Math.min(...suited.map(r => used.get(r.id)));
      const choices = suited.filter(r => used.get(r.id) === least);
      const r = choices[Math.floor(random() * choices.length)];
      result[key] = { id: r.id, servings: r.servings };
      used.set(r.id, least + 1);
    }
  }
  return result;
}

// Seconds for each duration named in a recipe step. A range gives its lower end.
function findTimers(step) {
  const pattern = /(\d+(?:\.\d+)?)(?:\s*(?:-|–|to)\s*\d+)?[\s-]*(hours?|hrs?|minutes?|mins?|seconds?|secs?)\b/gi;
  return [...String(step).matchAll(pattern)].map(([, n, word]) => {
    const unit = word[0].toLowerCase();
    return Math.round(Number(n) * (unit === 'h' ? 3600 : unit === 'm' ? 60 : 1));
  });
}

// Local calendar date. toISOString() would give the previous day east of UTC.
function isoDate(d) {
  const two = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`;
}

function mondayOf(offsetWeeks, today = new Date()) {
  const d = new Date(today);
  d.setHours(0, 0, 0, 0);
  const diff = (d.getDay() + 6) % 7; // Monday = 0
  d.setDate(d.getDate() - diff + offsetWeeks * 7);
  return d;
}

if (typeof module !== 'undefined') {
  module.exports = { AISLES, UNITS, round, norm, guessAisle, slotOf, buildGrocery, autoFill, findTimers, isoDate, mondayOf };
}
