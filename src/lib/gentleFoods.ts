/** Easy foods for queasy or slow days. Protein and fibre are typical values; labels vary. */

export type GentleFood = { name: string; amount: string; proteinG: number; fiberG?: number; calories?: number };

/** Cold, bland, lower-fat protein for nausea days. */
export const NAUSEA_FOODS: GentleFood[] = [
  { name: 'Greek yogurt, plain', amount: '1 small tub', proteinG: 17, calories: 100 },
  { name: 'Protein shake', amount: 'ready to drink', proteinG: 30, calories: 160 },
  { name: 'Cottage cheese', amount: '½ cup', proteinG: 12, calories: 110 },
  { name: 'Chicken and rice soup, homemade', amount: '1½ cups', proteinG: 18, calories: 220 },
  { name: 'Egg whites, scrambled', amount: '½ cup', proteinG: 13, calories: 70 },
  { name: 'String cheese + crackers', amount: '1 stick', proteinG: 7, calories: 140 },
];

/** Protein that also brings fibre, for constipation. */
export const FIBER_FOODS: GentleFood[] = [
  { name: 'Lentils, cooked', amount: '1 cup', proteinG: 18, fiberG: 16, calories: 230 },
  { name: 'Edamame, shelled', amount: '1 cup', proteinG: 18, fiberG: 8, calories: 190 },
  { name: 'Chia pudding with Greek yogurt', amount: '2 tbsp chia + 1 tub', proteinG: 21, fiberG: 10, calories: 240 },
  { name: 'Cottage cheese + raspberries', amount: '½ cup + 1 cup', proteinG: 13, fiberG: 8, calories: 170 },
];

/** Daily fibre target while constipated (adult guidance is 25 g or more), and water in 8 oz cups. */
export const FIBER_TARGET_G = 25;
export const WATER_TARGET_CUPS = 8;

/** The day's protein as 5 small meals instead of 3, rounded to whole grams. */
export function smallMealSplit(floor: number): number {
  return Math.round(floor / 5);
}

export const SMALL_MEAL_TIMES = ['8 am', '11 am', '2 pm', '5 pm', '8 pm'];
