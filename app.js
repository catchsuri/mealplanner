/* Meal Planner — vanilla JS, data saved in localStorage (no backend). */

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MEALS = ['Breakfast', 'Lunch', 'Dinner'];
const AISLES = ['Produce', 'Meat & Seafood', 'Dairy & Eggs', 'Bakery', 'Pantry & Dry Goods',
  'Spices & Baking', 'Frozen', 'Beverages', 'Other'];

// unit -> [family, factor to base unit (g for mass, ml for volume, pieces for count)]
const UNITS = {
  g: ['mass', 1], kg: ['mass', 1000], oz: ['mass', 28.35], lb: ['mass', 453.6],
  ml: ['vol', 1], l: ['vol', 1000], tsp: ['vol', 4.93], tbsp: ['vol', 14.79], cup: ['vol', 236.6],
  piece: ['count', 1],
};
const UNIT_OPTIONS = ['g', 'kg', 'oz', 'lb', 'ml', 'l', 'tsp', 'tbsp', 'cup', 'piece'];

// Keyword guess for aisle when the user hasn't picked one. Order matters (first match wins).
const AISLE_HINTS = [
  [/bell pepper|lettuce|onion|garlic|tomato|apple|banana|carrot|spinach|lemon|lime|potato|basil|cilantro|parsley|avocado|cucumber|ginger|herb|fruit|vegetable/, 'Produce'],
  [/chicken|beef|pork|fish|salmon|lamb|bacon|sausage|shrimp|mince|turkey/, 'Meat & Seafood'],
  [/milk|cheese|butter|yogh?urt|cream|egg/, 'Dairy & Eggs'],
  [/bread|tortilla|bun|pita|bagel/, 'Bakery'],
  [/frozen|ice cream|peas/, 'Frozen'],
  [/salt|black pepper|cumin|paprika|cinnamon|oregano|spice|chilli|chili|sugar|flour|baking|vanilla|yeast/, 'Spices & Baking'],
  [/juice|water|coffee|tea|soda|wine|beer/, 'Beverages'],
  [/rice|pasta|noodle|bean|lentil|oil|vinegar|sauce|stock|oats|cereal|honey|tin|can\b/, 'Pantry & Dry Goods'],
];

const KEY = { recipes: 'mp.recipes.v1', plans: 'mp.plans.v1', pantry: 'mp.pantry.v1' };

let recipes = load(KEY.recipes, []);
let plans = load(KEY.plans, {});      // { "YYYY-MM-DD" (Monday): { "0-0": recipeId, ... } }
let pantry = new Set(load(KEY.pantry, [])); // normalised ingredient names the user already has
let weekOffset = 0;
let groceryOffset = 0;

/* ---------- helpers ---------- */
function load(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
}
function save() {
  localStorage.setItem(KEY.recipes, JSON.stringify(recipes));
  localStorage.setItem(KEY.plans, JSON.stringify(plans));
  localStorage.setItem(KEY.pantry, JSON.stringify([...pantry]));
}
function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function uid() { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36); }
function norm(name) {
  let n = String(name || '').trim().toLowerCase().replace(/\s+/g, ' ');
  if (n.length > 3 && n.endsWith('s') && !n.endsWith('ss')) n = n.slice(0, -1); // eggs -> egg
  return n;
}
function guessAisle(name) {
  const n = norm(name);
  for (const [re, aisle] of AISLE_HINTS) if (re.test(n)) return aisle;
  return 'Other';
}
function mondayOf(offsetWeeks) {
  const d = new Date();
  d.setHours(0, 0, 0, 0);
  const diff = (d.getDay() + 6) % 7; // Monday = 0
  d.setDate(d.getDate() - diff + offsetWeeks * 7);
  return d;
}
function isoDate(d) { return d.toISOString().slice(0, 10); }
function weekLabel(monday) {
  const sun = new Date(monday); sun.setDate(sun.getDate() + 6);
  const f = d => d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  return `${f(monday)} – ${f(sun)}`;
}
function weekPlan(key) { return plans[key] || (plans[key] = {}); }
function recipeById(id) { return recipes.find(r => r.id === id); }
function round(n) { return Math.round(n * 100) / 100; }

