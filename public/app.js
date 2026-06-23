const storeOptions = ['Trader Joe\'s', 'Kroger', 'Walmart', 'Whole Foods', 'Costco', 'Local market'];
const prepOptions = [
  ['balanced', 'Balanced'],
  ['quick', 'Quick'],
  ['meal-prep', 'Prep']
];

const state = {
  groceryStores: ['Trader Joe\'s', 'Kroger'],
  prepStyle: 'balanced',
  latestPlan: null
};

const stores = document.querySelector('#stores');
const prepStyle = document.querySelector('#prep-style');
const form = document.querySelector('#planner-form');
const results = document.querySelector('#results');
const error = document.querySelector('#error');
const button = document.querySelector('#generate');
const download = document.querySelector('#download');

renderStores();
renderPrepStyle();

form.addEventListener('submit', async (event) => {
  event.preventDefault();
  button.textContent = 'Generating...';
  button.disabled = true;
  error.innerHTML = '';

  try {
    const response = await fetch('/api/meal-plan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(readForm())
    });
    const data = await response.json();
    if (!response.ok) throw new Error(data.message || 'Unable to generate meal plan.');
    state.latestPlan = data;
    download.disabled = false;
    renderPlan(data);
  } catch (err) {
    error.innerHTML = `<div class="error-banner">${escapeHtml(err.message)}</div>`;
  } finally {
    button.textContent = 'Generate plan';
    button.disabled = false;
  }
});

download.addEventListener('click', () => {
  if (!state.latestPlan) return;
  const blob = new Blob([JSON.stringify(state.latestPlan, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = 'platewise-meal-plan.json';
  anchor.click();
  URL.revokeObjectURL(url);
});

function renderStores() {
  stores.innerHTML = storeOptions.map((store) => `
    <button type="button" class="${state.groceryStores.includes(store) ? 'selected' : ''}" data-store="${escapeHtml(store)}">
      ${escapeHtml(store)}
    </button>
  `).join('');

  stores.querySelectorAll('button').forEach((storeButton) => {
    storeButton.addEventListener('click', () => {
      const store = storeButton.dataset.store;
      state.groceryStores = state.groceryStores.includes(store)
        ? state.groceryStores.filter((item) => item !== store)
        : [...state.groceryStores, store];
      renderStores();
    });
  });
}

function renderPrepStyle() {
  prepStyle.innerHTML = prepOptions.map(([value, label]) => `
    <button type="button" class="${state.prepStyle === value ? 'active' : ''}" data-style="${value}">
      ${label}
    </button>
  `).join('');

  prepStyle.querySelectorAll('button').forEach((styleButton) => {
    styleButton.addEventListener('click', () => {
      state.prepStyle = styleButton.dataset.style;
      renderPrepStyle();
    });
  });
}

function readForm() {
  return {
    budget: Number(document.querySelector('#budget').value),
    days: Number(document.querySelector('#days').value),
    householdSize: Number(document.querySelector('#householdSize').value),
    fitnessGoal: document.querySelector('#fitnessGoal').value,
    allergies: document.querySelector('#allergies').value,
    groceryStores: state.groceryStores,
    prepStyle: state.prepStyle
  };
}

function renderPlan({ source, plan }) {
  const total = plan.shoppingList.reduce((sum, item) => sum + Number(item.estimatedCost), 0);
  results.className = 'result-grid';
  results.innerHTML = `
    <section class="summary-strip">
      ${metric('Source', source === 'openai' ? 'OpenAI' : 'Local AI')}
      ${metric('Estimated cart', `$${total.toFixed(2)}`)}
      ${metric('Items', plan.shoppingList.length)}
      ${metric('Budget', `$${Number(plan.budget.requested).toFixed(2)}`)}
    </section>
    <section class="overview-band">
      <h2>${escapeHtml(plan.overview)}</h2>
      <p>${escapeHtml(plan.budget.storeStrategy)}</p>
    </section>
    <section class="days-list">
      ${plan.days.map((day) => `
        <article class="day-card">
          <div class="day-topline">
            <strong>Day ${day.day}</strong>
            <span>$${Number(day.cost).toFixed(2)}</span>
          </div>
          <dl>
            ${mealRow('Breakfast', day.meals.breakfast)}
            ${mealRow('Lunch', day.meals.lunch)}
            ${mealRow('Dinner', day.meals.dinner)}
          </dl>
          <p>${escapeHtml(day.prepNote)}</p>
        </article>
      `).join('')}
    </section>
    <section class="shopping-panel">
      <div class="section-title"><h2>Shopping list</h2></div>
      <div class="shopping-table">
        ${plan.shoppingList.map((item) => `
          <div class="shopping-row">
            <span>${escapeHtml(item.item)}</span>
            <span>${escapeHtml(item.category)}</span>
            <span>${escapeHtml(item.quantity)}</span>
            <strong>$${Number(item.estimatedCost).toFixed(2)}</strong>
          </div>
        `).join('')}
      </div>
    </section>
  `;
}

function metric(label, value) {
  return `<div class="metric"><span>${escapeHtml(label)}</span><strong>${escapeHtml(String(value))}</strong></div>`;
}

function mealRow(label, value) {
  return `<div><dt>${escapeHtml(label)}</dt><dd>${escapeHtml(value)}</dd></div>`;
}

function escapeHtml(value) {
  return String(value)
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#039;');
}
