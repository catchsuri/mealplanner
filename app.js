/* Meal Planner — vanilla JS, data saved in localStorage (no backend). */

const DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const MEALS = ['Breakfast', 'Lunch', 'Dinner'];
const KEY = {
  recipes: 'mp.recipes.v1', plans: 'mp.plans.v1', pantry: 'mp.pantry.v1',
  got: 'mp.got.v1', extras: 'mp.extras.v1',
};

const $ = sel => document.querySelector(sel);

function load(key, fallback) {
  try { return JSON.parse(localStorage.getItem(key)) ?? fallback; } catch { return fallback; }
}

let recipes = load(KEY.recipes, []);
let plans = load(KEY.plans, {});            // { monday: { "day-meal": { id, servings } } }
let pantry = new Set(load(KEY.pantry, [])); // ingredient keys already at home
let got = load(KEY.got, {});                // { monday: [item keys in the trolley] }
let extras = load(KEY.extras, {});          // { monday: [{ id, name }] }
let weekOffset = 0;
let filter = -1;                            // meal filter on the recipes screen

function save() {
  const data = { recipes, plans, pantry: [...pantry], got, extras };
  try {
    for (const [name, key] of Object.entries(KEY)) localStorage.setItem(key, JSON.stringify(data[name]));
  } catch {
    toast('Could not save: browser storage is full or blocked.');
  }
}
function commit() { save(); render(); }

/* ---------- helpers ---------- */
function esc(s) {
  return String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
}
function uid() { return Math.random().toString(36).slice(2, 10) + Date.now().toString(36); }
const recipeById = id => recipes.find(r => r.id === id);
const monday = (offset = weekOffset) => mondayOf(offset);
const weekKey = (offset = weekOffset) => isoDate(monday(offset));
const plan = () => plans[weekKey()] || {};
const stepsOf = r => String(r.steps || '').split('\n').map(s => s.trim()).filter(Boolean);
const shortDate = d => d.toLocaleDateString(undefined, { day: 'numeric', month: 'short' });
function hue(r) { return [...r.name].reduce((h, c) => (h * 31 + c.codePointAt(0)) % 360, 7); }
const cover = r => `<span class="cover" style="--hue:${hue(r)}">${esc(r.emoji || '🍽️')}</span>`;
function amountOf(ing, scale) {
  if (!ing.qty) return ing.name;
  return `${round(ing.qty * scale)} ${ing.unit === 'piece' ? '' : ing.unit + ' '}${ing.name}`;
}

/* ---------- toast with undo ---------- */
let toastTimer;
function toast(message, undo) {
  const el = $('#toast');
  el.innerHTML = `<span>${esc(message)}</span>${undo ? '<button>Undo</button>' : ''}`;
  if (undo) el.querySelector('button').onclick = () => { undo(); el.hidePopover(); };
  // re-opening puts the toast above any open dialog
  if (el.matches(':popover-open')) el.hidePopover();
  el.showPopover();
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => el.hidePopover(), 6000);
}

/* Replace this week's plan, offering undo. */
function setPlan(next, message) {
  const key = weekKey(), before = plans[key];
  plans[key] = next;
  commit();
  toast(message, () => { plans[key] = before || {}; commit(); });
}

/* ---------- rendering ---------- */
function render() {
  const start = monday();
  const end = new Date(start); end.setDate(end.getDate() + 6);
  $('#weekLabel').textContent = `${shortDate(start)} – ${shortDate(end)}`;
  $('#weekKicker').textContent = weekOffset === 0 ? 'This week' : weekOffset === 1 ? 'Next week'
    : weekOffset === -1 ? 'Last week' : String(start.getFullYear());
  $('#welcome').hidden = recipes.length > 0;
  renderPlanner();
  renderRecipes();
  renderGrocery();
}