/* ---------- tabs ---------- */
document.querySelectorAll('.tab').forEach(btn => btn.addEventListener('click', () => {
  document.querySelectorAll('.tab').forEach(b => b.classList.toggle('active', b === btn));
  document.querySelectorAll('.panel').forEach(p => p.classList.toggle('active', p.id === 'tab-' + btn.dataset.tab));
  if (btn.dataset.tab === 'grocery') renderGrocery();
}));

/* ---------- planner ---------- */
function renderPlanner() {
  const monday = mondayOf(weekOffset);
  const key = isoDate(monday);
  document.getElementById('weekLabel').textContent = weekLabel(monday);

  // Recipe chips (draggable)
  const chips = document.getElementById('recipeChips');
  chips.innerHTML = recipes.length
    ? recipes.map(r => `<div class="chip" draggable="true" data-recipe="${r.id}">${esc(r.name)}</div>`).join('')
    : '<p class="hint">No recipes yet. Add some in the Recipes tab.</p>';

  // Calendar grid
  const plan = weekPlan(key);
  const options = recipes.map(r => `<option value="${r.id}">${esc(r.name)}</option>`).join('');
  let html = '<thead><tr><th></th>' + DAYS.map(d => `<th>${d}</th>`).join('') + '</tr></thead><tbody>';
  MEALS.forEach((meal, m) => {
    html += `<tr><th class="meal-col" style="vertical-align:top">${meal}</th>`;
    DAYS.forEach((_, d) => {
      const slot = `${d}-${m}`;
      const rid = plan[slot];
      const r = rid && recipeById(rid);
      html += `<td class="slot" data-slot="${slot}">`;
      if (r) {
        html += `<div class="slot-filled"><span>${esc(r.name)}</span><button title="Remove" data-clear="${slot}">×</button></div>`;
      } else {
        html += `<div class="slot-head">${meal}</div>`;
        html += `<select data-pick="${slot}"><option value="">+ add…</option>${options}</select>`;
      }
      html += '</td>';
    });
    html += '</tr>';
  });
  html += '</tbody>';
  document.getElementById('calendar').innerHTML = html;
}

// Drag from chips
document.getElementById('recipeChips').addEventListener('dragstart', e => {
  const chip = e.target.closest('.chip');
  if (chip) e.dataTransfer.setData('text/plain', chip.dataset.recipe);
});

// Drop onto slots
const calendar = document.getElementById('calendar');
calendar.addEventListener('dragover', e => {
  const td = e.target.closest('td.slot');
  if (!td) return;
  e.preventDefault();
  calendar.querySelectorAll('td.slot.over').forEach(t => t !== td && t.classList.remove('over'));
  td.classList.add('over');
});
calendar.addEventListener('dragleave', e => {
  const td = e.target.closest('td.slot');
  if (td && !td.contains(e.relatedTarget)) td.classList.remove('over');
});
calendar.addEventListener('drop', e => {
  const td = e.target.closest('td.slot');
  if (!td) return;
  e.preventDefault();
  td.classList.remove('over');
  const rid = e.dataTransfer.getData('text/plain');
  if (rid && recipeById(rid)) setSlot(td.dataset.slot, rid);
});

// Dropdown assign + remove (also works on touch screens)
calendar.addEventListener('change', e => {
  const sel = e.target.closest('select[data-pick]');
  if (sel && sel.value) setSlot(sel.dataset.pick, sel.value);
});
calendar.addEventListener('click', e => {
  const btn = e.target.closest('button[data-clear]');
  if (!btn) return;
  const plan = weekPlan(isoDate(mondayOf(weekOffset)));
  delete plan[btn.dataset.clear];
  save(); renderPlanner();
});

function setSlot(slot, rid) {
  weekPlan(isoDate(mondayOf(weekOffset)))[slot] = rid;
  save(); renderPlanner();
}

document.getElementById('prevWeek').onclick = () => { weekOffset--; renderPlanner(); };
document.getElementById('nextWeek').onclick = () => { weekOffset++; renderPlanner(); };
document.getElementById('thisWeek').onclick = () => { weekOffset = 0; renderPlanner(); };

