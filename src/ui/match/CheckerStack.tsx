import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { type Side } from '../../game/rules';
import { usePreferences } from '../preferences/PreferencesProvider';
import { type Palette } from '../preferences/preferences';

export function CheckerStack({
  count,
  side,
  size,
  reversed = false,
  rotated = false,
}: {
  count: number;
  side: Side;
  size: number;
  reversed?: boolean;
  rotated?: boolean;
}) {
  const { board: matchroom } = usePreferences();
  const styles = useMemo(() => createStyles(matchroom), [matchroom]);
  const visible = Math.min(5, count);
  return (
    <View
      pointerEvents="none"
      style={[styles.stack, reversed && styles.reversed]}
    >
      {Array.from({ length: visible }, (_, index) => (
        <View
          key={index}
          style={[
            styles.checker,
            side === 'player' ? styles.light : styles.dark,
            { width: size, height: size, borderRadius: size / 2 },
          ]}
        >
          {index === visible - 1 && count > visible && (
            <Text
              style={[
                styles.count,
                rotated && styles.rotated,
                side === 'player' ? styles.lightCount : styles.darkCount,
              ]}
              maxFontSizeMultiplier={1}
            >
              {count}
            </Text>
          )}
        </View>
      ))}
    </View>
  );
}

const createStyles = (matchroom: Palette) =>
  StyleSheet.create({
    stack: { alignItems: 'center', gap: 1 },
    reversed: { flexDirection: 'column-reverse' },
    checker: { borderWidth: 1, alignItems: 'center', justifyContent: 'center' },
    light: { backgroundColor: matchroom.player, borderColor: '#B6C8C2' },
    dark: {
      backgroundColor: matchroom.opponent,
      borderColor: matchroom.opponentRim,
    },
    rotated: { transform: [{ rotate: '180deg' }] },
    count: { color: matchroom.text, fontSize: 10, fontWeight: '800' },
    darkCount: { color: matchroom.opponentInk },
    lightCount: { color: matchroom.accentInk },
  });
