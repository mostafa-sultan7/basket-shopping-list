import { Ionicons } from '@expo/vector-icons';
import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useMemo, useRef, useState } from 'react';
import { Pressable, TextInput, View } from 'react-native';

import { AppText, Button, Card, Chip, ChipRow, EmptyState, IconButton, ListRow, LoadingView, ProgressBar, Row, Screen, SectionHeader, SegmentedControl, Sheet, tap, TextField } from '@/components/ui';
import { category } from '@/constants/categories';
import { clearPurchased, deleteList, duplicateList, getList, itemHistory, listItems, saveItem, setActualPrice, setCompleted, setPurchased } from '@/db/repositories';
import { categoryOrder, formatQuantity, guessCategory, lineEstimate, listTotals, parseQuickAdd, suggestions } from '@/features/shopping';
import { useFocusData } from '@/hooks/useAsync';
import { useCurrency, useSortByCategory } from '@/hooks/useSettings';
import { confirmDestructive, notify } from '@/lib/confirm';
import { formatMoney, parseAmount, toInputString } from '@/lib/money';
import { useTheme } from '@/theme/ThemeProvider';
import type { ShoppingItem } from '@/types/models';

type Mode = 'edit' | 'shop';

export default function ListDetails() {
  const db = useSQLiteContext();
  const { colors, radius, spacing } = useTheme();
  const { code, currency } = useCurrency();
  const [byCategory, setByCategory] = useSortByCategory();
  const { id } = useLocalSearchParams<{ id: string }>();
  const [mode, setMode] = useState<Mode>('edit');
  const [quick, setQuick] = useState('');
  const [menu, setMenu] = useState(false);
  const [priceFor, setPriceFor] = useState<ShoppingItem | null>(null);
  const [priceText, setPriceText] = useState('');
  const [showPurchased, setShowPurchased] = useState(true);
  const inputRef = useRef<React.ComponentRef<typeof TextInput>>(null);

  const { data, loading, reload } = useFocusData(async () => {
    const list = await getList(db, id);
    if (!list) return null;
    const [items, history] = await Promise.all([listItems(db, id), itemHistory(db)]);
    return { list, items, history };
  }, [db, id]);

  const groups = useMemo(() => {
    if (!data) return { pending: [] as [string, ShoppingItem[]][], purchased: [] as ShoppingItem[] };
    const pending = data.items.filter((i) => !i.isPurchased);
    const purchased = data.items.filter((i) => i.isPurchased);
    if (!byCategory) return { pending: [['all', pending]] as [string, ShoppingItem[]][], purchased };
    const map = new Map<string, ShoppingItem[]>();
    for (const i of pending) map.set(i.category, [...(map.get(i.category) ?? []), i]);
    return { pending: [...map.entries()].sort((a, b) => categoryOrder(a[0]) - categoryOrder(b[0])), purchased };
  }, [data, byCategory]);

  if (loading) return <LoadingView />;
  if (!data) return <Screen><EmptyState icon="alert-circle-outline" title="List not found" actionLabel="Back" onAction={() => router.back()} /></Screen>;
  const { list, items, history } = data;
  const totals = listTotals(items);
  const suggested = suggestions(history.names, items, 10);
  const shopping = mode === 'shop';
  const finished = !!list.completedAt;

  const addQuick = async (text: string) => {
    const parsed = parseQuickAdd(text);
    if (!parsed) return;
    const key = parsed.name.toLowerCase();
    await saveItem(db, {
      listId: id,
      name: parsed.name,
      quantity: parsed.quantity,
      unit: parsed.unit,
      estimatedPrice: history.prices.get(key) ?? null,
      actualPrice: null,
      category: guessCategory(parsed.name, history.categories),
      notes: '',
      isPurchased: false,
    });
    setQuick('');
    await reload();
    inputRef.current?.focus();
  };

  const toggle = async (item: ShoppingItem) => {
    tap();
    await setPurchased(db, item.id, !item.isPurchased);
    await reload();
  };

  const renderItem = (item: ShoppingItem) => {
    const cat = category(item.category);
    const est = lineEstimate(item);
    const size = shopping ? 34 : 26;
    return (
      <View key={item.id} style={{ flexDirection: 'row', alignItems: 'center', gap: spacing.md, minHeight: shopping ? 68 : 56, paddingVertical: 6 }}>
        <Pressable
          onPress={() => void toggle(item)}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: item.isPurchased }}
          accessibilityLabel={`${item.name}${item.isPurchased ? ', purchased' : ''}`}
          hitSlop={10}
          style={{ width: size, height: size, borderRadius: radius.sm, borderWidth: 2, borderColor: item.isPurchased ? colors.success : colors.textSubtle, backgroundColor: item.isPurchased ? colors.success : 'transparent', alignItems: 'center', justifyContent: 'center' }}
        >
          {item.isPurchased ? <Ionicons name="checkmark" size={size - 8} color="#fff" /> : null}
        </Pressable>
        <Pressable
          style={{ flex: 1 }}
          onPress={() => (shopping ? void toggle(item) : router.push({ pathname: '/item/edit', params: { listId: id, id: item.id } }))}
          onLongPress={() => router.push({ pathname: '/item/edit', params: { listId: id, id: item.id } })}
          accessibilityRole="button"
          accessibilityHint={shopping ? 'Toggles purchased. Long press to edit.' : 'Opens the item'}
        >
          <AppText variant={shopping ? 'heading' : 'subheading'} style={item.isPurchased ? { textDecorationLine: 'line-through', opacity: 0.55 } : undefined} numberOfLines={2}>
            {item.name} <AppText tone="muted">{formatQuantity(item.quantity, item.unit)}</AppText>
          </AppText>
          {!byCategory || item.isPurchased || item.notes ? (
            <AppText variant="caption" tone="muted" numberOfLines={1}>
              {[!byCategory || item.isPurchased ? cat.name : null, item.notes].filter(Boolean).join(' · ')}
            </AppText>
          ) : null}
        </Pressable>
        <Pressable
          onPress={() => {
            setPriceText(item.actualPrice !== null ? toInputString(item.actualPrice, currency.decimals) : est ? toInputString(est, currency.decimals) : '');
            setPriceFor(item);
          }}
          disabled={!item.isPurchased}
          accessibilityRole={item.isPurchased ? 'button' : 'text'}
          accessibilityLabel={item.isPurchased ? `Actual price for ${item.name}` : undefined}
          hitSlop={8}
        >
          <AppText variant="label" tone={item.actualPrice !== null ? 'default' : 'muted'}>
            {item.isPurchased && item.actualPrice !== null ? formatMoney(item.actualPrice, code) : est ? formatMoney(est, code) : item.isPurchased ? '+ price' : ''}
          </AppText>
        </Pressable>
      </View>
    );
  };

  return (
    <>
      <Stack.Screen options={{ title: list.name, headerRight: () => <IconButton icon="ellipsis-horizontal-circle-outline" accessibilityLabel="List options" onPress={() => setMenu(true)} /> }} />
      <Screen
        footer={
          !finished && totals.itemCount > 0 && totals.remainingCount === 0 ? (
            <Button title="Finish shopping" icon="checkmark-done" onPress={async () => { await setCompleted(db, id, true); router.back(); }} />
          ) : undefined
        }
      >
        <Card>
          <View style={{ flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-end' }}>
            <View>
              <AppText variant="caption" tone="muted">
                Estimated total
              </AppText>
              <AppText variant="title">{formatMoney(totals.estimatedTotal, code)}</AppText>
            </View>
            <View style={{ alignItems: 'flex-end' }}>
              <AppText variant="caption" tone="muted">
                In basket
              </AppText>
              <AppText variant="heading" tone="success">
                {formatMoney(totals.purchasedCost, code)}
              </AppText>
            </View>
          </View>
          <View style={{ marginVertical: 10 }}>
            <ProgressBar value={totals.progress} color={list.color} />
          </View>
          <AppText variant="caption" tone="muted">
            {totals.remainingCount} item{totals.remainingCount === 1 ? '' : 's'} left · about {formatMoney(totals.remainingEstimate, code)}
            {totals.missingPrices ? ` · ${totals.missingPrices} without a price` : ''}
          </AppText>
        </Card>

        {finished ? (
          <Card tone="alt">
            <AppText variant="label">This list is finished.</AppText>
            <Row style={{ marginTop: 10 }}>
              <Button title="Reopen" size="sm" variant="secondary" style={{ flex: 1 }} onPress={async () => { await setCompleted(db, id, false); await reload(); }} />
              <Button title="Shop again" size="sm" style={{ flex: 1 }} onPress={async () => { const nid = await duplicateList(db, id, list.name); router.replace({ pathname: '/list/[id]', params: { id: nid } }); }} />
            </Row>
          </Card>
        ) : (
          <>
            <SegmentedControl value={mode} onChange={setMode} options={[{ value: 'edit', label: 'Edit list' }, { value: 'shop', label: '🛒 Shopping mode' }]} />
            {!shopping ? (
              <>
                <View style={{ flexDirection: 'row', gap: 8, alignItems: 'flex-start' }}>
                  <TextField
                    inputRef={inputRef}
                    containerStyle={{ flex: 1 }}
                    placeholder="Add item, e.g. 2 kg apples"
                    value={quick}
                    onChangeText={setQuick}
                    onSubmitEditing={() => void addQuick(quick)}
                    returnKeyType="done"
                    blurOnSubmit={false}
                    accessibilityLabel="Quick add item"
                    autoCorrect={false}
                  />
                  <Button title="Add" onPress={() => void addQuick(quick)} disabled={!quick.trim()} style={{ minHeight: 50 }} />
                </View>
                {suggested.length ? (
                  <ChipRow>
                    {suggested.map((s) => (
                      <Chip key={s} label={`+ ${s}`} onPress={() => void addQuick(s)} />
                    ))}
                  </ChipRow>
                ) : null}
                <Button title="Add with details" variant="ghost" size="sm" icon="create-outline" onPress={() => router.push({ pathname: '/item/edit', params: { listId: id } })} style={{ alignSelf: 'flex-start' }} />
              </>
            ) : null}
          </>
        )}

        {items.length === 0 ? (
          <EmptyState icon="basket-outline" title="This list is empty" message="Type an item above and press Add. Try “3 bananas” or “1 L milk”." />
        ) : (
          <>
            {groups.pending.map(([cat, list_]) =>
              list_.length ? (
                <View key={cat} style={{ gap: 4 }}>
                  {byCategory ? (
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}>
                      <Ionicons name={category(cat).icon} size={16} color={category(cat).color} />
                      <AppText variant="label" tone="muted">
                        {category(cat).name}
                      </AppText>
                    </View>
                  ) : null}
                  <Card padded={false} style={{ paddingHorizontal: spacing.md }}>
                    {list_.map(renderItem)}
                  </Card>
                </View>
              ) : null,
            )}
            {totals.remainingCount === 0 ? (
              <AppText tone="success" align="center" variant="subheading">
                Everything’s in the basket! 🎉
              </AppText>
            ) : null}
            {groups.purchased.length ? (
              <>
                <SectionHeader title={`Purchased (${groups.purchased.length})`} actionLabel={showPurchased ? 'Hide' : 'Show'} onAction={() => setShowPurchased(!showPurchased)} />
                {showPurchased ? (
                  <Card padded={false} style={{ paddingHorizontal: spacing.md, opacity: 0.9 }}>
                    {groups.purchased.map(renderItem)}
                  </Card>
                ) : null}
              </>
            ) : null}
          </>
        )}
      </Screen>

      <Sheet visible={menu} onClose={() => setMenu(false)} title={list.name}>
        <View style={{ paddingHorizontal: spacing.lg }}>
          <ListRow title={byCategory ? 'Sort by order added' : 'Sort by category'} icon="swap-vertical" onPress={() => { setByCategory(!byCategory); setMenu(false); }} />
          <ListRow title="Rename or recolor" icon="create-outline" onPress={() => { setMenu(false); router.push({ pathname: '/list/edit', params: { id } }); }} />
          <ListRow
            title="Duplicate list"
            icon="copy-outline"
            onPress={async () => {
              setMenu(false);
              const nid = await duplicateList(db, id, `${list.name} (copy)`);
              router.push({ pathname: '/list/[id]', params: { id: nid } });
            }}
          />
          {!finished ? <ListRow title="Finish shopping" subtitle="Moves the list to History" icon="checkmark-done-outline" onPress={async () => { setMenu(false); await setCompleted(db, id, true); router.back(); }} /> : null}
          {totals.purchasedCount && !finished ? (
            <ListRow
              title="Remove purchased items"
              icon="trash-bin-outline"
              onPress={async () => {
                setMenu(false);
                if (await confirmDestructive('Remove purchased items?', `${totals.purchasedCount} checked item${totals.purchasedCount === 1 ? '' : 's'} will be removed from this list.`, 'Remove')) {
                  await clearPurchased(db, id);
                  await reload();
                }
              }}
            />
          ) : null}
          <ListRow
            title="Delete list"
            icon="trash-outline"
            iconColor={colors.danger}
            onPress={async () => {
              setMenu(false);
              if (await confirmDestructive('Delete list?', `“${list.name}” and its ${items.length} item${items.length === 1 ? '' : 's'} will be removed.`)) {
                await deleteList(db, id);
                router.back();
              }
            }}
          />
        </View>
      </Sheet>

      <Sheet visible={!!priceFor} onClose={() => setPriceFor(null)} title={priceFor ? `Paid for ${priceFor.name}` : ''}>
        <View style={{ padding: spacing.lg, gap: spacing.md }}>
          <TextField label="Actual price (line total)" value={priceText} onChangeText={setPriceText} keyboardType="decimal-pad" prefix={currency.symbol} autoFocus />
          <Button
            title="Save"
            onPress={async () => {
              if (!priceFor) return;
              const p = priceText.trim() ? parseAmount(priceText, currency.decimals) : null;
              if (priceText.trim() && p === null) return notify('Enter a valid price');
              await setActualPrice(db, priceFor.id, p);
              setPriceFor(null);
              await reload();
            }}
          />
        </View>
      </Sheet>
    </>
  );
}