function renderPlanner() {
  $('#tray').innerHTML = recipes.map(r =>
    `<div class="chip" draggable="true" data-recipe="${esc(r.id)}">${cover(r)}${esc(r.name)}</div>`).join('');

  const week = plan();
  const today = isoDate(new Date());
  $('#week').innerHTML = DAYS.map((day, d) => {
    const date = monday(); date.setDate(date.getDate() + d);
    const slots = MEALS.map((meal, m) => {
      const key = `${d}-${m}`;
      const slot = week[key] && slotOf(week[key]);
      const r = slot && recipeById(slot.id);
      const body = r ? `<div class="meal">
          <button class="meal-open" data-act="cook" data-id="${esc(r.id)}" data-servings="${slot.servings || r.servings}">${cover(r)}<span>${esc(r.name)}</span></button>
          <div class="meal-foot">
            <button data-act="servings" data-slot="${key}" data-step="-1" aria-label="Fewer servings">−</button>
            <span title="Servings">👤 ${esc(slot.servings || r.servings)}</span>
            <button data-act="servings" data-slot="${key}" data-step="1" aria-label="More servings">+</button>
            <button class="remove" data-act="remove" data-slot="${key}" aria-label="Remove ${esc(r.name)}">×</button>
          </div></div>`
        : `<button class="add-slot" data-act="pick" data-slot="${key}" aria-label="Add ${meal} on ${day}">+</button>`;
      return `<div class="slot" data-slot="${key}"><p class="slot-label">${meal}</p>${body}</div>`;
    }).join('');
    return `<article class="day ${isoDate(date) === today ? 'today' : ''}">
      <header><b>${date.getDate()}</b><span>${day}</span></header>${slots}</article>`;
  }).join('');

  const planned = Object.values(week).filter(v => recipeById(slotOf(v).id)).length;
  $('#weekSummary').textContent = `${planned} of 21 meals planned`;
}

function renderRecipes() {
  $('#pills').innerHTML = ['All', ...MEALS].map((label, i) =>
    `<button class="pill ${filter === i - 1 ? 'active' : ''}" data-act="filter" data-meal="${i - 1}">${label}</button>`).join('');
  const found = search($('#search').value)
    .filter(r => filter < 0 || !r.meals?.length || r.meals.includes(filter));
  $('#recipeGrid').innerHTML = found.length ? found.map(r => `
    <article class="recipe-card">
      <button class="cover" style="--hue:${hue(r)}" data-act="cook" data-id="${esc(r.id)}" aria-label="Open ${esc(r.name)}">${esc(r.emoji || '🍽️')}</button>
      <div class="body">
        <h2>${esc(r.name)}</h2>
        <div class="meta">${r.minutes ? `⏱ ${esc(r.minutes)} min · ` : ''}Serves ${esc(r.servings)} · ${r.ingredients.length} ingredient${r.ingredients.length === 1 ? '' : 's'}</div>
        <div class="actions">
          <button class="btn small primary" data-act="cook" data-id="${esc(r.id)}">Cook</button>
          <button class="btn small" data-act="edit" data-id="${esc(r.id)}">Edit</button>
          <button class="btn small ghost danger" data-act="delete" data-id="${esc(r.id)}">Delete</button>
        </div>
      </div>
    </article>`).join('')
    : `<div class="empty">${recipes.length ? 'No recipes match.' : 'No recipes yet.'}</div>`;
}

function search(text) {
  const q = text.trim().toLowerCase();
  return recipes.filter(r => !q || [r.name, ...r.ingredients.map(i => i.name)].some(s => s.toLowerCase().includes(q)));
}

/* ---------- grocery ---------- */
function groceryItems() {
  const own = (extras[weekKey()] || []).map(x => ({
    key: 'x:' + x.id, id: x.id, name: x.name, aisle: guessAisle(x.name), amount: '', extra: true,
  }));
  return [...buildGrocery(plan(), recipes), ...own].sort((a, b) => a.name.localeCompare(b.name));
}
const atHome = item => !item.extra && pantry.has(item.key);

