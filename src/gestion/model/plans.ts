import { FOODS, findFood } from './foods.ts';
import type { Day, Food, Meal, Plan, Portion, Targets } from './types.ts';

const NUTRIENTS = ['kcal', 'protein', 'carbs', 'fat', 'fiber', 'ironMg', 'calciumMg', 'vitDUg', 'omega3G'] as const;
export type Nutrients = Record<(typeof NUTRIENTS)[number], number>;

export const DEFAULT_TARGETS: Targets = { kcal: 2000, proteinG: 90, carbsG: 225, fatG: 70, fiberG: 30 };

export function totals(items: Portion[]): Nutrients {
  const sum = Object.fromEntries(NUTRIENTS.map((key) => [key, 0])) as Nutrients;
  for (const { foodId, grams } of items) {
    const food = findFood(foodId);
    if (food) for (const key of NUTRIENTS) sum[key] += (food[key] * grams) / 100;
  }
  return sum;
}

/** Part de l'énergie apportée par les protéines, les glucides et les lipides, en pour cent. */
export function energyShares({ protein, carbs, fat }: Nutrients): [number, number, number] {
  const total = protein * 4 + carbs * 4 + fat * 9;
  if (total === 0) return [0, 0, 0];
  const p = Math.round((protein * 400) / total);
  const c = Math.round((carbs * 400) / total);
  return [p, c, 100 - p - c];
}

export function shoppingList(slots: Meal[], days: number): { food: Food; grams: number }[] {
  const grams = new Map<string, number>();
  for (const { foodId, grams: portion } of slots.flatMap((slot) => slot.items)) grams.set(foodId, (grams.get(foodId) ?? 0) + portion * days);
  return [...grams]
    .flatMap(([id, total]) => {
      const food = findFood(id);
      return food ? [{ food, grams: total }] : [];
    })
    .sort((a, b) => a.food.category.localeCompare(b.food.category, 'fr') || a.food.name.localeCompare(b.food.name, 'fr'));
}

/** Ce qu'une allergie ou une intolérance écarte, d'après le nom et la famille de l'aliment. */
const EXCLUSIONS: [RegExp, (food: Food) => boolean][] = [
  [/coque|noix|noisette|amande|pistache|cajou/, (f) => /amande|noix|noisette|pistache|cajou/.test(plain(f.name))],
  [/lait|lactose|laitier/, (f) => f.category.startsWith('Produits laitiers') && !f.tags.includes('sans_lactose')],
  [/poisson/, (f) => /saumon|maquereau|cabillaud|sardine|thon/.test(plain(f.name))],
  [/oeuf/, (f) => /oeuf/.test(plain(f.name))],
  [/soja/, (f) => /soja|tofu/.test(plain(f.name))],
  [/gluten|ble/, (f) => f.category.startsWith('Féculents') && !f.tags.includes('sans_gluten')],
  [/sesame/, (f) => /sesame/.test(plain(f.name))],
  [/fructane|fodmap|polyol/, (f) => !f.tags.includes('fodmap_bas')],
];
export const plain = (text: string) => text.toLowerCase().normalize('NFD').replace(/\p{M}/gu, '').replaceAll('œ', 'oe');

export const isExcluded = (food: Food, avoid: string[]): boolean =>
  avoid.some((item) => {
    const word = plain(item);
    return EXCLUSIONS.some(([pattern, matches]) => pattern.test(word) && matches(food)) || (word.length > 3 && plain(food.name).includes(word));
  });

/** Les aliments d'une famille, ou de toutes, où chaque mot cherché commence un mot du nom ou d'un repère (« ig bas »). */
export function matchFoods(query: string, category: string): Food[] {
  const parts = (text: string) => plain(text).split(/[^a-z0-9]+/).filter(Boolean);
  const words = parts(query);
  return FOODS.filter((food) => {
    const own = parts(`${food.name} ${food.tags.join(' ')}`);
    return (!category || food.category === category) && words.every((word) => own.some((part) => part.startsWith(word)));
  });
}

/** De quoi remplacer un aliment : même famille, même énergie, rien de ce que le patient évite. */
export function swaps(foodId: string, grams: number, { avoid, cheap }: { avoid: string[]; cheap: boolean }): { food: Food; grams: number }[] {
  const from = findFood(foodId);
  if (!from) return [];
  return FOODS.filter((food) => food.id !== from.id && food.category === from.category && !isExcluded(food, avoid) && (!cheap || food.tags.includes('economique')))
    .map((food) => ({ food, grams: Math.round((from.kcal * grams) / food.kcal / 5) * 5 }))
    .filter((swap) => swap.grams >= 5 && swap.grams <= 400)
    .slice(0, 3);
}

export const newId = (prefix: string): string => `${prefix}-${crypto.randomUUID().slice(0, 13)}`;

export function copyPlan(source: Plan, now: Day, patientId?: string): Plan {
  return {
    ...source,
    id: newId('plan'),
    title: patientId ? source.title : `${source.title} (copie)`,
    patientId: patientId ?? source.patientId,
    template: false,
    visible: false,
    updatedAt: now,
    slots: source.slots.map((slot) => ({ ...slot, items: slot.items.map((item) => ({ ...item, id: newId('portion') })) })),
  };
}
