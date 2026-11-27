import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { usePreferences } from '../preferences/PreferencesProvider';

export function JournalPage({
  title,
  onBack,
  children,
}: React.PropsWithChildren<{ title: string; onBack: () => void }>) {
  const { app } = usePreferences();
  return (
    <SafeAreaView style={[styles.page, { backgroundColor: app.background }]}>
      <View style={styles.header}>
        <JournalButton label="Back" onPress={onBack} />
        <Text
          accessibilityRole="header"
          style={[styles.heading, { color: app.text }]}
        >
          {title}
        </Text>
      </View>
      {children}
    </SafeAreaView>
  );
}

export function JournalButton({
  label,
  onPress,
  active,
  disabled,
  testID,
}: {
  label: string;
  onPress: () => void;
  active?: boolean;
  disabled?: boolean;
  testID?: string;
}) {
  const { app } = usePreferences();
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ disabled, selected: active }}
      disabled={disabled}
      onPress={onPress}
      style={({ pressed }) => [
        styles.button,
        {
          backgroundColor: active ? app.accent : app.panel,
          borderColor: active ? app.accent : app.line,
          opacity: pressed || disabled ? 0.55 : 1,
        },
      ]}
    >
      <Text
        style={[
          styles.buttonLabel,
          { color: active ? app.accentInk : app.text },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export const journalLayout = StyleSheet.create({
  content: { padding: 16, gap: 14 },
  row: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  panel: { borderWidth: 1, borderRadius: 16, padding: 14, gap: 8 },
  title: { fontSize: 18, fontWeight: '700' },
  detail: { fontSize: 15, lineHeight: 20 },
  count: { fontVariant: ['tabular-nums'] },
});

const styles = StyleSheet.create({
  page: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingVertical: 8,
    gap: 12,
  },
  heading: { fontSize: 26, fontWeight: '800', flexShrink: 1 },
  button: {
    minHeight: 44,
    minWidth: 44,
    borderWidth: 1,
    borderRadius: 10,
    paddingHorizontal: 11,
    paddingVertical: 8,
    alignItems: 'center',
    justifyContent: 'center',
  },
  buttonLabel: { fontSize: 14, fontWeight: '600' },
});
