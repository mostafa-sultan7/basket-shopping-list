import type { SQLiteDatabase } from 'expo-sqlite';

import { saveItem, saveList, setCompleted } from '@/db/repositories';
import { guessCategory } from '@/features/shopping';
import { getCurrency } from '@/lib/money';

export async function loadSampleLists(db: SQLiteDatabase, currency: string): Promise<void> {
  const s = 10 ** getCurrency(currency).decimals;
  const make = async (name: string, icon: string, color: string, items: [string, number, string, number | null][], done = false) => {
    const id = await saveList(db, { name, icon, color });
    for (const [n, q, u, price] of items) {
      await saveItem(db, { listId: id, name: n, quantity: q, unit: u, estimatedPrice: price === null ? null : Math.round(price * s), actualPrice: null, category: guessCategory(n), notes: '', isPurchased: done });
    }
    if (done) await setCompleted(db, id, true);
  };
  await make('Last week’s groceries', 'nutrition', '#16A34A', [['Milk', 2, 'L', 1.1], ['Eggs', 1, 'dozen', 3.2], ['Bananas', 1, 'kg', 1.4], ['Bread', 1, 'pcs', 2.5], ['Coffee', 1, 'pack', 7.9]], true);
  await make('Supermarket', 'cart', '#65A30D', [
    ['Milk', 2, 'L', 1.1], ['Eggs', 1, 'dozen', 3.2], ['Apples', 1.5, 'kg', 2.3], ['Chicken breast', 1, 'kg', 8.5],
    ['Pasta', 2, 'pack', 1.6], ['Tomato sauce', 2, 'can', 1.2], ['Greek yogurt', 4, 'pcs', 0.9], ['Dish soap', 1, 'bottle', 2.8], ['Toothpaste', 1, 'pcs', null],
  ]);
  await make('Electronics', 'hardware-chip', '#334155', [['USB-C cable', 2, 'pcs', 9.99], ['AA batteries', 1, 'pack', 6.5], ['HDMI adapter', 1, 'pcs', 14.0]]);
}
