import React, { useMemo } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
  type StyleProp,
  type ViewStyle,
} from 'react-native';
import { usePreferences } from '../preferences/PreferencesProvider';
import { type Palette } from '../preferences/preferences';

const createUi = (matchroom: Palette) =>
  StyleSheet.create({
    heading: {
      color: matchroom.text,
      fontSize: 28,
      fontWeight: '800',
      letterSpacing: -0.6,
    },
    title: {
      color: matchroom.text,
      fontSize: 18,
      fontWeight: '700',
      flexShrink: 1,
    },
    body: { color: matchroom.text, fontSize: 15, flexShrink: 1 },
    muted: {
      color: matchroom.muted,
      fontSize: 14,
      lineHeight: 20,
      flexShrink: 1,
    },
    accent: { color: matchroom.accent },
    panel: {
      backgroundColor: matchroom.panel,
      borderWidth: 1,
      borderColor: matchroom.line,
      borderRadius: 18,
      padding: 16,
      gap: 10,
    },
    stack: { gap: 16 },
    row: { flexDirection: 'row', gap: 10, alignItems: 'center' },
    between: { justifyContent: 'space-between' },
    stretch: { flex: 1 },
    tag: { color: matchroom.muted, fontSize: 12, fontWeight: '600' },
    number: {
      color: matchroom.text,
      fontSize: 20,
      fontWeight: '800',
      fontVariant: ['tabular-nums'],
    },
  });

export function useUi() {
  const { app } = usePreferences();
  return useMemo(() => createUi(app), [app]);
}

function useActionStyles() {
  const { app } = usePreferences();
  return useMemo(() => createActionStyles(app), [app]);
}

type ActionProps = {
  label: string;
  onPress: () => void;
  secondary?: boolean;
  disabled?: boolean;
  selected?: boolean;
  testID?: string;
  style?: StyleProp<ViewStyle>;
};

export function Action({
  label,
  onPress,
  secondary,
  disabled,
  selected,
  testID,
  style,
}: ActionProps) {
  const actionStyles = useActionStyles();
  return (
    <Pressable
      testID={testID}
      accessibilityRole="button"
      accessibilityState={{ disabled, selected }}
      onPress={onPress}
      disabled={disabled}
      style={({ pressed }) => [
        actionStyles.base,
        secondary && actionStyles.secondary,
        selected && actionStyles.selected,
        (pressed || disabled) && actionStyles.dimmed,
        style,
      ]}
    >
      <Text
        style={[actionStyles.label, secondary && actionStyles.secondaryLabel]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

export function Metric({
  label,
  value,
}: {
  label: string;
  value: string | number;
}) {
  const ui = useUi();
  const actionStyles = useActionStyles();
  return (
    <View style={actionStyles.metric}>
      <Text style={ui.number}>{value}</Text>
      <Text style={ui.tag}>{label}</Text>
    </View>
  );
}

const createActionStyles = (matchroom: Palette) =>
  StyleSheet.create({
    base: {
      minHeight: 48,
      justifyContent: 'center',
      alignItems: 'center',
      borderRadius: 12,
      backgroundColor: matchroom.accent,
      borderWidth: 1,
      borderColor: matchroom.accent,
      paddingVertical: 10,
      paddingHorizontal: 14,
    },
    label: {
      color: matchroom.accentInk,
      fontSize: 15,
      fontWeight: '700',
      textAlign: 'center',
    },
    secondary: { backgroundColor: matchroom.rail, borderColor: matchroom.line },
    selected: {
      backgroundColor: matchroom.highlight,
      borderColor: matchroom.accent,
    },
    secondaryLabel: { color: matchroom.text },
    dimmed: { opacity: 0.55 },
    metric: { gap: 3, flex: 1 },
  });
