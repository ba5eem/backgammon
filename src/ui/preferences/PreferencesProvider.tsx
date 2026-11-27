import React, { createContext, useContext, useMemo, useState } from 'react';
import { Settings, StatusBar, useColorScheme } from 'react-native';
import {
  defaultPreferences,
  readPreferences,
  savePreferences,
  selectPalette,
  type Preferences,
} from './preferences';

const fallback = {
  preferences: defaultPreferences,
  update: (_patch: Partial<Preferences>) => {},
  scheme: 'dark' as 'dark' | 'light',
  ...selectPalette('dark', 'obsidian'),
};
const PreferencesContext = createContext(fallback);

export function PreferencesProvider({ children }: React.PropsWithChildren) {
  const [preferences, setPreferences] = useState(() =>
    readPreferences(Settings),
  );
  const system = useColorScheme();
  const scheme =
    preferences.appearance === 'system'
      ? system ?? 'light'
      : preferences.appearance;
  const context = useMemo(
    () => ({
      preferences,
      scheme,
      ...selectPalette(scheme, preferences.boardTheme),
      update(patch: Partial<Preferences>) {
        const next = { ...preferences, ...patch };
        savePreferences(Settings, next);
        setPreferences(next);
      },
    }),
    [preferences, scheme],
  );
  return (
    <PreferencesContext.Provider value={context}>
      <StatusBar
        barStyle={scheme === 'dark' ? 'light-content' : 'dark-content'}
      />
      {children}
    </PreferencesContext.Provider>
  );
}

export function usePreferences() {
  return useContext(PreferencesContext);
}
