import { categoryOrder, formatQuantity, guessCategory, lineEstimate, listTotals, parseQuickAdd, suggestions } from '../shopping';

describe('parseQuickAdd', () => {
  it('parses quantity, unit and name in either order', () => {
    expect(parseQuickAdd('2 kg apples')).toEqual({ name: 'Apples', quantity: 2, unit: 'kg' });
    expect(parseQuickAdd('2kg apples')).toEqual({ name: 'Apples', quantity: 2, unit: 'kg' });
    expect(parseQuickAdd('apples 1.5 kg')).toEqual({ name: 'Apples', quantity: 1.5, unit: 'kg' });
    expect(parseQuickAdd('milk x3')).toEqual({ name: 'Milk', quantity: 3, unit: 'pcs' });
    expect(parseQuickAdd('3 eggs')).toEqual({ name: 'Eggs', quantity: 3, unit: 'pcs' });
    expect(parseQuickAdd('1,5 L orange juice')).toEqual({ name: 'Orange juice', quantity: 1.5, unit: 'L' });
    expect(parseQuickAdd('bread')).toEqual({ name: 'Bread', quantity: 1, unit: 'pcs' });
  });
  it('rejects empty or zero quantities', () => {
    expect(parseQuickAdd('   ')).toBeNull();
    expect(parseQuickAdd('0 apples')).toBeNull();
  });
});

describe('guessCategory', () => {
  it('uses keywords and remembered history', () => {
    expect(guessCategory('Greek yogurt')).toBe('dairy');
    expect(guessCategory('Chicken breast')).toBe('meat');
    expect(guessCategory('USB-C cable')).toBe('electronics');
    expect(guessCategory('Tomato sauce')).toBe('pantry');
    expect(guessCategory('Orange juice')).toBe('drinks');
    expect(guessCategory('Something odd')).toBe('other');
    expect(guessCategory('Something odd', new Map([['something odd', 'snacks']]))).toBe('snacks');
  });
});

describe('totals', () => {
  const items = [
    { name: 'Apples', quantity: 2, estimatedPrice: 150, actualPrice: 320, isPurchased: true, category: 'produce' },
    { name: 'Milk', quantity: 1, estimatedPrice: 120, actualPrice: null, isPurchased: true, category: 'dairy' },
    { name: 'Bread', quantity: 1, estimatedPrice: 250, actualPrice: null, isPurchased: false, category: 'bakery' },
    { name: 'Cheese', quantity: 0.5, estimatedPrice: 999, actualPrice: null, isPurchased: false, category: 'dairy' },
    { name: 'Mystery', quantity: 1, estimatedPrice: null, actualPrice: null, isPurchased: false, category: 'other' },
  ];
  it('computes estimated, actual and remaining amounts', () => {
    expect(lineEstimate(items[3]!)).toBe(500);
    expect(listTotals(items)).toEqual({
      itemCount: 5,
      purchasedCount: 2,
      remainingCount: 3,
      estimatedTotal: 300 + 120 + 250 + 500,
      purchasedCost: 320 + 120,
      remainingEstimate: 750,
      missingPrices: 1,
      progress: 0.4,
    });
  });
  it('handles empty lists', () => {
    expect(listTotals([]).progress).toBe(0);
  });
});

describe('suggestions', () => {
  it('ranks by frequency and skips current items', () => {
    const history = [{ name: 'Milk' }, { name: 'milk' }, { name: 'Bread' }, { name: 'Eggs' }, { name: 'Eggs' }, { name: 'Eggs' }];
    expect(suggestions(history, [{ name: 'Bread' }])).toEqual(['Eggs', 'Milk']);
  });
});

describe('helpers', () => {
  it('formats quantities and orders categories', () => {
    expect(formatQuantity(1, 'pcs')).toBe('');
    expect(formatQuantity(3, 'pcs')).toBe('×3');
    expect(formatQuantity(1.5, 'kg')).toBe('1.5 kg');
    expect(categoryOrder('produce')).toBeLessThan(categoryOrder('household'));
    expect(categoryOrder('nope')).toBe(999);
  });
});
