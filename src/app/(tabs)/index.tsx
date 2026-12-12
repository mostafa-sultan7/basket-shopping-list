import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useState } from 'react';
import { View } from 'react-native';

import { ListCard } from '@/components/ListCard';
import { AppText, Button, Card, Divider, EmptyState, Fab, ListRow, LoadingView, Row, Screen, SectionHeader, StatCard, TextField } from '@/components/ui';
import { category } from '@/constants/categories';
import { listLists, searchItems } from '@/db/repositories';
import { formatQuantity } from '@/features/shopping';
import { useFocusData } from '@/hooks/useAsync';
import { useCurrency } from '@/hooks/useSettings';
import { formatMoney } from '@/lib/money';
import { loadSampleLists } from '@/services/sampleData';

export default function Home() {
  const db = useSQLiteContext();
  const { code } = useCurrency();
  const [query, setQuery] = useState('');
  const { data, loading, reload } = useFocusData(async () => ({ active: await listLists(db, 'active'), done: await listLists(db, 'completed') }), [db]);
  const { data: results } = useFocusData(async () => (query.trim().length >= 2 ? searchItems(db, query) : []), [db, query]);

  if (loading || !data) return <LoadingView />;
  const pendingItems = data.active.reduce((a, l) => a + l.itemCount - l.purchasedCount, 0);
  const pendingEstimate = data.active.reduce((a, l) => a + l.estimatedTotal, 0);

  return (
    <View style={{ flex: 1 }}>
      <Screen contentStyle={{ paddingBottom: 110 }}>
        <TextField placeholder="Search items in all lists" value={query} onChangeText={setQuery} accessibilityLabel="Search items" autoCorrect={false} />
        {query.trim().length >= 2 ? (
          <Card>
            {!results?.length ? (
              <AppText tone="muted">No items match “{query.trim()}”.</AppText>
            ) : (
              results.map((i, idx) => (
                <View key={i.id}>
                  {idx ? <Divider /> : null}
                  <ListRow
                    title={`${i.name} ${formatQuantity(i.quantity, i.unit)}`.trim()}
                    subtitle={`${i.listName} · ${category(i.category).name}${i.isPurchased ? ' · purchased' : ''}`}
                    icon={category(i.category).icon}
                    iconColor={category(i.category).color}
                    chevron
                    onPress={() => router.push({ pathname: '/list/[id]', params: { id: i.listId } })}
                  />
                </View>
              ))
            )}
          </Card>
        ) : data.active.length === 0 && data.done.length === 0 ? (
          <>
            <EmptyState icon="cart-outline" title="No lists yet" message="Create a list for your next trip to the supermarket, the hardware store or anywhere else." actionLabel="Create list" onAction={() => router.push('/list/edit')} />
            <Button title="Add example lists" variant="ghost" icon="sparkles-outline" onPress={async () => { await loadSampleLists(db, code); await reload(); }} />
          </>
        ) : (
          <>
            <Row>
              <StatCard label="Items to buy" value={String(pendingItems)} icon="cart-outline" />
              <StatCard label="Estimated" value={formatMoney(pendingEstimate, code, { compact: true })} icon="cash-outline" />
            </Row>
            <SectionHeader title="Active lists" actionLabel="All lists" onAction={() => router.push('/(tabs)/lists')} />
            {data.active.length === 0 ? <AppText tone="muted">No active lists. Tap + to start one.</AppText> : data.active.slice(0, 4).map((l) => <ListCard key={l.id} list={l} />)}
            {data.done.length ? (
              <>
                <SectionHeader title="Recently finished" actionLabel="History" onAction={() => router.push('/(tabs)/history')} />
                {data.done.slice(0, 2).map((l) => <ListCard key={l.id} list={l} />)}
              </>
            ) : null}
          </>
        )}
      </Screen>
      <Fab accessibilityLabel="Create list" onPress={() => router.push('/list/edit')} />
    </View>
  );
}
