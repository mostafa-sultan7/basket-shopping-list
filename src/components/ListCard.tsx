import { router } from 'expo-router';
import React from 'react';
import { View } from 'react-native';

import { AppText, Card, IconCircle, ProgressBar, type IconName } from '@/components/ui';
import { useCurrency } from '@/hooks/useSettings';
import { formatDateTime } from '@/lib/date';
import { formatMoney } from '@/lib/money';
import type { ListWithStats } from '@/types/models';

export function ListCard({ list }: { list: ListWithStats }) {
  const { code } = useCurrency();
  const progress = list.itemCount ? list.purchasedCount / list.itemCount : 0;
  const done = !!list.completedAt;
  return (
    <Card onPress={() => router.push({ pathname: '/list/[id]', params: { id: list.id } })} accessibilityLabel={`${list.name}, ${list.purchasedCount} of ${list.itemCount} items`}>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 12 }}>
        <IconCircle icon={list.icon as IconName} color={list.color} size={44} />
        <View style={{ flex: 1 }}>
          <AppText variant="subheading" numberOfLines={1}>
            {list.name}
          </AppText>
          <AppText variant="caption" tone="muted">
            {done ? `Finished ${formatDateTime(list.completedAt!)}` : `${list.itemCount - list.purchasedCount} of ${list.itemCount} left`}
          </AppText>
        </View>
        <View style={{ alignItems: 'flex-end' }}>
          <AppText variant="subheading">{formatMoney(done ? list.purchasedCost : list.estimatedTotal, code)}</AppText>
          <AppText variant="caption" tone="muted">
            {done ? 'spent' : 'estimated'}
          </AppText>
        </View>
      </View>
      {!done && list.itemCount ? (
        <View style={{ marginTop: 12 }}>
          <ProgressBar value={progress} color={list.color} height={6} />
        </View>
      ) : null}
    </Card>
  );
}
