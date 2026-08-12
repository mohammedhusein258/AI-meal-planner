import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { extname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildFallbackPlan } from './planner.js';

const root = fileURLToPath(new URL('..', import.meta.url));
const port = Number(process.env.PORT || 5174);
const host = process.env.HOST || '0.0.0.0';

const mimeTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.json': 'application/json; charset=utf-8'
};

createServer(async (req, res) => {
  try {
    const url = new URL(req.url, `http://${req.headers.host}`);

    if (req.method === 'GET' && url.pathname === '/api/health') {
      return sendJson(res, { ok: true, aiEnabled: Boolean(process.env.OPENAI_API_KEY) });
    }

    if (req.method === 'POST' && url.pathname === '/api/meal-plan') {
      const input = normalizeInput(await readJson(req));
      if (!input.budget || !input.fitnessGoal) {
        return sendJson(res, { message: 'Budget and fitness goal are required.' }, 400);
      }

      const aiPlan = await tryOpenAiPlan(input);
      return sendJson(res, aiPlan || { source: 'local-recommender', plan: buildFallbackPlan(input) });
    }

    if (req.method !== 'GET') {
      return sendJson(res, { message: 'Not found' }, 404);
    }

    const pathname = url.pathname === '/' ? '/public/index.html' : `/public${url.pathname}`;
    const filePath = join(root, pathname);
    const content = await readFile(filePath);
    res.writeHead(200, { 'Content-Type': mimeTypes[extname(filePath)] || 'application/octet-stream' });
    res.end(content);
  } catch (error) {
    if (error.code === 'ENOENT') {
      const index = await readFile(join(root, 'public/index.html'));
      res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
      return res.end(index);
    }

    console.error(error);
    sendJson(res, { message: 'Unexpected server error' }, 500);
  }
}).listen(port, host, () => {
  console.log(`PlateWise AI running on ${host}:${port}`);
});

async function tryOpenAiPlan(input) {
  if (!process.env.OPENAI_API_KEY) return null;

  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.OPENAI_API_KEY}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        model: process.env.OPENAI_MODEL || 'gpt-4o-mini',
        temperature: 0.55,
        response_format: { type: 'json_object' },
        messages: [
          {
            role: 'system',
            content:
              'You are a meal planning API. Return strict JSON with keys: overview, days, shoppingList, budget, recommendations. Respect allergies and budget.'
          },
          { role: 'user', content: JSON.stringify(input) }
        ]
      })
    });

    if (!response.ok) return null;
    const data = await response.json();
    const plan = JSON.parse(data.choices?.[0]?.message?.content || '{}');
    return { source: 'openai', plan };
  } catch {
    return null;
  }
}

function readJson(req) {
  return new Promise((resolve, reject) => {
    let body = '';
    req.on('data', (chunk) => {
      body += chunk;
      if (body.length > 1_000_000) req.destroy();
    });
    req.on('end', () => {
      try {
        resolve(body ? JSON.parse(body) : {});
      } catch (error) {
        reject(error);
      }
    });
    req.on('error', reject);
  });
}

function sendJson(res, payload, status = 200) {
  res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' });
  res.end(JSON.stringify(payload));
}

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
