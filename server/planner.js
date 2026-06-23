const catalog = {
  muscle: [
    ['Greek yogurt power bowl', 'Turkey quinoa skillet', 'Salmon rice plate'],
    ['Egg white breakfast wrap', 'Chicken burrito bowl', 'Lean beef stir fry'],
    ['Protein oats', 'Tuna avocado toast', 'Tofu noodle bowl']
  ],
  weight: [
    ['Berry chia oats', 'Chicken chopped salad', 'Turkey lettuce tacos'],
    ['Spinach egg scramble', 'Lentil vegetable soup', 'Shrimp cauliflower rice'],
    ['Cottage cheese toast', 'Tuna cucumber bowl', 'Herby chicken tray bake']
  ],
  endurance: [
    ['Banana peanut oats', 'Pesto chicken pasta', 'Sweet potato chili'],
    ['Bagel egg sandwich', 'Mediterranean grain bowl', 'Teriyaki salmon noodles'],
    ['Yogurt granola cup', 'Turkey hummus wrap', 'Chicken rice soup']
  ],
  general: [
    ['Apple cinnamon oats', 'Chicken rice bowl', 'Sheet pan sausage and vegetables'],
    ['Avocado egg toast', 'Turkey veggie wrap', 'Bean and pepper tacos'],
    ['Smoothie bowl', 'Pasta tuna salad', 'Lemon chicken potatoes']
  ]
};

const groceryBase = [
  ['Rolled oats', 'Breakfast grains', 4],
  ['Eggs', 'Protein', 5],
  ['Greek yogurt', 'Protein', 6],
  ['Chicken breast', 'Protein', 13],
  ['Ground turkey', 'Protein', 9],
  ['Salmon fillets', 'Protein', 16],
  ['Brown rice', 'Pantry', 3],
  ['Quinoa', 'Pantry', 6],
  ['Sweet potatoes', 'Produce', 4],
  ['Mixed greens', 'Produce', 5],
  ['Frozen berries', 'Frozen', 5],
  ['Bell peppers', 'Produce', 4],
  ['Broccoli', 'Produce', 4],
  ['Black beans', 'Pantry', 3],
  ['Whole grain wraps', 'Bakery', 4],
  ['Avocados', 'Produce', 5]
];

export function buildFallbackPlan(input) {
  const goalKey = resolveGoal(input.fitnessGoal);
  const days = Math.min(Math.max(input.days || 7, 3), 14);
  const allergies = input.allergies.toLowerCase();
  const meals = catalog[goalKey].flat();
  const costTarget = input.budget / days;

  const dayPlans = Array.from({ length: days }, (_, index) => {
    const breakfast = safeMeal(meals[index % meals.length], allergies);
    const lunch = safeMeal(meals[(index + 1) % meals.length], allergies);
    const dinner = safeMeal(meals[(index + 2) % meals.length], allergies);

    return {
      day: index + 1,
      calories: estimateCalories(goalKey, input.householdSize),
      cost: roundCurrency(costTarget * (0.92 + (index % 3) * 0.04)),
      meals: { breakfast, lunch, dinner },
      prepNote: prepNote(input.prepStyle, index)
    };
  });

  const shoppingList = groceryBase
    .filter(([item]) => !allergies.includes(item.toLowerCase()))
    .map(([item, category, price]) => ({
      item,
      category,
      quantity: quantityFor(item, days, input.householdSize),
      estimatedCost: roundCurrency(price * input.householdSize * (days / 7))
    }));

  return {
    overview: `${days}-day ${input.fitnessGoal.toLowerCase()} plan for ${input.householdSize} with budget-aware grocery recommendations.`,
    days: dayPlans,
    shoppingList,
    budget: {
      requested: roundCurrency(input.budget),
      estimated: roundCurrency(shoppingList.reduce((sum, item) => sum + item.estimatedCost, 0)),
      storeStrategy: storeStrategy(input.groceryStores)
    },
    recommendations: [
      'Batch cook the core protein and grain twice per week to reduce prep time.',
      'Swap premium proteins for eggs, beans, or turkey if the basket exceeds budget.',
      'Prioritize store brands for pantry items and frozen produce for predictable pricing.'
    ]
  };
}

function resolveGoal(goal) {
  const value = goal.toLowerCase();
  if (value.includes('muscle') || value.includes('strength')) return 'muscle';
  if (value.includes('weight') || value.includes('fat') || value.includes('loss')) return 'weight';
  if (value.includes('endurance') || value.includes('run') || value.includes('cardio')) return 'endurance';
  return 'general';
}

function safeMeal(meal, allergies) {
  if (allergies.includes('fish') || allergies.includes('seafood')) {
    return meal.replace(/Salmon|Shrimp|Tuna/gi, 'Chicken');
  }

  if (allergies.includes('dairy')) {
    return meal.replace(/Greek yogurt|Yogurt|Cottage cheese/gi, 'Coconut yogurt');
  }

  if (allergies.includes('peanut')) {
    return meal.replace(/peanut/gi, 'almond');
  }

  return meal;
}

function estimateCalories(goalKey, householdSize) {
  const base = { muscle: 2450, weight: 1850, endurance: 2600, general: 2150 }[goalKey];
  return `${base * householdSize} total household calories`;
}

function prepNote(style, index) {
  if (style === 'quick') return index % 2 ? '15-minute assembly meal' : 'Cook once, reheat once';
  if (style === 'meal-prep') return 'Designed for batch prep and labeled leftovers';
  return index % 2 ? 'Fresh dinner with reusable lunch components' : 'Balanced prep with pantry staples';
}

function quantityFor(item, days, householdSize) {
  const multiplier = Math.ceil((days / 7) * householdSize);
  if (['Chicken breast', 'Ground turkey', 'Salmon fillets'].includes(item)) return `${multiplier * 2} lb`;
  if (['Eggs'].includes(item)) return `${multiplier} dozen`;
  return `${multiplier} package`;
}

function storeStrategy(stores) {
  if (!stores.length) return 'Use the lowest-cost nearby supermarket and compare weekly circulars.';
  return `Optimize basket around ${stores.join(', ')} with pantry staples from the lowest-cost option.`;
}

function roundCurrency(value) {
  return Math.round(value * 100) / 100;
}