function renderGrocery() {
  const items = groceryItems();
  const needed = items.filter(it => !atHome(it));
  const ticked = new Set(got[weekKey()] || []);
  const done = needed.filter(it => ticked.has(it.key)).length;
  const left = needed.length - done;

  $('#badge').hidden = !left;
  $('#badge').textContent = left;
  $('#progress').innerHTML = `<strong>${!needed.length ? 'Nothing to buy' : !left ? 'All done 🎉' : `${left} item${left === 1 ? '' : 's'} to get`}</strong>
    <div class="bar"><i style="width:${needed.length ? done / needed.length * 100 : 0}%"></i></div>`;

  const row = it => {
    const checked = ticked.has(it.key);
    const home = atHome(it);
    const action = it.extra
      ? `<button class="btn small ghost" data-act="remove-extra" data-id="${esc(it.id)}">Remove</button>`
      : `<button class="btn small ghost" data-act="pantry" data-key="${esc(it.key)}">${home ? 'Put back' : 'Have it'}</button>`;
    return `<div class="item ${checked && !home ? 'got' : ''}">
      <label>${home ? '' : `<input type="checkbox" data-got="${esc(it.key)}" ${checked ? 'checked' : ''}/>`}
        <span class="name">${esc(it.name)}</span><span class="qty">${esc(it.amount)}</span></label>${action}</div>`;
  };
  const section = (title, rows, cls = '') => `<div class="aisle ${cls}"><h3>${esc(title)}</h3>${rows.map(row).join('')}</div>`;

  const home = items.filter(atHome);
  $('#groceryList').innerHTML = (needed.length
    ? AISLES.map(a => [a, needed.filter(it => it.aisle === a)])
      .filter(([, rows]) => rows.length)
      .map(([a, rows]) => section(a, rows)).join('')
    : `<div class="empty">${items.length ? 'You already have everything for this week.' : 'Plan some meals and your list appears here.'}</div>`)
    + (home.length ? section('Already at home', home, 'at-home') : '');
}

function listAsText() {
  const ticked = new Set(got[weekKey()] || []);
  const rows = groceryItems().filter(it => !atHome(it) && !ticked.has(it.key));
  if (!rows.length) return '';
  return `Shopping list, week of ${shortDate(monday())}\n` + AISLES.map(a => {
    const inAisle = rows.filter(it => it.aisle === a);
    return inAisle.length ? `\n${a}\n` + inAisle.map(it => `- ${it.name}${it.amount ? ` (${it.amount})` : ''}`).join('\n') + '\n' : '';
  }).join('');
}

async function sendList(share) {
  const text = listAsText();
  if (!text) return toast('Nothing left to buy.');
  try {
    if (share && navigator.share) return await navigator.share({ text });
    await navigator.clipboard.writeText(text);
    toast('List copied.');
  } catch (e) {
    if (e.name !== 'AbortError') toast('Could not copy the list.');
  }
}

/* ---------- planning ---------- */
let pickingSlot = '';

function place(slot, id) {
  const r = recipeById(id);
  if (!r) return;
  plans[weekKey()] = { ...plan(), [slot]: { id, servings: r.servings } };
  commit();
}

function renderPicker() {
  const meal = Number(pickingSlot.split('-')[1]);
  const suits = r => !r.meals?.length || r.meals.includes(meal);
  const found = search($('#pickerSearch').value).sort((a, b) => suits(b) - suits(a));
  $('#pickerList').innerHTML = found.length ? found.map(r => `
    <button class="pick" data-act="choose" data-id="${esc(r.id)}">${cover(r)}
      <span>${esc(r.name)}<small>${r.minutes ? esc(r.minutes) + ' min · ' : ''}serves ${esc(r.servings)}</small></span></button>`).join('')
    : `<div class="empty">${recipes.length ? 'No recipes match.' : 'Add a recipe first, on the Recipes tab.'}</div>`;
}

