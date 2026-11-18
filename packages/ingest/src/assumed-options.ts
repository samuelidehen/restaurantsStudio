import type { OptionGroup } from '@rdsf/schema';

// Size and topping options are loaded in a modal and aren't in the public HTML (plan §5), so pizza
// items get editable defaults marked `assumed` (US-2 AC4). The listed price is taken as the smallest size.

const PIZZA = /\bpizzas?\b/i;
const NOT_A_SINGLE_PIZZA =
  /combo|2\s*(?:for|pour)\s*1|trio|famil|special|spécial|boss|party|fête|drink|boisson|breuvage|beverage|dessert|sushi/i;

/** A section of single pizzas that can be sized, judged by its FR and EN names. */
export const isPizzaSection = (fr: string, en: string): boolean =>
  (PIZZA.test(fr) || PIZZA.test(en)) && !NOT_A_SINGLE_PIZZA.test(`${fr} ${en}`);

export const assumedPizzaOptions = (): OptionGroup[] => [
  {
    id: 'size',
    name: { fr: 'Format', en: 'Size' },
    min: 1,
    max: 1,
    source: 'assumed',
    choices: [
      { id: 'small', name: { fr: 'Petite', en: 'Small' }, priceDeltaCents: 0 },
      { id: 'medium', name: { fr: 'Moyenne', en: 'Medium' }, priceDeltaCents: 300 },
      { id: 'large', name: { fr: 'Grande', en: 'Large' }, priceDeltaCents: 600 },
      { id: 'xlarge', name: { fr: 'Très grande', en: 'Extra large' }, priceDeltaCents: 900 },
    ],
  },
  {
    id: 'extra-toppings',
    name: { fr: 'Garnitures supplémentaires', en: 'Extra toppings' },
    min: 0,
    max: 5,
    source: 'assumed',
    choices: [
      { id: 'cheese', name: { fr: 'Fromage', en: 'Cheese' }, priceDeltaCents: 200 },
      { id: 'pepperoni', name: { fr: 'Pepperoni', en: 'Pepperoni' }, priceDeltaCents: 150 },
      { id: 'mushrooms', name: { fr: 'Champignons', en: 'Mushrooms' }, priceDeltaCents: 150 },
      {
        id: 'green-peppers',
        name: { fr: 'Poivrons verts', en: 'Green peppers' },
        priceDeltaCents: 150,
      },
      { id: 'onions', name: { fr: 'Oignons', en: 'Onions' }, priceDeltaCents: 150 },
      { id: 'olives', name: { fr: 'Olives', en: 'Olives' }, priceDeltaCents: 150 },
      { id: 'bacon', name: { fr: 'Bacon', en: 'Bacon' }, priceDeltaCents: 200 },
    ],
  },
];
