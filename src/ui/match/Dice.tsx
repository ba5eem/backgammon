import React, { useEffect, useMemo, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { diceForTurn, type Roll } from '../../game/dice';
import { type Move } from '../../game/rules';
import { usePreferences } from '../preferences/PreferencesProvider';
import { type Palette } from '../preferences/preferences';

const dieSize = 33;
const dieGap = 6;

export function Dice({
  roll,
  steps,
  fontScale,
  animationMs,
}: {
  roll?: Roll;
  steps: readonly Move[];
  fontScale: number;
  animationMs: number;
}) {
  const { board: matchroom } = usePreferences();
  const styles = useMemo(() => createStyles(matchroom), [matchroom]);
  const spent = steps.map(step => step.die);
  const height = Math.max(dieSize, 22 * fontScale);
  const [reveal] = useState(() => new Animated.Value(1));
  useEffect(() => {
    if (!roll || !animationMs) {
      reveal.setValue(1);
      return;
    }
    reveal.setValue(0);
    const timing = Animated.timing(reveal, {
      toValue: 1,
      duration: animationMs,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    });
    timing.start();
    return () => timing.stop();
  }, [roll, animationMs, reveal]);
  return (
    <View testID="turn-dice-slot" style={[styles.row, { minHeight: height }]}>
      <Animated.View style={[styles.values, { opacity: reveal }]}>
        {roll &&
          diceForTurn(roll).map((die, index) => {
            const consumed = spent.indexOf(die);
            if (consumed >= 0) spent.splice(consumed, 1);
            return (
              <View
                key={index}
                accessible
                accessibilityLabel={`Die ${die}, ${
                  consumed >= 0 ? 'used' : 'available'
                }`}
                style={[
                  styles.die,
                  { minHeight: height },
                  consumed >= 0 && styles.spent,
                ]}
              >
                <Text style={styles.value}>{die}</Text>
              </View>
            );
          })}
      </Animated.View>
    </View>
  );
}

const createStyles = (matchroom: Palette) =>
  StyleSheet.create({
    row: {
      flexDirection: 'row',
      justifyContent: 'flex-end',
      width: 4 * dieSize + 3 * dieGap,
    },
    values: { flexDirection: 'row', gap: dieGap },
    die: {
      width: dieSize,
      borderRadius: 8,
      borderWidth: 1,
      borderColor: matchroom.line,
      backgroundColor: matchroom.rail,
      alignItems: 'center',
      justifyContent: 'center',
    },
    spent: { opacity: 0.45 },
    value: { color: matchroom.text, fontSize: 16, fontWeight: '700' },
  });