/* ---------- demo data ---------- */
// Adds the sample recipes, fills last week and this week, and sets up a shop in
// progress. It only fills gaps, so your own entries stay.
function loadDemo() {
  const before = JSON.stringify({ recipes, plans, pantry: [...pantry], got, extras });
  recipes.push(...structuredClone(SAMPLES.filter(s => !recipeById(s.id))));
  const demo = SAMPLES.map(s => recipeById(s.id));
  // different starting points so the two weeks are not the same
  plans[weekKey(-1)] = autoFill(plans[weekKey(-1)] || {}, [...demo].reverse(), () => 0);
  plans[weekKey(0)] = autoFill(plans[weekKey(0)] || {}, demo, () => 0);
  ['olive oil', 'rice', 'honey'].forEach(name => pantry.add(norm(name)));
  const week = weekKey(0);
  if (!extras[week]?.length) {
    extras[week] = ['Kitchen roll', 'Dish soap', 'Coffee'].map(name => ({ id: uid(), name }));
  }
  if (!got[week]?.length) got[week] = ['banana', 'milk', 'egg'];
  weekOffset = 0;
  commit();
  toast('Demo data loaded.', () => {
    const old = JSON.parse(before);
    ({ recipes, plans, got, extras } = old);
    pantry = new Set(old.pantry);
    commit();
  });
}

/* ---------- recipe editor ---------- */
let editingId = '';

function ingRowHTML(ing = { name: '', qty: '', unit: 'g', aisle: '' }) {
  const unitOpts = UNIT_OPTIONS.map(u => `<option ${u === ing.unit ? 'selected' : ''}>${u}</option>`).join('');
  const aisleOpts = AISLES.map(a => `<option ${a === ing.aisle ? 'selected' : ''}>${esc(a)}</option>`).join('');
  return `<div class="ing-row">
      <input data-f="name" placeholder="Ingredient" aria-label="Ingredient" value="${esc(ing.name)}" />
      <input data-f="qty" type="number" step="any" min="0" placeholder="Qty" aria-label="Quantity" value="${esc(ing.qty || '')}" />
      <select data-f="unit" aria-label="Unit">${unitOpts}</select>
      <select data-f="aisle" aria-label="Aisle"><option value="">Auto aisle</option>${aisleOpts}</select>
      <button type="button" data-act="remove-ingredient" aria-label="Remove ingredient">×</button>
    </div>`;
}

function openEditor(r) {
  editingId = r?.id || '';
  $('#formTitle').textContent = r ? 'Edit recipe' : 'New recipe';
  $('#rEmoji').value = r?.emoji || '🍽️';
  $('#rName').value = r?.name || '';
  $('#rServings').value = r?.servings || 2;
  $('#rMinutes').value = r?.minutes || '';
  $('#rSteps').value = r?.steps || '';
  document.querySelectorAll('[name=meal]').forEach(c => { c.checked = !!r?.meals?.includes(Number(c.value)); });
  $('#ingredientRows').innerHTML = (r?.ingredients.length ? r.ingredients : [undefined]).map(i => ingRowHTML(i)).join('');
  $('#editor').showModal();
}

$('#recipeForm').addEventListener('submit', e => {
  e.preventDefault();
  const ingredients = [...document.querySelectorAll('.ing-row')].map(row => {
    const g = f => row.querySelector(`[data-f="${f}"]`).value;
    return { name: g('name').trim(), qty: Number(g('qty')) || 0, unit: g('unit'), aisle: g('aisle') };
  }).filter(i => i.name);
  const data = {
    name: $('#rName').value.trim() || 'Untitled',
    emoji: $('#rEmoji').value.trim() || '🍽️',
    servings: Number($('#rServings').value) || 1,
    minutes: Number($('#rMinutes').value) || 0,
    meals: [...document.querySelectorAll('[name=meal]:checked')].map(c => Number(c.value)),
    steps: $('#rSteps').value.trim(),
    ingredients,
  };
  if (editingId) Object.assign(recipeById(editingId), data);
  else recipes.push({ id: uid(), ...data });
  $('#editor').close();
  commit();
  toast('Recipe saved.');
});
// Escape would throw away what was typed
$('#editor').addEventListener('cancel', e => e.preventDefault());

