import { router } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React from 'react';
import { View } from 'react-native';

import { ListCard } from '@/components/ListCard';
import { EmptyState, Fab, LoadingView, Screen } from '@/components/ui';
import { listLists } from '@/db/repositories';
import { useFocusData } from '@/hooks/useAsync';

export default function Lists() {
  const db = useSQLiteContext();
  const { data, loading } = useFocusData(() => listLists(db, 'active'), [db]);
  if (loading || !data) return <LoadingView />;
  return (
    <View style={{ flex: 1 }}>
      <Screen contentStyle={{ paddingBottom: 110 }}>
        {data.length === 0 ? (
          <EmptyState icon="list-outline" title="No active lists" message="Finished lists move to History, where you can shop them again." actionLabel="Create list" onAction={() => router.push('/list/edit')} />
        ) : (
          data.map((l) => <ListCard key={l.id} list={l} />)
        )}
      </Screen>
      <Fab accessibilityLabel="Create list" onPress={() => router.push('/list/edit')} />
    </View>
  );
}
