import type { SQLiteDatabase } from 'expo-sqlite';

import { createId, nowISO } from '@/lib/id';
import type { ListWithStats, ShoppingItem, ShoppingList } from '@/types/models';

interface ListRow {
  id: string;
  name: string;
  icon: string;
  color: string;
  created_at: string;
  completed_at: string | null;
  item_count?: number;
  purchased_count?: number;
  estimated_total?: number | null;
  purchased_cost?: number | null;
}

interface ItemRow {
  id: string;
  list_id: string;
  name: string;
  quantity: number;
  unit: string;
  estimated_price: number | null;
  actual_price: number | null;
  category: string;
  notes: string;
  is_purchased: number;
  created_at: string;
}

const toList = (r: ListRow): ListWithStats => ({
  id: r.id,
  name: r.name,
  icon: r.icon,
  color: r.color,
  createdAt: r.created_at,
  completedAt: r.completed_at,
  itemCount: r.item_count ?? 0,
  purchasedCount: r.purchased_count ?? 0,
  estimatedTotal: r.estimated_total ?? 0,
  purchasedCost: r.purchased_cost ?? 0,
});

const toItem = (r: ItemRow): ShoppingItem => ({
  id: r.id,
  listId: r.list_id,
  name: r.name,
  quantity: r.quantity,
  unit: r.unit,
  estimatedPrice: r.estimated_price,
  actualPrice: r.actual_price,
  category: r.category,
  notes: r.notes,
  isPurchased: r.is_purchased === 1,
  createdAt: r.created_at,
});

const LIST_SELECT = `SELECT l.*,
  (SELECT COUNT(*) FROM shopping_items WHERE list_id = l.id) AS item_count,
  (SELECT COUNT(*) FROM shopping_items WHERE list_id = l.id AND is_purchased = 1) AS purchased_count,
  (SELECT SUM(ROUND(COALESCE(estimated_price, 0) * quantity)) FROM shopping_items WHERE list_id = l.id) AS estimated_total,
  (SELECT SUM(COALESCE(actual_price, ROUND(COALESCE(estimated_price, 0) * quantity))) FROM shopping_items WHERE list_id = l.id AND is_purchased = 1) AS purchased_cost
  FROM shopping_lists l`;

export async function listLists(db: SQLiteDatabase, status: 'active' | 'completed'): Promise<ListWithStats[]> {
  const rows = await db.getAllAsync<ListRow>(
    `${LIST_SELECT} WHERE l.completed_at IS ${status === 'active' ? 'NULL' : 'NOT NULL'} ORDER BY ${status === 'active' ? 'l.created_at DESC' : 'l.completed_at DESC'}`,
  );
  return rows.map(toList);
}

export async function getList(db: SQLiteDatabase, id: string): Promise<ListWithStats | null> {
  const r = await db.getFirstAsync<ListRow>(`${LIST_SELECT} WHERE l.id = ?`, id);
  return r ? toList(r) : null;
}

export async function saveList(db: SQLiteDatabase, input: Pick<ShoppingList, 'name' | 'icon' | 'color'> & { id?: string }): Promise<string> {
  if (input.id) {
    await db.runAsync('UPDATE shopping_lists SET name = ?, icon = ?, color = ? WHERE id = ?', input.name.trim(), input.icon, input.color, input.id);
    return input.id;
  }
  const id = createId();
  await db.runAsync('INSERT INTO shopping_lists (id, name, icon, color, created_at) VALUES (?, ?, ?, ?, ?)', id, input.name.trim(), input.icon, input.color, nowISO());
  return id;
}

export async function setCompleted(db: SQLiteDatabase, id: string, completed: boolean): Promise<void> {
  await db.runAsync('UPDATE shopping_lists SET completed_at = ? WHERE id = ?', completed ? nowISO() : null, id);
}

/** Copies a list and its items; purchased flags and actual prices are reset. */
export async function duplicateList(db: SQLiteDatabase, id: string, name: string): Promise<string> {
  const src = await getList(db, id);
  if (!src) throw new Error('List not found');
  const newId = createId();
  await db.withTransactionAsync(async () => {
    await db.runAsync('INSERT INTO shopping_lists (id, name, icon, color, created_at) VALUES (?, ?, ?, ?, ?)', newId, name.trim(), src.icon, src.color, nowISO());
    for (const i of await listItems(db, id)) {
      await db.runAsync(
        'INSERT INTO shopping_items (id, list_id, name, quantity, unit, estimated_price, actual_price, category, notes, is_purchased, created_at) VALUES (?, ?, ?, ?, ?, ?, NULL, ?, ?, 0, ?)',
        createId(), newId, i.name, i.quantity, i.unit, i.estimatedPrice, i.category, i.notes, nowISO(),
      );
    }
  });
  return newId;
}

