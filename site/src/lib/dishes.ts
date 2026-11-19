// The dishes the photo library covers (ADR-029): how a menu name is recognized, the alt text, and
// the prompt the photo was generated from. One source of truth for scripts/generate-photos.ts and
// the site's matching (photos.ts). Order matters: the first match wins, so specific dishes come
// before general ones ("pizza pepperoni et bacon" before "pizza pepperoni").

export interface Dish {
  id: string;
  /** Tested against the normalized name (lowercase, no accents). */
  match: RegExp;
  /**
   * Words that suggest the dish but lose to the section ("Italienne" under "Poutines" is a
   * poutine, not a sub). Also used for section banners.
   */
  weak?: RegExp;
  /** Pizza dishes only match in a pizza context; other dishes only outside one. */
  pizza: boolean;
  alt: { fr: string; en: string };
  /** What the photo shows; the style and setting are added by `photoPrompt`. */
  subject: string;
}

const pizza = (id: string, match: RegExp, fr: string, en: string, subject: string): Dish => ({
  id: `pizza-${id}`,
  match,
  pizza: true,
  alt: { fr: `Pizza ${fr}`, en: `${en} pizza` },
  subject: `${subject}, melted mozzarella and a golden crust, the whole pizza seen from a 45-degree angle`,
});
const dish = (
  id: string,
  match: RegExp,
  fr: string,
  en: string,
  subject: string,
  weak?: RegExp,
): Dish => ({ id, match, pizza: false, alt: { fr, en }, subject, ...(weak && { weak }) });

