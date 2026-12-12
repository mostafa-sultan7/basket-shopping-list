import { router, Stack, useLocalSearchParams } from 'expo-router';
import { useSQLiteContext } from 'expo-sqlite';
import React, { useEffect, useState } from 'react';

import { Button, Chip, ChipRow, ColorPicker, IconPicker, LoadingView, Screen, TextField, type IconName } from '@/components/ui';
import { LIST_ICONS } from '@/constants/categories';
import { getList, saveList } from '@/db/repositories';
import { notify } from '@/lib/confirm';

const SUGGESTED: { name: string; icon: IconName; color: string }[] = [
  { name: 'Supermarket', icon: 'cart', color: '#65A30D' },
  { name: 'Groceries', icon: 'nutrition', color: '#16A34A' },
  { name: 'Electronics', icon: 'hardware-chip', color: '#334155' },
  { name: 'Home', icon: 'home', color: '#0EA5E9' },
];

export default function EditList() {
  const db = useSQLiteContext();
  const { id } = useLocalSearchParams<{ id?: string }>();
  const [loaded, setLoaded] = useState(!id);
  const [name, setName] = useState('');
  const [icon, setIcon] = useState<IconName>('cart');
  const [color, setColor] = useState('#65A30D');
  const [error, setError] = useState<string>();
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!id) return;
    getList(db, id).then((l) => {
      if (l) {
        setName(l.name);
        setIcon(l.icon as IconName);
        setColor(l.color);
      }
      setLoaded(true);
    });
  }, [db, id]);

  const onSave = async () => {
    if (!name.trim()) return setError('Give the list a name.');
    if (name.trim().length > 40) return setError('Keep it under 40 characters.');
    setSaving(true);
    try {
      const lid = await saveList(db, { id, name, icon, color });
      if (id) router.back();
      else router.replace({ pathname: '/list/[id]', params: { id: lid } });
    } catch (e) {
      notify('Could not save', e instanceof Error ? e.message : String(e));
    } finally {
      setSaving(false);
    }
  };

  if (!loaded) return <LoadingView />;
  return (
    <>
      <Stack.Screen options={{ title: id ? 'Edit list' : 'New list' }} />
      <Screen bottomInset footer={<Button title={id ? 'Save' : 'Create list'} size="lg" onPress={onSave} loading={saving} />}>
        <TextField label="List name" value={name} onChangeText={(t) => { setName(t); setError(undefined); }} error={error} autoFocus={!id} maxLength={40} placeholder="e.g. Weekly groceries" onSubmitEditing={onSave} returnKeyType="done" />
        {!id ? (
          <ChipRow>
            {SUGGESTED.map((s) => (
              <Chip key={s.name} label={s.name} icon={s.icon} color={s.color} selected={name === s.name} onPress={() => { setName(s.name); setIcon(s.icon); setColor(s.color); }} />
            ))}
          </ChipRow>
        ) : null}
        <IconPicker value={icon} onChange={setIcon} icons={LIST_ICONS} color={color} />
        <ColorPicker value={color} onChange={setColor} />
      </Screen>
    </>
  );
}
