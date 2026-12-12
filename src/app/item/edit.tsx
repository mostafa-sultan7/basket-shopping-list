import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useEffect, useState } from 'react';
import { View } from 'react-native';

import { AppText, Button, Chip, ChipRow, LoadingView, Row, Screen, SelectField, SwitchRow, TextField } from '@/components/ui';
import { CATEGORIES } from '@/constants/categories';
import catalog from '@/data/catalog.json';
import { deleteItem, getItem, itemHistory, saveItem } from '@/db/repositories';
import { guessCategory, lineEstimate } from '@/features/shopping';
import { useCurrency } from '@/hooks/useSettings';
import { confirmDestructive, notify } from '@/lib/confirm';
import { formatMoney, parseAmount, toInputString } from '@/lib/money';
import { parsePositiveNumber } from '@/lib/validation';

export default function EditItem() {
  const db = useSQLiteContext();
  const { listId, id } = useLocalSearchParams<{ listId: string; id?: string }>();
  const { currency, code } = useCurrency();
  const [loaded, setLoaded] = useState(!id);
  const [name, setName] = useState('');
  const [qty, setQty] = useState('1');
  const [unit, setUnit] = useState('pcs');
  const [price, setPrice] = useState('');
  const [actual, setActual] = useState('');
  const [cat, setCat] = useState<string | null>(null);
  const [catTouched, setCatTouched] = useState(false);
  const [notes, setNotes] = useState('');
  const [purchased, setPurchased] = useState(false);
  const [history, setHistory] = useState<Map<string, string>>(new Map());
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    itemHistory(db).then((h) => setHistory(h.categories));
    if (!id) return;
    getItem(db, id).then((i) => {
      if (i) {
        setName(i.name);
        setQty(String(i.quantity));
        setUnit(i.unit);
        setPrice(i.estimatedPrice !== null ? toInputString(i.estimatedPrice, currency.decimals) : '');
        setActual(i.actualPrice !== null ? toInputString(i.actualPrice, currency.decimals) : '');
        setCat(i.category);
        setCatTouched(true);
        setNotes(i.notes);
        setPurchased(i.isPurchased);
      }
      setLoaded(true);
    });
  }, [db, id, currency.decimals]);

  const effectiveCat = cat ?? (name.trim() ? guessCategory(name, history) : 'other');
  const q = parsePositiveNumber(qty);
  const p = price.trim() ? parseAmount(price, currency.decimals) : null;

  const onSave = async () => {
    const e: Record<string, string | undefined> = {};
    if (!name.trim()) e.name = 'Enter an item name.';
    if (q === null || q <= 0 || q > 9999) e.qty = 'Enter a quantity above 0.';
    if (price.trim() && p === null) e.price = 'Enter a valid price.';
    const a = actual.trim() ? parseAmount(actual, currency.decimals) : null;
    if (actual.trim() && a === null) e.actual = 'Enter a valid price.';
    setErrors(e);
    if (Object.values(e).some(Boolean)) return;
    setSaving(true);
    try {
      await saveItem(db, { id, listId, name, quantity: q!, unit, estimatedPrice: p, actualPrice: a, category: effectiveCat, notes, isPurchased: purchased });
      router.back();
    } catch (err) {
      notify('Could not save', err instanceof Error ? err.message : String(err));
    } finally {
      setSaving(false);
    }
  };

  if (!loaded) return <LoadingView />;
  return (
    <>
      <Stack.Screen options={{ title: id ? 'Edit item' : 'Add item' }} />
      <Screen bottomInset footer={<Button title={id ? 'Save' : 'Add item'} size="lg" onPress={onSave} loading={saving} />}>
        <TextField label="Item" value={name} onChangeText={(t) => { setName(t); if (!catTouched) setCat(null); }} error={errors.name} autoFocus={!id} maxLength={60} placeholder="e.g. Greek yogurt" />
        <Row>
          <TextField containerStyle={{ flex: 1 }} label="Quantity" value={qty} onChangeText={setQty} keyboardType="decimal-pad" error={errors.qty} />
          <View style={{ flex: 1 }}>
            <SelectField label="Unit" value={unit} onChange={setUnit} options={catalog.units.map((u) => ({ value: u, label: u }))} />
          </View>
        </Row>
        <ChipRow>
          {[1, 2, 3, 6, 12].map((n) => (
            <Chip key={n} label={String(n)} selected={qty === String(n)} onPress={() => setQty(String(n))} />
          ))}
        </ChipRow>
        <TextField label="Estimated price per unit (optional)" value={price} onChangeText={setPrice} keyboardType="decimal-pad" prefix={currency.symbol} error={errors.price} />
        {p !== null && q ? (
          <AppText variant="caption" tone="muted">
            Line estimate {formatMoney(lineEstimate({ estimatedPrice: p, quantity: q }), code)}
          </AppText>
        ) : null}
        <SelectField
          label="Category"
          value={effectiveCat}
          onChange={(v) => { setCat(v); setCatTouched(true); }}
          options={CATEGORIES.map((c) => ({ value: c.id, label: c.name, icon: c.icon, color: c.color }))}
        />
        <TextField label="Notes (optional)" value={notes} onChangeText={setNotes} maxLength={120} placeholder="Brand, size, aisle…" />
        <SwitchRow label="Purchased" value={purchased} onValueChange={setPurchased} />
        {purchased ? <TextField label="Actual price paid (line total)" value={actual} onChangeText={setActual} keyboardType="decimal-pad" prefix={currency.symbol} error={errors.actual} placeholder="Uses the estimate if empty" /> : null}
        {id ? (
          <Button
            title="Delete item"
            variant="danger"
            icon="trash-outline"
            onPress={async () => {
              if (await confirmDestructive('Delete item?', `${name} will be removed from this list.`)) {
                await deleteItem(db, id);
                router.back();
              }
            }}
          />
        ) : null}
      </Screen>
    </>
  );
}
