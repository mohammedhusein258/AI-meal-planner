import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import OpenAI from 'openai';
import { buildFallbackPlan } from './planner.js';

const app = express();
const port = process.env.PORT || 5174;
const openai = process.env.OPENAI_API_KEY
  ? new OpenAI({ apiKey: process.env.OPENAI_API_KEY })
  : null;

app.use(cors({ origin: ['http://127.0.0.1:5173', 'http://localhost:5173'] }));
app.use(express.json({ limit: '1mb' }));

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, aiEnabled: Boolean(openai) });
});

app.post('/api/meal-plan', async (req, res) => {
  const input = normalizeInput(req.body);

  if (!input.budget || !input.fitnessGoal) {
    return res.status(400).json({ message: 'Budget and fitness goal are required.' });
  }

  try {
    if (!openai) {
      return res.json({ source: 'local-recommender', plan: buildFallbackPlan(input) });
    }

    const completion = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      temperature: 0.55,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content:
            'You are a nutrition-aware meal planning API. Return strict JSON with keys: overview, days, shoppingList, budget, recommendations. Avoid ingredients listed as allergies. Keep meals realistic for the requested grocery stores.'
        },
        {
          role: 'user',
          content: JSON.stringify(input)
        }
      ]
    });

    const content = completion.choices[0]?.message?.content;
    const plan = JSON.parse(content);
    res.json({ source: 'openai', plan });
  } catch (error) {
    console.error(error);
    res.status(500).json({
      message: 'AI planning failed, but a local plan is available.',
      source: 'local-recommender',
      plan: buildFallbackPlan(input)
    });
  }
});

function normalizeInput(body) {
  return {
    budget: Number(body.budget),
    days: Number(body.days || 7),
    fitnessGoal: String(body.fitnessGoal || '').trim(),
    allergies: String(body.allergies || '').trim(),
    groceryStores: Array.isArray(body.groceryStores) ? body.groceryStores : [],
    householdSize: Number(body.householdSize || 1),
    prepStyle: String(body.prepStyle || 'balanced').trim()
  };
}

app.listen(port, () => {
  console.log(`Meal planner API running at http://127.0.0.1:${port}`);
});