/* ---------- recipes ---------- */
const recipeList = document.getElementById('recipeList');
const form = document.getElementById('recipeForm');
const ingRows = document.getElementById('ingredientRows');

function renderRecipes() {
  if (!recipes.length) {
    recipeList.innerHTML = '<div class="empty">No recipes yet. Click “+ New recipe” to add your first one.</div>';
    return;
  }
  recipeList.innerHTML = recipes.map(r => `
    <div class="recipe-card" draggable="true" data-recipe="${r.id}">
      <strong>${esc(r.name)}</strong>
      <div class="meta">Serves ${esc(r.servings)} · ${r.ingredients.length} ingredient${r.ingredients.length === 1 ? '' : 's'}</div>
      <ul>${r.ingredients.slice(0, 4).map(i => `<li>${esc(i.qty)} ${esc(i.unit === 'piece' ? '' : i.unit)} ${esc(i.name)}</li>`).join('')}
        ${r.ingredients.length > 4 ? `<li>…and ${r.ingredients.length - 4} more</li>` : ''}</ul>
      <div class="actions">
        <button class="btn small" data-edit="${r.id}">Edit</button>
        <button class="btn small danger" data-delete="${r.id}">Delete</button>
      </div>
    </div>`).join('');
}

recipeList.addEventListener('dragstart', e => {
  const card = e.target.closest('.recipe-card');
  if (card) e.dataTransfer.setData('text/plain', card.dataset.recipe);
});
recipeList.addEventListener('click', e => {
  const edit = e.target.closest('[data-edit]');
  const del = e.target.closest('[data-delete]');
  if (edit) openForm(recipeById(edit.dataset.edit));
  if (del) {
    const r = recipeById(del.dataset.delete);
    if (!confirm(`Delete “${r.name}”? It will also be removed from the planner.`)) return;
    recipes = recipes.filter(x => x.id !== r.id);
    Object.values(plans).forEach(p => Object.keys(p).forEach(s => p[s] === r.id && delete p[s]));
    save(); renderRecipes(); renderPlanner();
  }
});

function ingRowHTML(ing = { name: '', qty: '', unit: 'g', aisle: '' }) {
  const unitOpts = UNIT_OPTIONS.map(u => `<option value="${u}" ${u === ing.unit ? 'selected' : ''}>${u}</option>`).join('');
  const aisleOpts = AISLES.map(a => `<option ${a === ing.aisle ? 'selected' : ''}>${a}</option>`).join('');
  return `<div class="ing-row">
      <input data-f="name" placeholder="Ingredient" value="${esc(ing.name)}" />
      <input data-f="qty" type="number" step="any" min="0" placeholder="Qty" value="${esc(ing.qty)}" />
      <select data-f="unit">${unitOpts}</select>
      <select data-f="aisle"><option value="">Auto aisle</option>${aisleOpts}</select>
      <button type="button" title="Remove" data-remove>×</button>
    </div>`;
}