export async function deleteList(db: SQLiteDatabase, id: string): Promise<void> {
  await db.withTransactionAsync(async () => {
    await db.runAsync('DELETE FROM shopping_items WHERE list_id = ?', id);
    await db.runAsync('DELETE FROM shopping_lists WHERE id = ?', id);
  });
}

export async function listItems(db: SQLiteDatabase, listId: string): Promise<ShoppingItem[]> {
  return (await db.getAllAsync<ItemRow>('SELECT * FROM shopping_items WHERE list_id = ? ORDER BY is_purchased, created_at', listId)).map(toItem);
}

export async function getItem(db: SQLiteDatabase, id: string): Promise<ShoppingItem | null> {
  const r = await db.getFirstAsync<ItemRow>('SELECT * FROM shopping_items WHERE id = ?', id);
  return r ? toItem(r) : null;
}

export type ItemInput = Omit<ShoppingItem, 'id' | 'createdAt'> & { id?: string };

export async function saveItem(db: SQLiteDatabase, i: ItemInput): Promise<string> {
  const vals = [i.name.trim(), i.quantity, i.unit, i.estimatedPrice, i.actualPrice, i.category, i.notes.trim(), i.isPurchased ? 1 : 0] as const;
  if (i.id) {
    await db.runAsync('UPDATE shopping_items SET name = ?, quantity = ?, unit = ?, estimated_price = ?, actual_price = ?, category = ?, notes = ?, is_purchased = ? WHERE id = ?', ...vals, i.id);
    return i.id;
  }
  const id = createId();
  await db.runAsync(
    'INSERT INTO shopping_items (name, quantity, unit, estimated_price, actual_price, category, notes, is_purchased, id, list_id, created_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)',
    ...vals, id, i.listId, nowISO(),
  );
  return id;
}

export async function setPurchased(db: SQLiteDatabase, id: string, purchased: boolean): Promise<void> {
  await db.runAsync('UPDATE shopping_items SET is_purchased = ? WHERE id = ?', purchased ? 1 : 0, id);
}

export async function setActualPrice(db: SQLiteDatabase, id: string, price: number | null): Promise<void> {
  await db.runAsync('UPDATE shopping_items SET actual_price = ? WHERE id = ?', price, id);
}

export async function deleteItem(db: SQLiteDatabase, id: string): Promise<void> {
  await db.runAsync('DELETE FROM shopping_items WHERE id = ?', id);
}

export async function clearPurchased(db: SQLiteDatabase, listId: string): Promise<void> {
  await db.runAsync('DELETE FROM shopping_items WHERE list_id = ? AND is_purchased = 1', listId);
}

/** All past item names (for suggestions) and the last category used for each name. */
export async function itemHistory(db: SQLiteDatabase): Promise<{ names: { name: string }[]; categories: Map<string, string>; prices: Map<string, number> }> {
  const rows = await db.getAllAsync<{ name: string; category: string; estimated_price: number | null }>('SELECT name, category, estimated_price FROM shopping_items ORDER BY created_at');
  const categories = new Map<string, string>();
  const prices = new Map<string, number>();
  for (const r of rows) {
    const k = r.name.trim().toLowerCase();
    categories.set(k, r.category);
    if (r.estimated_price !== null) prices.set(k, r.estimated_price);
  }
  return { names: rows, categories, prices };
}

/** Search across all lists by item name. */
export async function searchItems(db: SQLiteDatabase, q: string): Promise<(ShoppingItem & { listName: string })[]> {
  const like = `%${q.trim().replace(/[%_\\]/g, (m) => `\\${m}`)}%`;
  const rows = await db.getAllAsync<ItemRow & { list_name: string }>(
    "SELECT i.*, l.name AS list_name FROM shopping_items i JOIN shopping_lists l ON l.id = i.list_id WHERE i.name LIKE ? ESCAPE '\\' ORDER BY l.completed_at IS NOT NULL, i.created_at DESC LIMIT 50",
    like,
  );
  return rows.map((r) => ({ ...toItem(r), listName: r.list_name }));
}
