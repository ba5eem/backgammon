import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
  ScrollView,
  Share,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { type ReviewDecision } from '../../career/decisionQuality';
import { type MatchRecord } from '../../career/progression';
import { replayMatch, type MatchJournal } from '../../game/matchJournal';
import { Board } from '../match/Board';
import { boardMetrics } from '../match/boardLayout';
import { OpponentAvatar } from '../portraits/OpponentAvatar';
import { usePreferences } from '../preferences/PreferencesProvider';
import {
  JournalButton,
  journalLayout as layout,
  JournalPage,
} from './journalLayout';

const speeds = [0.5, 1, 2] as const;
const noReviews: readonly ReviewDecision[] = [];

export function ReplayScreen({
  journal,
  record,
  reviews = noReviews,
  onBack,
}: {
  journal: MatchJournal;
  record?: MatchRecord;
  reviews?: readonly ReviewDecision[];
  onBack: () => void;
}) {
  const { app } = usePreferences();
  const { width, height } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const metrics = boardMetrics(
    width - insets.left - insets.right - 32,
    Math.min(height * 0.58, 500),
  );
  const frames = useMemo(() => replayMatch(journal), [journal]);
  const [step, setStep] = useState(0);
  const [speed, setSpeed] = useState<(typeof speeds)[number]>(1);
  const [playing, setPlaying] = useState(false);
  const lastStep = frames.length - 1;
  const current = frames[Math.min(step, lastStep)];
  const { match } = current;

  const decisions = useMemo(
    () =>
      frames.flatMap((frame, index) => {
        const action = frame.action;
        if (!action) return [];
        const before = frames[index - 1]?.match;
        if (
          action.type === 'offer' ||
          action.type === 'take' ||
          action.type === 'drop'
        ) {
          return [index];
        }
        if (
          action.type === 'game' &&
          action.action.type === 'confirm' &&
          before?.game.phase === 'move' &&
          before.game.side === 'player' &&
          reviews.some(
            review =>
              review.kind === 'checker' &&
              review.gameNumber === before.gameNumber &&
              review.turn === before.game.turn,
          )
        ) {
          return [index];
        }
        return [];
      }),
    [frames, reviews],
  );
  const nextDecision = decisions.find(index => index > step);

  useEffect(() => {
    if (!playing || step >= lastStep) return;
    const timer = setTimeout(() => {
      setStep(step + 1);
      if (step + 1 === lastStep) setPlaying(false);
    }, 720 / speed);
    return () => clearTimeout(timer);
  }, [lastStep, playing, speed, step]);

  function seek(index: number) {
    setPlaying(false);
    setStep(index);
  }

  function play() {
    if (playing) {
      setPlaying(false);
    } else {
      if (step === lastStep) setStep(0);
      setPlaying(true);
    }
  }

  function shareReplay() {
    const message = JSON.stringify({
      format: 'matchroom-replay',
      version: 1,
      journal,
      record,
      reviews,
    });
    Share.share({ message }).catch(() => {
      Alert.alert(
        'Could not export replay',
        'Your original match is still saved.',
      );
    });
  }

  return (
    <JournalPage title="Match replay" onBack={onBack}>
      <ScrollView contentContainerStyle={layout.content}>
        <View
          style={[
            layout.panel,
            { backgroundColor: app.panel, borderColor: app.line },
          ]}
        >
          <View style={layout.row}>
            <OpponentAvatar opponentId={journal.initial.profileId} size={30} />
            <Text
              accessibilityRole="header"
              style={[layout.title, { color: app.text }]}
            >
              You vs {journal.opponent.name}
            </Text>
          </View>
          <Text style={[layout.detail, { color: app.muted }]}>
            Game {match.gameNumber} · To {match.target} · {match.score.player}–
            {match.score.opponent} · Cube {match.cube.value}
          </Text>
          {!journal.complete && (
            <Text style={[layout.detail, { color: app.muted }]}>
              This replay begins at the first recorded position.
            </Text>
          )}
        </View>
        <Board
          board={match.game.board}
          metrics={metrics}
          interactive={false}
          opponentName={journal.opponent.name}
          moves={[]}
          selected={null}
          onPoint={() => {}}
        />
        <View
          style={[
            layout.panel,
            { backgroundColor: app.panel, borderColor: app.line },
          ]}
        >
          <Text
            testID="replay-step"
            style={[layout.title, { color: app.text }]}
          >
            {current.label}
          </Text>
          <Text style={[layout.detail, layout.count, { color: app.muted }]}>
            Step {step} of {lastStep}
            {current.automation === 'assisted'
              ? ' · Assisted play'
              : current.automation === 'guaranteed'
              ? ' · Guaranteed finish'
              : ''}
          </Text>
          <View style={layout.row}>
            <JournalButton
              label="First"
              disabled={step === 0}
              onPress={() => seek(0)}
            />
            <JournalButton
              label="Previous"
              disabled={step === 0}
              onPress={() => seek(step - 1)}
              testID="replay-prev"
            />
            <JournalButton
              label={playing ? 'Pause' : 'Play'}
              disabled={lastStep === 0}
              onPress={play}
              active={playing}
            />
            <JournalButton
              label="Next"
              disabled={step === lastStep}
              onPress={() => seek(step + 1)}
              testID="replay-next"
            />
          </View>
          <View style={layout.row}>
            {speeds.map(rate => (
              <JournalButton
                key={rate}
                label={`${rate}× speed`}
                active={speed === rate}
                onPress={() => setSpeed(rate)}
              />
            ))}
          </View>
          <View style={layout.row}>
            <JournalButton
              label="Next decision"
              disabled={nextDecision === undefined}
              onPress={() => seek(nextDecision ?? step)}
            />
            <JournalButton label="Export replay" onPress={shareReplay} />
          </View>
        </View>
      </ScrollView>
    </JournalPage>
  );
}