function openForm(recipe = null) {
  form.hidden = false;
  document.getElementById('formTitle').textContent = recipe ? 'Edit recipe' : 'New recipe';
  document.getElementById('recipeId').value = recipe ? recipe.id : '';
  document.getElementById('rName').value = recipe ? recipe.name : '';
  document.getElementById('rServings').value = recipe ? recipe.servings : 2;
  document.getElementById('rSteps').value = recipe ? recipe.steps : '';
  const ings = recipe && recipe.ingredients.length ? recipe.ingredients : [{ name: '', qty: '', unit: 'g', aisle: '' }];
  ingRows.innerHTML = `<div class="ing-head"><span>Ingredient</span><span>Qty</span><span>Unit</span><span>Aisle</span><span></span></div>`
    + ings.map(ingRowHTML).join('');
  form.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

document.getElementById('newRecipe').onclick = () => openForm(null);
document.getElementById('cancelRecipe').onclick = () => { form.hidden = true; };
document.getElementById('addIngredient').onclick = () => {
  ingRows.insertAdjacentHTML('beforeend', ingRowHTML());
};
ingRows.addEventListener('click', e => {
  if (e.target.closest('[data-remove]')) e.target.closest('.ing-row').remove();
});

form.addEventListener('submit', e => {
  e.preventDefault();
  const ingredients = [...ingRows.querySelectorAll('.ing-row')].map(row => {
    const g = f => row.querySelector(`[data-f="${f}"]`).value;
    return { name: g('name').trim(), qty: Number(g('qty')) || 0, unit: g('unit'), aisle: g('aisle') };
  }).filter(i => i.name);

  const data = {
    name: document.getElementById('rName').value.trim(),
    servings: Number(document.getElementById('rServings').value) || 1,
    steps: document.getElementById('rSteps').value.trim(),
    ingredients,
  };
  const id = document.getElementById('recipeId').value;
  if (id) {
    Object.assign(recipeById(id), data);
  } else {
    recipes.push({ id: uid(), ...data });
  }
  save();
  form.hidden = true;
  renderRecipes(); renderPlanner();
});

/* ---------- grocery list ---------- */
function buildGrocery(key) {
  const plan = plans[key] || {};
  const totals = new Map(); // "name|family" -> entry

  for (const rid of Object.values(plan)) {
    const r = recipeById(rid);
    if (!r) continue;
    for (const ing of r.ingredients) {
      const name = norm(ing.name);
      if (!name) continue;
      const [family, factor] = UNITS[ing.unit] || UNITS.piece;
      const k = name + '|' + family;
      let e = totals.get(k);
      if (!e) {
        e = { name: ing.name.trim(), family, base: 0, aisle: '', key: name };
        totals.set(k, e);
      }
      e.base += (Number(ing.qty) || 0) * factor;
      // Keep an explicit aisle choice if any recipe made one
      if (ing.aisle && ing.aisle !== 'Other') e.aisle = ing.aisle;
    }
  }

  return [...totals.values()].map(e => {
    let qty = e.base, unit = 'pcs';
    if (e.family === 'mass') { unit = qty >= 1000 ? 'kg' : 'g'; qty = unit === 'kg' ? qty / 1000 : qty; }
    if (e.family === 'vol') { unit = qty >= 1000 ? 'l' : 'ml'; qty = unit === 'l' ? qty / 1000 : qty; }
    return { ...e, qty: round(qty), unit, aisle: e.aisle || guessAisle(e.name) };
  });
}

function renderGrocery() {
  const monday = mondayOf(groceryOffset);
  const key = isoDate(monday);
  document.getElementById('gWeekLabel').textContent = weekLabel(monday);

  const items = buildGrocery(key);
  const container = document.getElementById('groceryList');
  if (!items.length) {
    container.innerHTML = '<div class="empty">Nothing planned for this week yet. Add meals in the Planner.</div>';
    return;
  }

  const byAisle = {};
  items.forEach(it => (byAisle[it.aisle] ||= []).push(it));

  container.innerHTML = AISLES.filter(a => byAisle[a]).map(aisle => `
    <div class="aisle">
      <h3>${esc(aisle)}</h3>
      ${byAisle[aisle].sort((a, b) => a.name.localeCompare(b.name)).map(it => {
        const have = pantry.has(it.key);
        return `<div class="item ${have ? 'have' : ''}">
          <label><input type="checkbox" data-have="${esc(it.key)}" ${have ? 'checked' : ''}/> ${esc(it.name)}</label>
          <span class="qty">${it.qty ? esc(it.qty) + ' ' + esc(it.unit) : ''}</span>
        </div>`;
      }).join('')}
    </div>`).join('');
}

document.getElementById('groceryList').addEventListener('change', e => {
  const cb = e.target.closest('input[data-have]');
  if (!cb) return;
  cb.checked ? pantry.add(cb.dataset.have) : pantry.delete(cb.dataset.have);
  save(); renderGrocery();
});
document.getElementById('gPrev').onclick = () => { groceryOffset--; renderGrocery(); };
document.getElementById('gNext').onclick = () => { groceryOffset++; renderGrocery(); };

/* ---------- boot ---------- */
renderRecipes();
renderPlanner();
