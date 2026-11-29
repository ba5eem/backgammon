import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  analyzeDecision,
  type ReviewDecision,
} from '../../career/decisionQuality';
import { applyMatch, type MatchAction } from '../../game/match';
import { legalTurns, type MoveSource } from '../../game/rules';
import { legalContinuations } from '../../game/state';
import {
  trainingLessons,
  trainingPosition,
  type Lesson,
} from '../../game/trainingLessons';
import { chooseOpponentTurn } from '../../opponents/baseline';
import {
  JournalButton,
  journalLayout as layout,
  JournalPage,
} from '../journal/journalLayout';
import { Board } from '../match/Board';
import { boardMetrics } from '../match/boardLayout';
import { usePreferences } from '../preferences/PreferencesProvider';
import { PositionEditor } from './PositionEditor';

const confirm: MatchAction = { type: 'game', action: { type: 'confirm' } };

export function TrainingScreen({ onBack, initialLessonId }: { onBack: () => void; initialLessonId?: Lesson['id'] }) {
  const [lesson, setLesson] = useState(() => trainingLessons.find(item => item.id === initialLessonId));
  const [editing, setEditing] = useState(false);
  const { app } = usePreferences();
  if (lesson)
    return (
      <Drill
        key={lesson.id}
        lesson={lesson}
        onBack={initialLessonId ? onBack : () => setLesson(undefined)}
      />
    );
  if (editing)
    return (
      <PositionEditor onBack={() => setEditing(false)} onDrill={setLesson} />
    );

  return (
    <JournalPage title="Training" onBack={onBack}>
      <ScrollView contentContainerStyle={layout.content}>
        <Text style={[layout.detail, { color: app.muted }]}>
          Play a fixed checker or cube position and review it with the offline
          engine. Training has no effect on Career.
        </Text>
        <JournalButton
          label="Position editor"
          onPress={() => setEditing(true)}
        />
        {trainingLessons.map(item => (
          <View
            key={item.id}
            style={[
              layout.panel,
              { backgroundColor: app.panel, borderColor: app.line },
            ]}
          >
            <Text
              accessibilityRole="header"
              style={[layout.title, { color: app.text }]}
            >
              {item.title}
            </Text>
            <Text style={[layout.detail, { color: app.muted }]}>
              {item.prompt}
            </Text>
            <JournalButton
              label={
                item.kind === 'checker'
                  ? 'Practice checker play'
                  : 'Practice cube play'
              }
              onPress={() => setLesson(item)}
            />
          </View>
        ))}
      </ScrollView>
    </JournalPage>
  );
}