function deleteRecipe(id) {
  const before = JSON.stringify({ recipes, plans });
  recipes = recipes.filter(r => r.id !== id);
  for (const week of Object.values(plans)) {
    for (const [slot, value] of Object.entries(week)) if (slotOf(value).id === id) delete week[slot];
  }
  commit();
  toast('Recipe deleted.', () => { ({ recipes, plans } = JSON.parse(before)); commit(); });
}

/* ---------- cook mode ---------- */
let cooking = null;   // { id, servings, step, used: Set of ingredient indexes }
let wakeLock = null;
let timers = [];      // { label, end }
let audio;

function openCook(id, servings) {
  const r = recipeById(id);
  if (!r) return;
  cooking = { id, servings: Number(servings) || r.servings, step: 0, used: new Set() };
  renderCook();
  $('#cook').showModal();
  keepAwake();
}

async function keepAwake() {
  try {
    const lock = await navigator.wakeLock?.request('screen');
    if ($('#cook').open) wakeLock = lock; else lock?.release();
  } catch { /* not supported or refused: the screen may sleep */ }
}
$('#cook').addEventListener('close', () => { wakeLock?.release(); wakeLock = null; });
document.addEventListener('visibilitychange', () => {
  if (document.visibilityState === 'visible' && $('#cook').open) keepAwake();
});

function renderCook() {
  const r = recipeById(cooking.id);
  const steps = stepsOf(r);
  const i = Math.min(cooking.step, Math.max(steps.length - 1, 0));
  const text = steps[i] || 'No steps saved for this recipe yet.';
  const scale = cooking.servings / (r.servings || 1);
  $('#cook').innerHTML = `<div class="cook-wrap">
    <div class="sheet-head"><h1>${esc(r.emoji || '🍽️')} ${esc(r.name)}</h1><button class="icon-btn" data-act="close" aria-label="Close">×</button></div>
    <div class="cook-grid">
      <div class="cook-ings">
        <h3>Ingredients</h3>
        <div class="servings">
          <button class="icon-btn" data-act="cook-servings" data-step="-1" aria-label="Fewer servings">−</button>
          <span>${cooking.servings} serving${cooking.servings === 1 ? '' : 's'}</span>
          <button class="icon-btn" data-act="cook-servings" data-step="1" aria-label="More servings">+</button>
        </div>
        ${r.ingredients.map((ing, n) => `<label><input type="checkbox" data-used="${n}" ${cooking.used.has(n) ? 'checked' : ''}/><span>${esc(amountOf(ing, scale))}</span></label>`).join('')}
      </div>
      <div>
        <div class="step">
          <p class="eyebrow">${steps.length ? `Step ${i + 1} of ${steps.length}` : 'Method'}</p>
          <p class="text">${esc(text)}</p>
          <div class="row">${findTimers(text).map(s => `<button class="btn" data-act="timer" data-seconds="${s}" data-label="Step ${i + 1}">⏱ Start ${clock(s)} timer</button>`).join('')}</div>
        </div>
        <div class="step-nav">
          <button class="btn" data-act="step" data-step="-1" ${i === 0 ? 'disabled' : ''}>‹ Back</button>
          ${i < steps.length - 1 ? '<button class="btn primary" data-act="step" data-step="1">Next ›</button>'
      : '<button class="btn primary" data-act="close">Done</button>'}
        </div>
        <div class="timers" id="timers"></div>
      </div>
    </div></div>`;
  renderTimers();
}

function clock(seconds) {
  const h = Math.floor(seconds / 3600), m = Math.floor(seconds / 60) % 60, s = seconds % 60;
  return (h ? `${h}:${String(m).padStart(2, '0')}` : m) + ':' + String(s).padStart(2, '0');
}

