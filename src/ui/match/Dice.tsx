import React, { useEffect, useMemo, useState } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import { diceForTurn, type Die, type Roll } from '../../game/dice';
import { type Move } from '../../game/rules';
import { usePreferences } from '../preferences/PreferencesProvider';
import { type BoardPalette } from '../preferences/preferences';

const dieSize = 33;
const dieGap = 6;
const pips = {
  1: [4],
  2: [0, 8],
  3: [0, 4, 8],
  4: [0, 2, 6, 8],
  5: [0, 2, 4, 6, 8],
  6: [0, 2, 3, 5, 6, 8],
};

export function Dice({
  roll,
  steps,
  usableDice,
  fontScale,
  animationMs,
}: {
  roll?: Roll;
  steps: readonly Move[];
  usableDice?: readonly Die[];
  fontScale: number;
  animationMs: number;
}) {
  const { board: matchroom } = usePreferences();
  const styles = useMemo(() => createStyles(matchroom), [matchroom]);
  const spent = steps.map(step => step.die);
  const remaining = usableDice && [...usableDice];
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
            const available = remaining?.indexOf(die);
            const blocked = consumed < 0 && available === -1;
            if (consumed < 0 && available !== undefined && available >= 0) {
              remaining?.splice(available, 1);
            }
            return (
              <View
                key={index}
                accessible
                accessibilityLabel={`Die ${die}, ${
                  consumed >= 0 ? 'used' : blocked ? 'blocked' : 'available'
                }`}
                style={[
                  styles.die,
                  { minHeight: height },
                  consumed >= 0 && styles.spent,
                  blocked && styles.blocked,
                ]}
              >
                {matchroom.wood ? (
                  <View style={styles.pips}>
                    {pips[die].map(position => (
                      <View
                        key={position}
                        style={[
                          styles.pip,
                          {
                            top: Math.floor(position / 3) * 7,
                            left: (position % 3) * 7,
                          },
                        ]}
                      />
                    ))}
                  </View>
                ) : (
                  <Text style={styles.value}>{die}</Text>
                )}
              </View>
            );
          })}
      </Animated.View>
    </View>
  );
}

const createStyles = (matchroom: BoardPalette) =>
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
      backgroundColor: matchroom.wood ? '#F5EBDC' : matchroom.rail,
      alignItems: 'center',
      justifyContent: 'center',
    },
    pips: { width: 19, height: 19 },
    pip: {
      position: 'absolute',
      width: 5,
      height: 5,
      borderRadius: 3,
      backgroundColor: '#28211C',
    },
    spent: { opacity: 0.45 },
    blocked: { opacity: 0.28, borderStyle: 'dashed' },
    value: { color: matchroom.text, fontSize: 16, fontWeight: '700' },
  });