export const DISHES: Dish[] = [
  // Pizzas, specific first.
  pizza(
    'ghetti',
    /pizza[- ]?ghetti|spaghetti pizza|pizza[- ]?pates|pizza[- ]?lasagne|pizza[- ]?spag/,
    'ghetti',
    'Pizza-ghetti',
    'a Québec-style pizza-ghetti: a pepperoni pizza with a side plate of spaghetti in meat sauce',
  ),
  pizza(
    'poutine',
    /pizza[- ]?poutine/,
    'poutine',
    'Poutine',
    'a poutine pizza topped with fries, cheese curds and brown gravy',
  ),
  pizza(
    'pepperoni-bacon',
    /pepperoni.*bacon|bacon.*pepperoni|new york/,
    'pepperoni et bacon',
    'Pepperoni and bacon',
    'a pepperoni and crispy bacon pizza',
  ),
  pizza(
    'all-dressed',
    /toute garnie|all dressed|deluxe|du chef|special|quebecoise|maison|combin|ibo|super/,
    'toute garnie',
    'All-dressed',
    'a Québec all-dressed (toute garnie) pizza with pepperoni, mushrooms and green peppers',
  ),
  pizza('hawaiian', /hawai/, 'hawaïenne', 'Hawaiian', 'a Hawaiian pizza with ham and pineapple'),
  pizza(
    'veggie',
    /vege|vegetari|jardin|sante|garden|epinard|legume/,
    'végétarienne',
    'Vegetarian',
    'a vegetarian pizza with mushrooms, green peppers, red onions, tomatoes and black olives',
  ),
  pizza(
    'mexican',
    /mexic|fiesta|jalap|piquant|spicy/,
    'mexicaine',
    'Mexican',
    'a Mexican-style pizza with seasoned ground beef, jalapeños, peppers and onions',
  ),
  pizza(
    'greek',
    /grec|greek|gyro|mediterran|feta|souvlaki/,
    'grecque',
    'Greek',
    'a Greek pizza with feta, black olives, red onions, tomatoes and oregano',
  ),
  pizza(
    'smoked-meat',
    /viande fumee|smoked meat/,
    'à la viande fumée',
    'Smoked meat',
    'a Montréal smoked meat pizza with a mustard drizzle',
  ),
  pizza(
    'chicken',
    /poulet|chicken|pesto/,
    'au poulet',
    'Chicken',
    'a grilled chicken pizza with peppers and red onions',
  ),
  pizza(
    'seafood',
    /crevette|fruits de mer|shrimp|seafood|marin/,
    'aux fruits de mer',
    'Seafood',
    'a seafood pizza with shrimp and garlic',
  ),
  pizza(
    'meat',
    /viande|meat|carne|americain|steak|capicol|italien|sicilien|michigan|bœuf|boeuf|beef|saucisse|sausage/,
    'à la viande',
    'Meat',
    'a meat lovers pizza with pepperoni, Italian sausage, ham and bacon',
  ),
  pizza(
    'mushroom',
    /fung|champignon|mushroom/,
    'aux champignons',
    'Mushroom',
    'a mushroom pizza with sliced button mushrooms',
  ),
  pizza(
    'pepperoni',
    /pepperoni/,
    'pepperoni',
    'Pepperoni',
    'a pepperoni pizza with crisp cupped pepperoni',
  ),
  pizza('bacon', /bacon/, 'au bacon', 'Bacon', 'a bacon pizza with crispy bacon pieces'),
  pizza(
    'cheese',
    /nature|fromage|cheese|margarit|margherit|ail|garlic/,
    'au fromage',
    'Cheese',
    'a cheese pizza with bubbling mozzarella',
  ),
  // Any other pizza: the all-dressed photo (added by photos.ts as the pizza fallback).

  // Everything else. Combos ("Hamburger avec frites") take the dish named first.
  dish(
    'garlic-bread',
    /pain (a l'ail|magique)|garlic bread|pain a l ail/,
    'Pain à l’ail gratiné',
    'Garlic bread with melted cheese',
    'cheesy garlic bread (pain à l’ail gratiné) cut into strips on a board',
  ),
  dish(
    'calzone',
    /calzone/,
    'Calzone',
    'Calzone',
    'a golden baked calzone cut open to show melted cheese, pepperoni and tomato sauce',
  ),
  dish(
    'poutine',
    /poutine|galvaude|frites sauce|fries with gravy/,
    'Poutine',
    'Poutine',
    'a Québec poutine: crispy fries, squeaky cheese curds and rich brown gravy in a bowl',
  ),
  dish(
    'sub-steak',
    /(sous-?marin|\bsub).*(steak|philly|boeuf)|(steak|philly).*(sous-?marin|\bsub)/,
    'Sous-marin au steak',
    'Steak sub',
    'a toasted steak sub (sous-marin) with sliced steak, melted cheese, fried onions and peppers on a long bun',
  ),
  dish(
    'sub-chicken',
    /(sous-?marin|\bsub).*(poulet|chicken)|(poulet|chicken).*(sous-?marin|\bsub)/,
    'Sous-marin au poulet',
    'Chicken sub',
    'a toasted chicken sub (sous-marin) with lettuce, tomato and mayonnaise on a long bun',
  ),
  dish(
    'sub',
    /sous-?marin|\bsubs?\b/,
    'Sous-marin garni',
    'Dressed sub',
    'a toasted Italian sub (sous-marin) with capicollo, ham, salami, melted cheese, lettuce and tomato on a long bun',
    /italien|capicol|jambon|tout garni|all dressed|vegetarien|vegetarian/,
  ),
  dish(
    'salad-caesar',
    /cesar|caesar/,
    'Salade César',
    'Caesar salad',
    'a Caesar salad with romaine, croutons, shaved parmesan and creamy dressing in a bowl',
  ),
  dish(
    'salad-greek',
    /salade grecque|greek salad/,
    'Salade grecque',
    'Greek salad',
    'a Greek salad with tomatoes, cucumber, red onion, black olives and a block of feta in a bowl',
    /grecque|greek/,
  ),
  dish(
    'coleslaw',
    /salade de chou|coleslaw/,
    'Salade de chou',
    'Coleslaw',
    'a small bowl of creamy coleslaw',
  ),
  dish(
    'salad',
    /salade|salad/,
    'Salade du chef',
    'Chef salad',
    'a fresh chef salad with lettuce, tomatoes, cucumber, ham, cheese and egg in a bowl',
  ),
  dish(
    'soup',
    /soupe|soup|potage/,
    'Soupe du jour',
    'Soup of the day',
    'a bowl of homemade vegetable soup with a crusty bread roll',
  ),
  dish(
    'onion-rings',
    /rondelles|onion rings/,
    'Rondelles d’oignon',
    'Onion rings',
    'a basket of golden crispy beer-battered onion rings',
  ),
  dish(
    'fries',
    /frite|fries/,
    'Frites',
    'Fries',
    'a basket of golden crispy French fries',
    /a-cotes|accompagnement|extras|side/,
  ),
  dish(
    'pogo',
    /pogo|corn ?dog/,
    'Pogo',
    'Corn dog',
    'two golden corn dogs (pogo) with a line of yellow mustard',
  ),
  dish(
    'chicken-burger',
    /burger au poulet|chicken burger|burger poulet/,
    'Burger au poulet',
    'Chicken burger',
    'a crispy chicken burger with lettuce and mayonnaise on a toasted bun',
  ),
  dish(
    'burger',
    /burger|hambourgeois/,
    'Hamburger',
    'Hamburger',
    'a juicy cheeseburger with lettuce, tomato, onion and pickles on a toasted sesame bun',
    /casse-? ?croute/,
  ),
  dish(
    'hot-dog',
    /hot-?dog|steame|chien chaud/,
    'Hot-dog',
    'Hot dog',
    'two steamed Québec-style hot dogs (steamés) with mustard, onions and coleslaw',
  ),
  dish(
    'club',
    /club/,
    'Club sandwich',
    'Club sandwich',
    'a triple-decker club sandwich with chicken, bacon, lettuce and tomato, cut in quarters with toothpicks, with fries',
  ),
  dish(
    'smoked-meat',
    /viande fumee|smoked meat/,
    'Sandwich à la viande fumée',
    'Smoked meat sandwich',
    'a Montréal smoked meat sandwich piled high on rye bread with yellow mustard and a pickle',
  ),
  dish(
    'hot-chicken',
    /hot chicken|sandwich chaud|hot hamburger/,
    'Hot chicken',
    'Hot chicken',
    'a Québec hot chicken sandwich: sliced chicken on white bread smothered in gravy with green peas, with fries',
  ),
  dish(
    'sandwich',
    /sandwich|fromage grille|grilled cheese/,
    'Sandwich',
    'Sandwich',
    'a toasted grilled sandwich cut in half on a plate with a pickle',
  ),
  dish(
    'wings',
    /ailes|wings|buffalo/,
    'Ailes de poulet',
    'Chicken wings',
    'a plate of glazed buffalo chicken wings with celery sticks and blue cheese dip',
  ),
  dish(
    'chicken-fingers',
    /croquette|doigts|nugget|finger|popcorn|tenders|lanieres/,
    'Doigts de poulet',
    'Chicken fingers',
    'a plate of crispy breaded chicken fingers with plum sauce',
  ),
  dish(
    'fried-chicken',
    /poulet frit|chester|fried chicken|mcx|morceaux de poulet/,
    'Poulet frit',
    'Fried chicken',
    'golden crispy fried chicken pieces in a basket with fries and coleslaw',
  ),
  dish(
    'ribs',
    /cotes levees|ribs/,
    'Côtes levées',
    'Ribs',
    'a rack of glazed BBQ pork ribs with fries and coleslaw',
  ),
  dish(
    'bbq-chicken',
    /poulet bbq|poulet b\.b\.q|bbq chicken|cuisse|poitrine|quart|rotisserie|poulet roti/,
    'Poulet BBQ',
    'BBQ chicken',
    'a Québec rotisserie BBQ chicken quarter with fries, coleslaw, a bun and BBQ dipping sauce',
    /poulet|chicken/,
  ),
  dish(
    'cheese-sticks',
    /batonnets|cheese sticks|mozzarella sticks/,
    'Bâtonnets de fromage',
    'Cheese sticks',
    'golden breaded mozzarella sticks with marinara dipping sauce',
  ),
  dish(
    'parmigiana',
    /parmigiana|escalope|milanaise|veau/,
    'Escalope parmigiana',
    'Veal parmigiana',
    'a breaded veal escalope parmigiana with tomato sauce and melted mozzarella, with spaghetti',
  ),
  dish(
    'lasagna',
    /lasagne|lasagna/,
    'Lasagne gratinée',
    'Baked lasagna',
    'a portion of baked meat lasagna with bubbling golden cheese in a ceramic dish',
  ),
  dish(
    'spaghetti',
    /spag|meat sauce|bolognaise|bolognese/,
    'Spaghetti sauce à la viande',
    'Spaghetti with meat sauce',
    'a plate of spaghetti with rich meat sauce and grated parmesan',
    /mets italiens|italian/,
  ),
  dish(
    'pasta',
    /pate|pasta|fettuc|alfredo|linguin|penne|tortellin|raviol|rigaton|carbonara|fazzolet/,
    'Pâtes',
    'Pasta',
    'a plate of creamy fettuccine alfredo with parmesan and parsley',
  ),
  dish(
    'souvlaki',
    /brochette|souvlaki|kebab|kabob|shish/,
    'Assiette brochette de poulet',
    'Chicken brochette plate',
    'a Greek chicken souvlaki plate with rice, Greek salad, tzatziki and pita',
    /assiette|plate|coin grec|grec/,
  ),
  dish(
    'pita',
    /gyro|pita|wrap|shawarma/,
    'Pita gyros',
    'Gyros pita',
    'a gyros pita wrap with sliced meat, tomatoes, onions and tzatziki',
  ),
  dish(
    'steak',
    /steak|filet mignon|contre-filet|entrecote|t-bone|bavette/,
    'Steak',
    'Steak',
    'a grilled steak with fries and a side salad on a plate',
    /grillade|grill/,
  ),
  dish(
    'fish',
    /poisson|fish|crevette|shrimp|fruits de mer|seafood|calmar|calamari|moule/,
    'Fish and chips',
    'Fish and chips',
    'crispy beer-battered fish and chips with tartar sauce and a lemon wedge',
  ),
  dish(
    'fried-rice',
    /riz|rice/,
    'Riz frit',
    'Fried rice',
    'a bowl of chicken fried rice with peas, carrots and egg',
  ),
  dish(
    'dessert',
    /tarte|gateau|cake|brownie|dessert|sucre|biscuit|cookie|sundae|beigne|donut|pouding|creme glacee|ice cream/,
    'Dessert',
    'Dessert',
    'a slice of Québec sugar pie (tarte au sucre) and a chocolate brownie on small plates',
  ),
  dish(
    'drinks',
    /^(boissons?|breuvages?|liqueurs?|bouteille|eau|jus|the glace|pepsi|coke|coca|7 ?up|sprite|biere)|boissons? gazeuses?|soft drinks?|^drinks?|^beverages?/,
    'Boissons',
    'Drinks',
    'assorted cold soft drinks in cans and glass bottles with condensation, and a glass with ice',
  ),
  dish(
    'family',
    /familial|famille|family|festin/,
    'Spécial familial',
    'Family special',
    'a family pizzeria meal spread: two large pizzas, a basket of fries, a poutine, a Caesar salad and soft drinks',
    /mega|party|combo|combin|trio|duo|special|speciaux|promo|2 pour 1|deux pour un|repas|regal|fou|folie|meli|boite/,
  ),
];

/** Wide home-page heroes; the left side stays calm because the name sits over it. */
export const HEROES = [
  'a pizzeria table spread with an all-dressed pizza, a pepperoni pizza and a poutine, wide shot with the food on the right third and dark empty space on the left',
  'a pizza chef pulling a bubbling pizza from a wood-fired oven with glowing embers, wide shot, food on the right, darker space on the left, no face visible',
  'overhead wide shot of a dark wooden table with three different pizzas, fries and soft drinks arranged on the right half, empty dark wood on the left half',
  'a slice of pepperoni pizza being lifted with a long cheese pull, wide shot, subject on the right, softly blurred warm pizzeria interior on the left',
  'a Québec casse-croûte counter with a pizza, a steak sub, a poutine and a burger under warm light, wide shot, food on the right, darker space on the left',
  'close-up of a freshly baked all-dressed pizza on a pizza peel with flour dust and fresh basil, wide shot, pizza on the right two thirds, dark background on the left',
];

/** The two settings; a restaurant uses one throughout so its pages look of a piece. */
export const SETTINGS = [
  'on a dark rustic wooden table in a cozy Montréal neighbourhood pizzeria, warm natural window light',
  'on a light grey marble counter in a bright, airy casual restaurant, soft daylight',
] as const;

const STYLE =
  'Professional food photography, shallow depth of field, appetizing, photorealistic, editorial, no text, no logos, no people, no hands';

export const photoPrompt = (subject: string, setting: string): string =>
  `${STYLE}. ${subject}, ${setting}.`;

export const heroPrompt = (scene: string): string =>
  `${STYLE}, cinematic, warm moody light. ${scene}.`;

/** Lowercase, no accents, typographic apostrophes straightened. */
export const normalizeName = (s: string): string =>
  s.normalize('NFD').replace(/\p{M}/gu, '').replace(/[’`]/g, "'").toLowerCase();