function renderTimers() {
  const el = $('#timers');
  if (el) {
    el.innerHTML = timers.map((t, i) =>
      `<button class="timer" data-act="stop-timer" data-index="${i}" title="Stop this timer">${esc(t.label)} · ${clock(Math.max(0, Math.ceil((t.end - Date.now()) / 1000)))} ×</button>`).join('');
  }
}

function beep() {
  if (!audio) return;
  for (let i = 0; i < 3; i++) {
    const osc = audio.createOscillator();
    osc.frequency.value = 880;
    osc.connect(audio.destination);
    osc.start(audio.currentTime + i * 0.4);
    osc.stop(audio.currentTime + i * 0.4 + 0.2);
  }
}

setInterval(() => {
  if (!timers.length) return;
  const finished = timers.filter(t => t.end <= Date.now());
  timers = timers.filter(t => t.end > Date.now());
  if (finished.length) {
    beep();
    navigator.vibrate?.([300, 100, 300]);
    toast(`Timer finished: ${finished.map(t => t.label).join(', ')}`);
  }
  renderTimers();
}, 500);

/* ---------- events ---------- */
function showTab(name) {
  document.querySelectorAll('.tab').forEach(b => b.classList.toggle('active', b.dataset.tab === name));
  document.querySelectorAll('.panel').forEach(p => p.classList.toggle('active', p.id === 'tab-' + name));
  $('#weekBar').hidden = name === 'recipes';
  window.scrollTo(0, 0);
}

const actions = {
  week: d => { weekOffset += Number(d.step); render(); },
  today: () => { weekOffset = 0; render(); },
  pick: d => {
    pickingSlot = d.slot;
    const [day, meal] = d.slot.split('-').map(Number);
    $('#pickerTitle').textContent = `${DAYS[day]} ${MEALS[meal].toLowerCase()}`;
    $('#pickerSearch').value = '';
    renderPicker();
    $('#picker').showModal();
  },
  choose: d => { $('#picker').close(); place(pickingSlot, d.id); },
  remove: d => {
    const next = { ...plan() };
    delete next[d.slot];
    setPlan(next, 'Meal removed.');
  },
  servings: d => {
    const slot = slotOf(plan()[d.slot]);
    const current = slot.servings || recipeById(slot.id).servings;
    const servings = Math.min(50, Math.max(1, current + Number(d.step)));
    plans[weekKey()] = { ...plan(), [d.slot]: { id: slot.id, servings } };
    commit();
  },
  autofill: () => {
    if (!recipes.length) return toast('Add some recipes first.');
    const next = autoFill(plan(), recipes);
    const added = Object.keys(next).length - Object.keys(plan()).length;
    if (!added) return toast('No empty slot that your recipes suit.');
    setPlan(next, `Added ${added} meal${added === 1 ? '' : 's'}.`);
  },
  'copy-week': () => {
    const previous = plans[weekKey(weekOffset - 1)] || {};
    const next = { ...previous, ...plan() };
    const added = Object.keys(next).length - Object.keys(plan()).length;
    if (!added) return toast('Nothing to copy from the week before.');
    setPlan(next, `Copied ${added} meal${added === 1 ? '' : 's'}.`);
  },
  'clear-week': () => { if (Object.keys(plan()).length) setPlan({}, 'Week cleared.'); },
  demo: loadDemo,
  'new-recipe': () => openEditor(null),
  edit: d => openEditor(recipeById(d.id)),
  delete: d => deleteRecipe(d.id),
  filter: d => { filter = Number(d.meal); renderRecipes(); },
  'add-ingredient': () => $('#ingredientRows').insertAdjacentHTML('beforeend', ingRowHTML()),
  'remove-ingredient': (d, el) => el.closest('.ing-row').remove(),
  pantry: d => { pantry.has(d.key) ? pantry.delete(d.key) : pantry.add(d.key); commit(); },
  'remove-extra': d => {
    const key = weekKey(), before = extras[key];
    extras[key] = before.filter(x => x.id !== d.id);
    commit();
    toast('Item removed.', () => { extras[key] = before; commit(); });
  },
  share: () => sendList(true),
  'copy-list': () => sendList(false),
  print: () => window.print(),
  cook: d => openCook(d.id, d.servings),
  'cook-servings': d => { cooking.servings = Math.min(50, Math.max(1, cooking.servings + Number(d.step))); renderCook(); },
  step: d => { cooking.step += Number(d.step); renderCook(); },
  timer: d => {
    audio ||= new AudioContext(); // must be created on a click to be allowed to sound
    timers.push({ label: d.label, end: Date.now() + d.seconds * 1000 });
    renderTimers();
  },
  'stop-timer': d => { timers.splice(Number(d.index), 1); renderTimers(); },
  close: (d, el) => el.closest('dialog').close(),
};

