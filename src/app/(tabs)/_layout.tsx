import { Tabs } from 'expo-router';
import React from 'react';

import { tabIcon, useTabOptions } from '@/components/AppProviders';

export default function TabsLayout() {
  const options = useTabOptions();
  return (
    <Tabs screenOptions={options}>
      <Tabs.Screen name="index" options={{ title: 'Basket', tabBarLabel: 'Home', tabBarIcon: tabIcon('home') }} />
      <Tabs.Screen name="lists" options={{ title: 'My lists', tabBarLabel: 'Lists', tabBarIcon: tabIcon('list') }} />
      <Tabs.Screen name="history" options={{ title: 'Shopping history', tabBarLabel: 'History', tabBarIcon: tabIcon('time') }} />
      <Tabs.Screen name="settings" options={{ title: 'Settings', tabBarIcon: tabIcon('settings') }} />
    </Tabs>
  );
}
