import React, { useMemo, useState } from 'react';
import { createRoot } from 'react-dom/client';
import {
  Activity,
  AlertTriangle,
  CalendarDays,
  ChefHat,
  DollarSign,
  Download,
  Loader2,
  ShoppingCart,
  Sparkles,
  Store,
  Target
} from 'lucide-react';
import './styles.css';

const storeOptions = ['Trader Joe\'s', 'Kroger', 'Walmart', 'Whole Foods', 'Costco', 'Local market'];

function App() {
  const [form, setForm] = useState({
    budget: 130,
    days: 7,
    householdSize: 2,
    fitnessGoal: 'Build lean muscle',
    allergies: 'shellfish',
    groceryStores: ['Trader Joe\'s', 'Kroger'],
    prepStyle: 'balanced'
  });
  const [plan, setPlan] = useState(null);
  const [source, setSource] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const totals = useMemo(() => {
    if (!plan?.shoppingList) return { items: 0, cost: 0 };
    return {
      items: plan.shoppingList.length,
      cost: plan.shoppingList.reduce((sum, item) => sum + item.estimatedCost, 0)
    };
  }, [plan]);

  function updateField(field, value) {
    setForm((current) => ({ ...current, [field]: value }));
  }

  function toggleStore(store) {
    setForm((current) => {
      const selected = current.groceryStores.includes(store);
      return {
        ...current,
        groceryStores: selected
          ? current.groceryStores.filter((item) => item !== store)
          : [...current.groceryStores, store]
      };
    });
  }

  async function generatePlan(event) {
    event.preventDefault();
    setLoading(true);
    setError('');

    try {
      const response = await fetch('http://127.0.0.1:5174/api/meal-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(form)
      });

      const data = await response.json();
      if (!response.ok) throw new Error(data.message || 'Unable to generate meal plan.');
      setPlan(data.plan);
      setSource(data.source);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }

  function downloadPlan() {
    if (!plan) return;
    const blob = new Blob([JSON.stringify({ input: form, plan }, null, 2)], {
      type: 'application/json'
    });
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement('a');
    anchor.href = url;
    anchor.download = 'platewise-meal-plan.json';
    anchor.click();
    URL.revokeObjectURL(url);
  }

  return (
    <main className="app-shell">
      <section className="workspace">
        <aside className="planner-panel">
          <div className="brand">
            <span className="brand-mark"><ChefHat size={24} /></span>
            <div>
              <p>PlateWise AI</p>
              <span>Meal planning and grocery intelligence</span>
            </div>
          </div>

          <form onSubmit={generatePlan} className="planner-form">
            <label>
              <span><DollarSign size={16} /> Weekly budget</span>
              <input
                type="number"
                min="25"
                value={form.budget}
                onChange={(event) => updateField('budget', Number(event.target.value))}
              />
            </label>

            <div className="field-grid">
              <label>
                <span><CalendarDays size={16} /> Days</span>
                <input
                  type="number"
                  min="3"
                  max="14"
                  value={form.days}
                  onChange={(event) => updateField('days', Number(event.target.value))}
                />
              </label>
              <label>
                <span><Activity size={16} /> People</span>
                <input
                  type="number"
                  min="1"
                  max="8"
                  value={form.householdSize}
                  onChange={(event) => updateField('householdSize', Number(event.target.value))}
                />
              </label>
            </div>

            <label>
              <span><Target size={16} /> Fitness goal</span>
              <select
                value={form.fitnessGoal}
                onChange={(event) => updateField('fitnessGoal', event.target.value)}
              >
                <option>Build lean muscle</option>
                <option>Weight loss</option>
                <option>Endurance training</option>
                <option>General wellness</option>
              </select>
            </label>

            <label>
              <span><AlertTriangle size={16} /> Allergies</span>
              <input
                value={form.allergies}
                placeholder="nuts, dairy, shellfish"
                onChange={(event) => updateField('allergies', event.target.value)}
              />
            </label>

            <fieldset>
              <legend><Store size={16} /> Grocery stores</legend>
              <div className="store-list">
                {storeOptions.map((store) => (
                  <button
                    type="button"
                    key={store}
                    className={form.groceryStores.includes(store) ? 'selected' : ''}
                    onClick={() => toggleStore(store)}
                  >
                    {store}
                  </button>
                ))}
              </div>
            </fieldset>

            <div className="segmented" aria-label="Meal prep style">
              {[
                ['balanced', 'Balanced'],
                ['quick', 'Quick'],
                ['meal-prep', 'Prep']
              ].map(([value, label]) => (
                <button
                  type="button"
                  key={value}
                  className={form.prepStyle === value ? 'active' : ''}
                  onClick={() => updateField('prepStyle', value)}
                >
                  {label}
                </button>
              ))}
            </div>

            <button className="primary-action" disabled={loading}>
              {loading ? <Loader2 className="spin" size={18} /> : <Sparkles size={18} />}
              Generate plan
            </button>
          </form>
        </aside>

        <section className="results-panel">
          <header className="results-header">
            <div>
              <p className="eyebrow">AI recommendation engine</p>
              <h1>Personalized meals, budget-aware cart, store-ready list.</h1>
            </div>
            <button className="icon-button" onClick={downloadPlan} disabled={!plan} title="Download JSON">
              <Download size={20} />
            </button>
          </header>

          {error && <div className="error-banner">{error}</div>}

          {!plan ? (
            <EmptyState />
          ) : (
            <div className="result-grid">
              <section className="summary-strip">
                <Metric label="Source" value={source === 'openai' ? 'OpenAI' : 'Local AI'} />
                <Metric label="Estimated cart" value={`$${totals.cost.toFixed(2)}`} />
                <Metric label="Items" value={totals.items} />
                <Metric label="Requested budget" value={`$${Number(plan.budget.requested).toFixed(2)}`} />
              </section>

              <section className="overview-band">
                <h2>{plan.overview}</h2>
                <p>{plan.budget.storeStrategy}</p>
              </section>

              <section className="days-list">
                {plan.days.map((day) => (
                  <article key={day.day} className="day-card">
                    <div className="day-topline">
                      <strong>Day {day.day}</strong>
                      <span>${Number(day.cost).toFixed(2)}</span>
                    </div>
                    <dl>
                      <div><dt>Breakfast</dt><dd>{day.meals.breakfast}</dd></div>
                      <div><dt>Lunch</dt><dd>{day.meals.lunch}</dd></div>
                      <div><dt>Dinner</dt><dd>{day.meals.dinner}</dd></div>
                    </dl>
                    <p>{day.prepNote}</p>
                  </article>
                ))}
              </section>

              <section className="shopping-panel">
                <div className="section-title">
                  <ShoppingCart size={18} />
                  <h2>Shopping list</h2>
                </div>
                <div className="shopping-table">
                  {plan.shoppingList.map((item) => (
                    <div key={item.item} className="shopping-row">
                      <span>{item.item}</span>
                      <span>{item.category}</span>
                      <span>{item.quantity}</span>
                      <strong>${Number(item.estimatedCost).toFixed(2)}</strong>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          )}
        </section>
      </section>
    </main>
  );
}

function Metric({ label, value }) {
  return (
    <div className="metric">
      <span>{label}</span>
      <strong>{value}</strong>
    </div>
  );
}

function EmptyState() {
  return (
    <div className="empty-state">
      <Sparkles size={34} />
      <h2>Ready when your constraints are.</h2>
      <p>Enter a budget, goal, allergies, and preferred stores to generate a practical meal plan and grocery list.</p>
    </div>
  );
}

createRoot(document.getElementById('root')).render(<App />);