document.addEventListener('click', e => {
  const tab = e.target.closest('.tab');
  if (tab) return showTab(tab.dataset.tab);
  const el = e.target.closest('[data-act]');
  if (el) return actions[el.dataset.act](el.dataset, el);
  if (e.target === $('#picker')) $('#picker').close(); // click on the backdrop
});

document.addEventListener('change', e => {
  const t = e.target;
  if (t.dataset.got !== undefined) {
    const ticked = new Set(got[weekKey()] || []);
    t.checked ? ticked.add(t.dataset.got) : ticked.delete(t.dataset.got);
    got[weekKey()] = [...ticked];
    commit();
  } else if (t.dataset.used !== undefined) {
    const n = Number(t.dataset.used);
    t.checked ? cooking.used.add(n) : cooking.used.delete(n);
  }
});

$('#search').addEventListener('input', renderRecipes);
$('#pickerSearch').addEventListener('input', renderPicker);
$('#extraForm').addEventListener('submit', e => {
  e.preventDefault();
  const name = $('#extraName').value.trim();
  if (!name) return;
  (extras[weekKey()] ||= []).push({ id: uid(), name });
  $('#extraName').value = '';
  commit();
});

// Drag a recipe onto a slot (mouse); touch screens use the + button
document.addEventListener('dragstart', e => {
  const chip = e.target.closest?.('.chip');
  if (chip) e.dataTransfer.setData('text/recipe', chip.dataset.recipe);
});
const weekEl = $('#week');
const clearOver = () => weekEl.querySelectorAll('.over').forEach(s => s.classList.remove('over'));
weekEl.addEventListener('dragover', e => {
  const slot = e.target.closest('.slot');
  if (!slot || !e.dataTransfer.types.includes('text/recipe')) return;
  e.preventDefault();
  clearOver();
  slot.classList.add('over');
});
weekEl.addEventListener('dragleave', e => { if (!weekEl.contains(e.relatedTarget)) clearOver(); });
weekEl.addEventListener('drop', e => {
  const slot = e.target.closest('.slot');
  if (!slot) return;
  e.preventDefault();
  clearOver();
  place(slot.dataset.slot, e.dataTransfer.getData('text/recipe'));
});

$('#theme').addEventListener('click', () => {
  const dark = document.documentElement.dataset.theme
    ? document.documentElement.dataset.theme === 'dark'
    : matchMedia('(prefers-color-scheme: dark)').matches;
  document.documentElement.dataset.theme = dark ? 'light' : 'dark';
  try { localStorage.setItem('mp.theme', document.documentElement.dataset.theme); } catch { /* not remembered */ }
});

/* ---------- install and offline ---------- */
let installPrompt;
window.addEventListener('beforeinstallprompt', e => {
  e.preventDefault();
  installPrompt = e;
  $('#install').hidden = false;
});
$('#install').addEventListener('click', async () => {
  await installPrompt?.prompt();
  $('#install').hidden = true;
});
if ('serviceWorker' in navigator) navigator.serviceWorker.register('sw.js').catch(() => {});

render();