function Drill({ lesson, onBack }: { lesson: Lesson; onBack: () => void }) {
  const { app } = usePreferences();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const metrics = boardMetrics(
    width - insets.left - insets.right - 32,
    Math.min(height * 0.55, 480),
  );
  const [initial] = useState(() => trainingPosition(lesson));
  const [match, setMatch] = useState(initial);
  const [source, setSource] = useState<MoveSource | null>(null);
  const [busy, setBusy] = useState(false);
  const working = useRef(false);
  const [complete, setComplete] = useState(false);
  const [review, setReview] = useState<ReviewDecision>();
  const [hint, setHint] = useState('');
  const [alternative, setAlternative] = useState(false);
  const moves =
    !complete && lesson.kind === 'checker'
      ? legalContinuations(match.game)
      : [];
  const selected = moves[0]?.from === 'bar' ? 'bar' : source;
  const candidate =
    review?.alternative &&
    initial.game.phase === 'move' &&
    review.alternative !== review.action
      ? legalTurns(initial.game.board, 'player', initial.game.dice).find(
          turn =>
            turn.steps.map(step => `${step.from}/${step.to}`).join(' ') ===
            review.alternative,
        )
      : undefined;
  const board = alternative && candidate ? candidate.board : match.game.board;

  function move(point: MoveSource | 'off') {
    if (complete || busy) return;
    if (
      selected !== null &&
      point !== 'bar' &&
      moves.some(option => option.from === selected && option.to === point)
    ) {
      setMatch(
        applyMatch(match, {
          type: 'game',
          action: { type: 'move', from: selected, to: point },
        }),
      );
      setSource(null);
    } else if (point !== 'off' && moves.some(option => option.from === point)) {
      setSource(point === selected ? null : point);
    } else {
      setSource(null);
    }
  }

  async function showHint() {
    if (working.current || initial.game.phase !== 'move') return;
    working.current = true;
    setBusy(true);
    try {
      const suggestion = await chooseOpponentTurn(initial.game, initial);
      setHint(
        suggestion.fallback
          ? 'An engine suggestion is unavailable for this position.'
          : suggestion.steps.length
          ? `Suggested turn: ${suggestion.steps
              .map(step => `${step.from}/${step.to}`)
              .join(' ')}.`
          : 'There is no legal move for this roll.',
      );
    } finally {
      working.current = false;
      setBusy(false);
    }
  }

  async function finish(action: MatchAction) {
    const next = applyMatch(match, action);
    if (next === match || working.current || complete) return;
    working.current = true;
    setMatch(next);
    setComplete(true);
    setBusy(true);
    try {
      setReview(await analyzeDecision(match, action, next));
    } finally {
      working.current = false;
      setBusy(false);
    }
  }

  function retry() {
    setMatch(initial);
    setSource(null);
    setComplete(false);
    setReview(undefined);
    setHint('');
    setAlternative(false);
  }

  const panel = [
    layout.panel,
    { backgroundColor: app.panel, borderColor: app.line },
  ];
  const detail = [layout.detail, { color: app.muted }];
  const hasDraft = match.game.phase === 'move' && match.game.steps.length > 0;
  return (
    <JournalPage title={lesson.title} onBack={onBack}>
      <ScrollView contentContainerStyle={layout.content}>
        <View style={panel}>
          <Text style={detail}>{lesson.prompt}</Text>
          <Text style={[layout.title, { color: app.text }]}>
            {lesson.kind === 'checker'
              ? `Dice ${lesson.dice.join('–')}`
              : `Cube ${initial.cube.value} · Match to ${initial.target}`}
          </Text>
        </View>
        <Board
          board={board}
          metrics={metrics}
          interactive={lesson.kind === 'checker' && !complete && !busy}
          opponentName="Opponent"
          moves={moves}
          selected={selected}
          onPoint={move}
        />
        <View style={panel}>
          {!complete && lesson.kind === 'checker' && (
            <View style={layout.row}>
              <JournalButton
                label="Undo"
                disabled={!hasDraft || busy}
                onPress={() => {
                  setMatch(
                    applyMatch(match, {
                      type: 'game',
                      action: { type: 'undo' },
                    }),
                  );
                  setSource(null);
                }}
              />
              <JournalButton
                label="Hint"
                disabled={hasDraft || busy}
                onPress={showHint}
              />
              <JournalButton
                label="Confirm turn"
                disabled={moves.length > 0 || busy}
                onPress={() => finish(confirm)}
              />
            </View>
          )}
          {!complete && lesson.id === 'offer' && (
            <View style={layout.row}>
              <JournalButton
                label="Double"
                onPress={() => finish({ type: 'offer', side: 'player' })}
              />
              <JournalButton
                label="Roll without doubling"
                onPress={() =>
                  finish({
                    type: 'game',
                    action: { type: 'roll', dice: [3, 2] },
                  })
                }
              />
            </View>
          )}
          {!complete && lesson.id === 'response' && (
            <View style={layout.row}>
              <JournalButton
                label="Take"
                onPress={() => finish({ type: 'take', side: 'player' })}
              />
              <JournalButton
                label="Pass"
                onPress={() => finish({ type: 'drop', side: 'player' })}
              />
            </View>
          )}
          {hint !== '' && !complete && (
            <Text accessibilityRole="alert" style={detail}>
              {hint}
            </Text>
          )}
          {busy && (
            <ActivityIndicator
              color={app.accent}
              accessibilityLabel="Analyzing position"
            />
          )}
          {complete && !busy && (
            <>
              <Text
                accessibilityRole="header"
                style={[layout.title, { color: app.text }]}
              >
                Decision review
              </Text>
              {review ? (
                <>
                  <Text style={detail}>
                    You chose {review.action}. {review.reference} prefers{' '}
                    {review.alternative}.
                  </Text>
                  <Text style={detail}>
                    Estimated equity loss {review.equityLoss.toFixed(3)}
                  </Text>
                </>
              ) : (
                <Text style={detail}>
                  This legal decision has no comparable engine estimate.
                </Text>
              )}
              <View style={layout.row}>
                {candidate && (
                  <JournalButton
                    label={
                      alternative ? 'Show your result' : 'Show suggested result'
                    }
                    onPress={() => setAlternative(!alternative)}
                  />
                )}
                <JournalButton label="Try again" onPress={retry} />
              </View>
            </>
          )}
        </View>
      </ScrollView>
    </JournalPage>
  );
}
