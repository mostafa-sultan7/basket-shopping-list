/** Per-app identity. Every storage key and the database name derive from this. */
export const APP_CONFIG = {
  name: 'Basket',
  storagePrefix: 'shopping-list',
  databaseName: 'shopping-list.db',
  accent: {
    light: '#65A30D',
    lightSoft: '#ECFCCB',
    dark: '#BEF264',
    darkSoft: '#24300D',
  },
} as const;
