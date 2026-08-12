# PlateWise AI Meal Planning Platform

PlateWise AI is a full-stack meal planning platform where users enter a weekly budget, fitness goal, allergies, household size, and preferred grocery stores. The app generates a personalized meal plan with daily meals, budget estimates, store-aware shopping guidance, and a downloadable shopping list.

## Why This Project Matters

This project shows how AI can solve a real consumer problem: planning meals around money, health goals, dietary restrictions, and grocery availability. It demonstrates recommendation systems, API design, and practical product thinking for a business-ready use case.

## Features

- Budget-aware meal recommendations
- Fitness goal targeting for muscle gain, weight loss, endurance, or wellness
- Allergy-conscious meal substitutions
- Grocery store preference handling
- Multi-day meal planning
- Shopping list with categories, quantities, and estimated costs
- Optional OpenAI API integration
- Local recommendation fallback when no API key is configured

## Tech Stack

- React
- Node.js
- Express
- OpenAI API-ready architecture
- HTML, CSS, and JavaScript zero-install demo server

## Getting Started

### Run the zero-install local demo

```bash
node server/standalone.js
```

Open:

```text
http://127.0.0.1:5174
```

### Run the React development app

Install dependencies:

```bash
npm install
```

Start the full-stack development environment:

```bash
npm run dev
```

## OpenAI Setup

Create a `.env` file:

```bash
OPENAI_API_KEY=your_api_key_here
PORT=5174
```

Without an API key, the app still works using the built-in local recommendation engine.

## Deployment

This app can be deployed as a Node web service on Render.

Recommended Render settings:

```text
Build Command: npm install
Start Command: node server/standalone.js
```

After deployment, add the live Render URL to the GitHub repository website field so visitors can open the running app directly from the repo page.

## API

`POST /api/meal-plan`

Example request:

```json
{
  "budget": 130,
  "days": 7,
  "householdSize": 2,
  "fitnessGoal": "Build lean muscle",
  "allergies": "shellfish",
  "groceryStores": ["Trader Joe's", "Kroger"],
  "prepStyle": "balanced"
}
```

## Portfolio Skills Demonstrated

- Recommendation systems
- Full-stack API integration
- AI API orchestration
- Product-focused UI design
- Real-world business value
- Budget and constraint-based planning
