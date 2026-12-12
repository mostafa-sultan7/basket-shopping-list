import { useSQLiteContext } from 'expo-sqlite';
import React from 'react';
import { View } from 'react-native';

import { AppText, Button, Card, Screen, SectionHeader, SelectField, SwitchRow, ThemeModePicker } from '@/components/ui';
import { AboutSection } from '@/components/AboutSection';
import { APP_CONFIG } from '@/constants/app';
import { useCurrency, useSortByCategory } from '@/hooks/useSettings';
import { confirmDestructive, notify } from '@/lib/confirm';
import { CURRENCIES } from '@/lib/money';
import { loadSampleLists } from '@/services/sampleData';

export default function Settings() {
  const db = useSQLiteContext();
  const { code, setCode } = useCurrency();
  const [byCategory, setByCategory] = useSortByCategory();
  return (
    <Screen>
      <SectionHeader title="Preferences" />
      <Card>
        <View style={{ gap: 16 }}>
          <SelectField label="Currency" value={code} searchable onChange={setCode} options={CURRENCIES.map((c) => ({ value: c.code, label: `${c.code} · ${c.name}`, description: c.symbol }))} />
          <SwitchRow label="Group items by category" description="Sort lists by aisle. Turn off to keep the order you added items." value={byCategory} onValueChange={setByCategory} />
          <ThemeModePicker />
        </View>
      </Card>
      <SectionHeader title="Data" />
      <Card>
        <View style={{ gap: 10 }}>
          <Button title="Add example lists" variant="secondary" icon="sparkles-outline" onPress={async () => { await loadSampleLists(db, code); notify('Example lists added'); }} />
          <Button
            title="Delete all lists"
            variant="danger"
            icon="trash-outline"
            onPress={async () => {
              if (await confirmDestructive('Delete everything?', 'All lists, items and shopping history will be removed.', 'Delete everything')) {
                await db.execAsync('DELETE FROM shopping_items; DELETE FROM shopping_lists;');
                notify('All data deleted');
              }
            }}
          />
        </View>
      </Card>
      <AppText variant="caption" tone="subtle" align="center">
        {APP_CONFIG.name} saves every change instantly on this device and works without signal. Lists aren’t shared or synced.
      </AppText>
      <AboutSection />
    </Screen>
  );
}
