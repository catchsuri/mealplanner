/* Sample recipes offered on a first visit. meals: 0 breakfast, 1 lunch, 2 dinner. */
const SAMPLES = [
  ['Berry overnight oats', '🥣', 5, [0], 2,
    '100 g rolled oats|250 ml milk|150 g yogurt|1 tbsp honey|100 g berries',
    'Stir the oats, milk, yogurt and honey in a jar.\nChill for 6 hours or overnight.\nTop with the berries.'],
  ['Avocado egg toast', '🥑', 12, [0, 1], 2,
    '2 piece bread|1 piece avocado|2 piece eggs|1 piece lemon|0 g chilli flakes',
    'Boil the eggs for 7 minutes, then cool in cold water.\nToast the bread.\nMash the avocado with lemon juice, spread, and top with the egg and chilli.'],
  ['Chicken Caesar wraps', '🌯', 20, [1, 2], 2,
    '2 piece tortilla|250 g chicken breast|1 piece lettuce|30 g parmesan|3 tbsp caesar sauce',
    'Slice the chicken and fry for 8 minutes until cooked through.\nShred the lettuce and toss with the sauce and parmesan.\nFill the tortillas, roll and halve.'],
  ['Tomato basil pasta', '🍝', 25, [1, 2], 4,
    '400 g spaghetti|6 piece tomatoes|3 piece garlic|2 tbsp olive oil|1 piece basil|40 g parmesan',
    'Boil the spaghetti for 10 minutes.\nFry the garlic in the oil for 1 minute, add chopped tomatoes and simmer for 12 minutes.\nToss with the pasta, basil and parmesan.'],
  ['Salmon rice bowls', '🍣', 30, [1, 2], 2,
    '2 piece salmon fillet|200 g rice|1 piece cucumber|1 piece avocado|2 tbsp soy sauce|1 tsp honey',
    'Cook the rice for 15 minutes.\nBrush the salmon with soy sauce and honey, then roast for 12 minutes at 200°C.\nSlice the cucumber and avocado and build the bowls.'],
  ['Vegetable fried rice', '🍳', 20, [2], 4,
    '300 g rice|3 piece eggs|200 g frozen peas|2 piece carrot|4 piece spring onion|3 tbsp soy sauce|1 tbsp sesame oil',
    'Scramble the eggs and set aside.\nStir-fry the carrot for 4 minutes, then add the peas and rice for 5 minutes.\nReturn the eggs, add the sauce and oil, and finish with spring onion.'],
  ['Lentil coconut curry', '🍛', 35, [2], 4,
    '250 g red lentils|400 ml coconut milk|500 ml vegetable stock|1 piece onion|3 piece garlic|2 tbsp curry paste|150 g spinach',
    'Soften the onion and garlic for 5 minutes.\nAdd the paste, lentils, stock and coconut milk, then simmer for 20 minutes.\nStir in the spinach until wilted.'],
  ['Greek salad', '🥗', 15, [1], 2,
    '3 piece tomatoes|1 piece cucumber|0.5 piece red onion|150 g feta|2 tbsp olive oil|1 tsp oregano',
    'Chop the vegetables.\nTop with the feta, oil and oregano.'],
].map(([name, emoji, minutes, meals, servings, ingredients, steps], i) => ({
  id: `sample-${i + 1}`,
  name, emoji, minutes, meals, servings, steps,
  ingredients: ingredients.split('|').map(line => {
    const [, qty, unit, item] = line.match(/^([\d.]+) (\S+) (.+)$/);
    return { name: item, qty: Number(qty), unit, aisle: '' };
  }),
}));
