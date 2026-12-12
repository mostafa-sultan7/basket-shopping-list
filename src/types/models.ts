export interface ShoppingList {
  id: string;
  name: string;
  icon: string;
  color: string;
  createdAt: string;
  /** When shopping was finished; null while the list is active. */
  completedAt: string | null;
}

export interface ListWithStats extends ShoppingList {
  itemCount: number;
  purchasedCount: number;
  estimatedTotal: number;
  purchasedCost: number;
}

export interface ShoppingItem {
  id: string;
  listId: string;
  name: string;
  quantity: number;
  unit: string;
  /** Estimated price per unit, minor units. */
  estimatedPrice: number | null;
  /** Actual amount paid for the line, minor units. */
  actualPrice: number | null;
  category: string;
  notes: string;
  isPurchased: boolean;
  createdAt: string;
}
