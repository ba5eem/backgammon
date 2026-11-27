import React, { useState } from 'react';
import {
  ScrollView,
  Settings,
  StyleSheet,
  Text,
  TextInput,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { type Die } from '../../game/dice';
import {
  startingBoard,
  type Board as Position,
  type Side,
} from '../../game/rules';
import { trainingPosition, type Lesson } from '../../game/trainingLessons';
import { validMatch } from '../../storage/activeMatch';
import {
  JournalButton,
  JournalPage,
  journalLayout as layout,
} from '../journal/journalLayout';
import { Board } from '../match/Board';
import { boardMetrics } from '../match/boardLayout';
import { usePreferences } from '../preferences/PreferencesProvider';

type Custom = Extract<Lesson, { kind: 'checker' }> & {
  id: 'custom';
  board: Position;
};
type Target = number | 'bar' | 'off';
const storageKey = 'matchroom.practice.positions.v1';

function valid(lesson: unknown): lesson is Custom {
  if (!lesson || typeof lesson !== 'object') return false;
  const value = lesson as Partial<Custom>;
  return (
    value.kind === 'checker' &&
    value.id === 'custom' &&
    typeof value.title === 'string' &&
    typeof value.prompt === 'string' &&
    Array.isArray(value.dice) &&
    value.dice.length === 2 &&
    value.dice.every(die => Number.isInteger(die) && die >= 1 && die <= 6) &&
    !!value.board &&
    value.board.off?.player < 15 &&
    value.board.off?.opponent < 15 &&
    validMatch(trainingPosition(value as Custom))
  );
}

function loadPositions(): Custom[] {
  const payload = Settings.get(storageKey);
  if (typeof payload !== 'string') return [];
  try {
    const positions = JSON.parse(payload);
    if (Array.isArray(positions)) return positions.filter(valid);
  } catch {
    // Other training lessons remain available if an edited position is unreadable.
  }
  return [];
}

export function PositionEditor({
  onBack,
  onDrill,
}: {
  onBack(): void;
  onDrill(lesson: Custom): void;
}) {
  const { app } = usePreferences();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const metrics = boardMetrics(
    width - insets.left - insets.right - 32,
    Math.min(height * 0.45, 400),
  );
  const [saved, setSaved] = useState(loadPositions);
  const [board, setBoard] = useState<Position>(startingBoard);
  const [side, setSide] = useState<Side>('player');
  const [target, setTarget] = useState<Target>(1);
  const [title, setTitle] = useState('');
  const [die1, setDie1] = useState<Die>(3);
  const [die2, setDie2] = useState<Die>(1);
  const [notice, setNotice] = useState('');
  const sign = side === 'player' ? 1 : -1;
  const selected =
    typeof target === 'number'
      ? board.points[target - 1] * sign
      : board[target][side];
  const canAdd =
    typeof target === 'number' ? selected >= 0 && selected < 15 : selected < 15;
  const lesson: Custom = {
    kind: 'checker',
    id: 'custom',
    title: title.trim() || 'Practice position',
    prompt:
      'Play your saved position and compare the turn with the offline engine.',
    board,
    dice: [die1, die2],
  };
  const playable = valid(lesson);

  function adjust(delta: number) {
    setNotice('');
    if (typeof target === 'number') {
      const points = [...board.points];
      points[target - 1] += delta * sign;
      setBoard({ ...board, points });
    } else {
      setBoard({
        ...board,
        [target]: { ...board[target], [side]: board[target][side] + delta },
      });
    }
  }

  function save() {
    if (!playable) return;
    const next = [...saved.filter(item => item.title !== lesson.title), lesson];
    Settings.set({ [storageKey]: JSON.stringify(next) });
    setSaved(next);
    setNotice('Position saved on this device.');
  }

  function load(item: Custom) {
    setBoard(item.board);
    setTitle(item.title);
    setDie1(item.dice[0]);
    setDie2(item.dice[1]);
    setNotice('Position loaded into the editor.');
  }

  const text = { color: app.text };
  const muted = { color: app.muted };
  function diceRow(die: Die, update: (value: Die) => void, label: string) {
    return (
      <>
        <Text style={[layout.detail, muted]}>
          {label} · {die}
        </Text>
        <View style={layout.row}>
          {([1, 2, 3, 4, 5, 6] as const).map(value => (
            <JournalButton
              key={value}
              label={String(value)}
              onPress={() => update(value)}
            />
          ))}
        </View>
      </>
    );
  }

  return (
    <JournalPage title="Position editor" onBack={onBack}>
      <ScrollView contentContainerStyle={layout.content}>
        <Text style={[layout.detail, muted]}>
          Select a point, bar or bear-off tray. Add and remove checkers for each
          side until both have 15 in total.
        </Text>
        <Board
          board={board}
          metrics={metrics}
          interactive
          opponentName="Opponent"
          moves={[]}
          selected={target === 'off' ? null : target}
          onPoint={point => setTarget(point)}
        />
        <View style={layout.row}>
          <JournalButton
            label={
              side === 'player'
                ? 'Editing your checkers'
                : 'Editing opponent checkers'
            }
            onPress={() => setSide(side === 'player' ? 'opponent' : 'player')}
          />
          <JournalButton label="Bar" onPress={() => setTarget('bar')} />
          <JournalButton label="Off" onPress={() => setTarget('off')} />
        </View>
        <Text style={[layout.detail, text]}>
          {typeof target === 'number'
            ? `Point ${target}`
            : target === 'bar'
            ? 'Captured on the bar'
            : 'Borne off'}
        </Text>
        <View style={layout.row}>
          <JournalButton
            label="Remove checker"
            disabled={selected <= 0}
            onPress={() => adjust(-1)}
          />
          <JournalButton
            label="Add checker"
            disabled={!canAdd}
            onPress={() => adjust(1)}
          />
        </View>
        {diceRow(die1, setDie1, 'First die')}
        {diceRow(die2, setDie2, 'Second die')}
        <TextInput
          accessibilityLabel="Position name"
          placeholder="Position name"
          placeholderTextColor={app.muted}
          value={title}
          onChangeText={setTitle}
          maxLength={40}
          style={[styles.input, text, { borderColor: app.line }]}
        />
        {!playable && (
          <Text style={[layout.detail, muted]}>
            Both sides need exactly 15 checkers, including those on the bar and
            borne off, with the game still in progress.
          </Text>
        )}
        <View style={layout.row}>
          <JournalButton
            label="Save position"
            disabled={!playable}
            onPress={save}
          />
          <JournalButton
            label="Practice position"
            disabled={!playable}
            onPress={() => onDrill(lesson)}
          />
        </View>
        {!!notice && (
          <Text accessibilityRole="alert" style={[layout.detail, text]}>
            {notice}
          </Text>
        )}
        {saved.map(item => (
          <JournalButton
            key={item.title}
            label={`Load ${item.title}`}
            onPress={() => load(item)}
          />
        ))}
      </ScrollView>
    </JournalPage>
  );
}

const styles = StyleSheet.create({
  input: {
    minHeight: 44,
    borderWidth: 1,
    borderRadius: 8,
    paddingHorizontal: 12,
  },
});
