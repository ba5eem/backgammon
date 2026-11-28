import React, { useMemo } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { type Side } from '../../game/rules';
import { usePreferences } from '../preferences/PreferencesProvider';
import { type BoardPalette } from '../preferences/preferences';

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

const createStyles = (matchroom: BoardPalette) =>
  StyleSheet.create({
    stack: { alignItems: 'center', gap: 1 },
    reversed: { flexDirection: 'column-reverse' },
    checker: {
      borderWidth: 1,
      alignItems: 'center',
      justifyContent: 'center',
      shadowColor: '#14120E',
      shadowOpacity: 0.45,
      shadowOffset: { width: 0, height: 1.5 },
      shadowRadius: 1.3,
    },
    light: {
      backgroundColor: matchroom.player,
      borderColor: matchroom.wood ? '#B39D7E' : '#B6C8C2',
      experimental_backgroundImage: matchroom.wood
        ? `linear-gradient(145deg, #FFF9EB, ${matchroom.player} 55%, #BAA889)`
        : 'linear-gradient(145deg, rgba(255,255,255,0.65), rgba(255,255,255,0) 51%, rgba(0,0,0,0.25))',
    },
    dark: {
      backgroundColor: matchroom.opponent,
      borderColor: matchroom.opponentRim,
      experimental_backgroundImage: matchroom.wood
        ? `linear-gradient(145deg, #595754, ${matchroom.opponent} 58%, #141310)`
        : 'linear-gradient(145deg, rgba(255,255,255,0.38), rgba(255,255,255,0) 54%, rgba(0,0,0,0.38))',
    },
    rotated: { transform: [{ rotate: '180deg' }] },
    count: { color: matchroom.text, fontSize: 10, fontWeight: '800' },
    darkCount: { color: matchroom.opponentInk },
    lightCount: { color: matchroom.wood ? '#2B211B' : matchroom.accentInk },
  });
