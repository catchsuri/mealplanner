/* Meal Planner — vanilla JS, data saved in localStorage (no backend). */

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MEALS = ['Breakfast', 'Lunch', 'Dinner'];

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
function weekLabel(monday) {
  const sun = new Date(monday); sun.setDate(sun.getDate() + 6);
  const f = d => d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
  return `${f(monday)} – ${f(sun)}`;
}
function weekPlan(key) { return plans[key] || (plans[key] = {}); }
function recipeById(id) { return recipes.find(r => r.id === id); }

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
      <details>
        <summary>Ingredients and steps</summary>
        <ul>${r.ingredients.map(i => `<li>${esc(i.qty || '')} ${esc(i.unit === 'piece' || !i.qty ? '' : i.unit)} ${esc(i.name)}</li>`).join('')}</ul>
        ${r.steps ? `<ol>${r.steps.split('\n').filter(s => s.trim()).map(s => `<li>${esc(s)}</li>`).join('')}</ol>` : ''}
      </details>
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
      <input data-f="qty" type="number" step="any" min="0" placeholder="Qty" value="${esc(ing.qty || '')}" />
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
function renderGrocery() {
  const monday = mondayOf(groceryOffset);
  document.getElementById('gWeekLabel').textContent = weekLabel(monday);

  const items = buildGrocery(plans[isoDate(monday)], recipes)
    .sort((a, b) => a.name.localeCompare(b.name));
  const container = document.getElementById('groceryList');
  if (!items.length) {
    container.innerHTML = '<div class="empty">Nothing planned for this week yet. Add meals in the Planner.</div>';
    return;
  }

  const row = it => {
    const have = pantry.has(it.key);
    return `<div class="item ${have ? 'have' : ''}">
      <span class="name">${esc(it.name)}</span>
      <span class="qty">${esc(it.amount)}</span>
      <label><input type="checkbox" data-have="${esc(it.key)}" aria-label="Have ${esc(it.name)}" ${have ? 'checked' : ''}/> Have it</label>
    </div>`;
  };
  const section = (title, rows, cls = '') =>
    `<div class="aisle ${cls}"><h3>${esc(title)}</h3>${rows.map(row).join('')}</div>`;

  const needed = items.filter(it => !pantry.has(it.key));
  const atHome = items.filter(it => pantry.has(it.key));
  container.innerHTML =
    (needed.length
      ? AISLES.map(a => [a, needed.filter(it => it.aisle === a)])
        .filter(([, rows]) => rows.length)
        .map(([a, rows]) => section(a, rows)).join('')
      : '<div class="empty">You already have everything for this week.</div>')
    + (atHome.length ? section('Already at home', atHome, 'at-home') : '');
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
