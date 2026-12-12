import { useSQLiteContext } from 'expo-sqlite';
import React from 'react';

import { ListCard } from '@/components/ListCard';
import { AppText, EmptyState, LoadingView, Row, Screen, StatCard } from '@/components/ui';
import { listLists } from '@/db/repositories';
import { useFocusData } from '@/hooks/useAsync';
import { useCurrency } from '@/hooks/useSettings';
import { formatMoney } from '@/lib/money';

export default function History() {
  const db = useSQLiteContext();
  const { code } = useCurrency();
  const { data, loading } = useFocusData(() => listLists(db, 'completed'), [db]);
  if (loading || !data) return <LoadingView />;
  const spent = data.reduce((a, l) => a + l.purchasedCost, 0);
  return (
    <Screen>
      {data.length === 0 ? (
        <EmptyState icon="time-outline" title="No shopping history" message="When you finish a list, it appears here with what you spent." />
      ) : (
        <>
          <Row>
            <StatCard label="Trips" value={String(data.length)} icon="cart-outline" />
            <StatCard label="Total spent" value={formatMoney(spent, code, { compact: true })} icon="wallet-outline" />
          </Row>
          <AppText variant="caption" tone="muted">
            Open a finished list to shop it again or reopen it.
          </AppText>
          {data.map((l) => (
            <ListCard key={l.id} list={l} />
          ))}
        </>
      )}
    </Screen>
  );
}
