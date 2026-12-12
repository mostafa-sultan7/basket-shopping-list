import catalog from '@/data/catalog.json';

export interface ParsedItem {
  name: string;
  quantity: number;
  unit: string;
}

const UNIT_ALIASES: Record<string, string> = {
  pc: 'pcs', pcs: 'pcs', piece: 'pcs', pieces: 'pcs', x: 'pcs',
  kg: 'kg', kgs: 'kg', kilo: 'kg', kilos: 'kg',
  g: 'g', gr: 'g', gram: 'g', grams: 'g',
  l: 'L', lt: 'L', liter: 'L', liters: 'L', litre: 'L', litres: 'L',
  ml: 'ml',
  pack: 'pack', packs: 'pack', pk: 'pack',
  dozen: 'dozen', doz: 'dozen',
  bottle: 'bottle', bottles: 'bottle',
  can: 'can', cans: 'can',
  box: 'box', boxes: 'box',
};

const NUM = '(\\d+(?:[.,]\\d+)?)';

/**
 * Parses quick-add text such as "2 kg apples", "apples 2kg", "milk x3",
 * "3 eggs" or just "bread". Quantity defaults to 1.
 */
export function parseQuickAdd(input: string): ParsedItem | null {
  const text = input.trim().replace(/\s+/g, ' ');
  if (!text) return null;
  const unitAlt = Object.keys(UNIT_ALIASES).sort((a, b) => b.length - a.length).join('|');
  const toNum = (s: string) => Number(s.replace(',', '.'));

  // "2 kg apples" / "2kg apples" / "2 apples"
  let m = new RegExp(`^${NUM}\\s*(${unitAlt})?\\b\\s+(.+)$`, 'i').exec(text);
  if (m) return finalize(m[3]!, toNum(m[1]!), m[2]);
  // "apples 2 kg" / "apples 2kg" / "milk x3" / "milk 3"
  m = new RegExp(`^(.+?)\\s+(?:x\\s*)?${NUM}\\s*(${unitAlt})?$`, 'i').exec(text);
  if (m) return finalize(m[1]!, toNum(m[2]!), m[3]);
  return finalize(text, 1, undefined);
}

function finalize(name: string, quantity: number, unit: string | undefined): ParsedItem | null {
  const n = name.trim();
  if (!n || !Number.isFinite(quantity) || quantity <= 0) return null;
  const u = unit ? (UNIT_ALIASES[unit.toLowerCase()] ?? unit) : 'pcs';
  return { name: n.charAt(0).toUpperCase() + n.slice(1), quantity: Math.round(quantity * 1000) / 1000, unit: u === 'pcs' && unit?.toLowerCase() === 'x' ? 'pcs' : u };
}

/** Guesses a category from the item name using the local keyword list. */
export function guessCategory(name: string, history: ReadonlyMap<string, string> = new Map()): string {
  const key = name.trim().toLowerCase();
  const known = history.get(key);
  if (known) return known;
  const keywords = catalog.keywords as Record<string, string[]>;
  // The last word is usually the noun ("tomato sauce" is a sauce, "orange juice" a drink), so try it first.
  const last = key.split(/\s+/).pop() ?? key;
  for (const target of [last, key]) {
    for (const [cat, words] of Object.entries(keywords)) {
      if (words.some((w) => target.includes(w))) return cat;
    }
  }
  return 'other';
}

export interface ItemLike {
  name: string;
  quantity: number;
  estimatedPrice: number | null;
  actualPrice: number | null;
  isPurchased: boolean;
  category: string;
}

/** Estimated line total = unit estimate × quantity (rounded to the minor unit). */
export function lineEstimate(i: Pick<ItemLike, 'quantity' | 'estimatedPrice'>): number {
  return i.estimatedPrice === null ? 0 : Math.round(i.estimatedPrice * i.quantity);
}

export interface ListTotals {
  itemCount: number;
  purchasedCount: number;
  remainingCount: number;
  estimatedTotal: number;
  /** What was actually paid for purchased items (actual price if entered, otherwise the estimate). */
  purchasedCost: number;
  remainingEstimate: number;
  missingPrices: number;
  progress: number;
}

export function listTotals(items: readonly ItemLike[]): ListTotals {
  let estimatedTotal = 0;
  let purchasedCost = 0;
  let remainingEstimate = 0;
  let purchasedCount = 0;
  let missingPrices = 0;
  for (const i of items) {
    const est = lineEstimate(i);
    estimatedTotal += est;
    if (i.estimatedPrice === null && i.actualPrice === null) missingPrices++;
    if (i.isPurchased) {
      purchasedCount++;
      purchasedCost += i.actualPrice ?? est;
    } else {
      remainingEstimate += est;
    }
  }
  return {
    itemCount: items.length,
    purchasedCount,
    remainingCount: items.length - purchasedCount,
    estimatedTotal,
    purchasedCost,
    remainingEstimate,
    missingPrices,
    progress: items.length ? purchasedCount / items.length : 0,
  };
}

/**
 * Suggests items from previous lists, ranked by how often they were bought,
 * excluding anything already on the current list.
 */
export function suggestions(history: readonly { name: string }[], current: readonly { name: string }[], limit = 12): string[] {
  const have = new Set(current.map((c) => c.name.trim().toLowerCase()));
  const counts = new Map<string, { name: string; n: number }>();
  for (const h of history) {
    const k = h.name.trim().toLowerCase();
    if (!k || have.has(k)) continue;
    const e = counts.get(k) ?? { name: h.name.trim(), n: 0 };
    e.n++;
    counts.set(k, e);
  }
  return [...counts.values()].sort((a, b) => b.n - a.n || a.name.localeCompare(b.name)).slice(0, limit).map((e) => e.name);
}

/** Category order used when sorting by aisle. */
export function categoryOrder(id: string): number {
  const i = catalog.categories.findIndex((c) => c.id === id);
  return i === -1 ? 999 : i;
}

export function formatQuantity(q: number, unit: string): string {
  const n = Number.isInteger(q) ? String(q) : String(Math.round(q * 1000) / 1000);
  return unit === 'pcs' ? (q === 1 ? '' : `×${n}`) : `${n} ${unit}`;
}
