import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Platform,
  Pressable,
  Settings,
  StatusBar,
  StyleSheet,
  Text,
} from 'react-native';
import {
  initialWindowMetrics,
  SafeAreaProvider,
  SafeAreaView,
} from 'react-native-safe-area-context';
import { analyzePreparedDecision } from './src/career/decisionQuality';
import {
  careerStats,
  openSage,
  type CareerMode,
} from './src/career/progression';
import { createMatch, matchWinner, type MatchLength } from './src/game/match';
import { getRosterOpponent } from './src/opponents/roster';
import {
  createCareerStorage,
  readCareerBackup,
  type CareerSnapshot,
} from './src/storage/careerStorage';
import { InvalidMatchSave } from './src/storage/activeMatch';
import {
  pickCareerBackup,
  shareCareerBackup,
} from './src/storage/deviceCareerTransfer';
import { deviceMatchBackend } from './src/storage/deviceMatch';
import { CareerShell } from './src/ui/career/CareerShell';
import { MatchScreen } from './src/ui/match/MatchScreen';
import {
  PreferencesProvider,
  usePreferences,
} from './src/ui/preferences/PreferencesProvider';
import { SettingsScreen } from './src/ui/preferences/SettingsScreen';
import { DiceStatisticsScreen } from './src/ui/journal/DiceStatisticsScreen';
import { ReplayScreen } from './src/ui/journal/ReplayScreen';
import { LocalPlayScreen } from './src/ui/local/LocalPlayScreen';
import { TrainingScreen } from './src/ui/training/TrainingScreen';
import { PlayerInsightsScreen } from './src/ui/career/PlayerInsightsScreen';
import type { Lesson } from './src/game/trainingLessons';
import { TournamentScreen } from './src/ui/career/TournamentScreen';
import {
  createTournament,
  currentTournamentOpponent,
  isTournament,
  type Tournament,
  type TournamentKind,
} from './src/career/tournaments';

type CareerStorage = ReturnType<typeof createCareerStorage>;
const tournamentKey = 'matchroom.tournaments.v1';

function readTournaments(): Tournament[] {
  try {
    const raw = Settings.get(tournamentKey);
    if (typeof raw !== 'string') return [];
    const list: unknown = JSON.parse(raw);
    return Array.isArray(list) ? list.filter(isTournament) : [];
  } catch {
    return [];
  }
}

const deviceCareer = createCareerStorage(deviceMatchBackend, readTournaments);

function startupDetails(cause: unknown): string {
  if (cause instanceof InvalidMatchSave) {
    return 'The saved career format could not be read. Your save has been kept.';
  }
  if (
    cause instanceof Error &&
    'code' in cause &&
    typeof cause.code === 'string' &&
    cause.code.startsWith('MATCH_STORAGE_')
  ) {
    return cause.message;
  }
  return 'Keep your iPhone unlocked and try again. Your save has been kept.';
}

export function Backgammon({
  storage = deviceCareer,
}: {
  storage?: CareerStorage;
}) {
  const { app, scheme, preferences, update } = usePreferences();
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [extra, setExtra] = useState<
    'dice' | 'local' | 'tournaments' | 'training' | 'insights'
  >();
  const [insightLesson, setInsightLesson] = useState<Lesson['id']>();
  const [selectedTournament, setSelectedTournament] = useState<string>();
  const [replayId, setReplayId] = useState<string>();
  const [data, setData] = useState<CareerSnapshot>();
  const [mode, setMode] = useState<CareerMode>();
  const [reviewId, setReviewId] = useState<string>();
  const [error, setError] = useState('');
  const [busy, setBusy] = useState(false);
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [startupError, setStartupError] = useState('');
  const analysis = useRef<CareerSnapshot['jobs'][number] | undefined>(
    undefined,
  );
  const operating = useRef(false);
  const scoped = useMemo(
    () => ({
      career: storage.scope('career'),
      practice: storage.scope('practice'),
    }),
    [storage],
  );

  useEffect(() => {
    let cancelled = false;
    const unsubscribe = storage.subscribe(setData);
    storage.load().then(
      value => {
        if (!cancelled) setData(value);
      },
      (cause: unknown) => {
        if (!cancelled) setStartupError(startupDetails(cause));
      },
    );
    return () => {
      cancelled = true;
      unsubscribe();
    };
  }, [storage, loadAttempt]);

  const completed = data?.history;
  const pending = data?.jobs.find(job =>
    completed?.some(result => result.id === job.matchId),
  );
  useEffect(() => {
    if (mode || !pending || analysis.current === pending) return;
    analysis.current = pending;
    analyzePreparedDecision(pending.decision)
      .catch(() => undefined)
      .then(decision => storage.completeReview(pending, decision))
      .catch(() =>
        setError(
          'Could not save match analysis. Your match result is still saved.',
        ),
      )
      .finally(() => {
        if (analysis.current === pending) analysis.current = undefined;
      });
  }, [mode, pending, storage]);

  async function start(
    targetMode: CareerMode,
    target: MatchLength,
    opponentId: string | undefined,
    strength: number,
    matchId?: string,
    tournamentId?: string,
  ) {
    if (!data || operating.current) return;
    const opponent = getRosterOpponent(opponentId);
    if ((opponentId && !opponent) || (targetMode === 'career' && !opponent)) {
      setError('Choose an available opponent.');
      return;
    }
    const id =
      matchId ?? `match-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const skill = opponent
      ? targetMode === 'career'
        ? opponent.strength
        : Math.max(0, Math.min(1, strength))
      : undefined;
    operating.current = true;
    setBusy(true);
    setError('');
    try {
      const match = createMatch(
        id,
        targetMode === 'career' ? 5 : target,
        opponent?.id,
        skill,
      );
      await storage.start(
        targetMode,
        targetMode === 'practice' && preferences.practiceManualDice
          ? { ...match, manualDice: true }
          : match,
        opponent
          ? {
              id: opponent.id,
              name: opponent.name,
              tier: opponent.tier,
              rating: opponent.rating,
            }
          : openSage,
        tournamentId,
      );
      setReviewId(undefined);
      setMode(targetMode);
    } catch {
      setError(
        'Could not start the match. Resume or resign any active match in this mode.',
      );
    } finally {
      operating.current = false;
      setBusy(false);
    }
  }

  async function resign(targetMode: CareerMode) {
    const match = data?.active[targetMode]?.match;
    if (!match || operating.current) return;
    operating.current = true;
    setBusy(true);
    setError('');
    try {
      await storage.resign(targetMode, match.id, Date.now());
      setReviewId(match.id);
    } catch {
      setError('Could not save the resignation.');
    } finally {
      operating.current = false;
      setBusy(false);
    }
  }

  if (mode) {
    return (
      <MatchScreen
        key={mode}
        practice={mode === 'practice'}
        storage={scoped[mode]}
        onExit={() => {
          setReviewId(undefined);
          setMode(undefined);
        }}
        onReview={id => {
          setReviewId(id);
          setExtra(undefined);
          setMode(undefined);
        }}
      />
    );
  }
  if (!data) {
    return (
      <SafeAreaView
        style={[styles.loading, { backgroundColor: app.background }]}
      >
        <StatusBar
          barStyle={scheme === 'dark' ? 'light-content' : 'dark-content'}
        />
        {startupError ? (
          <>
            <Text
              accessibilityRole="header"
              style={[styles.text, { color: app.text }]}
            >
              Could not open your local career
            </Text>
            <Text
              accessibilityRole="alert"
              style={[styles.text, { color: app.text }]}
            >
              {startupError}
            </Text>
            <Pressable
              testID="retry-career-load"
              accessibilityRole="button"
              onPress={() => {
                setStartupError('');
                setLoadAttempt(attempt => attempt + 1);
              }}
            >
              <Text style={[styles.retry, { color: app.accent }]}>Retry</Text>
            </Pressable>
          </>
        ) : (
          <ActivityIndicator
            color={app.accent}
            accessibilityLabel="Opening local career"
          />
        )}
      </SafeAreaView>
    );
  }

  const { tournaments } = data;

  if (extra === 'dice') {
    return (
      <DiceStatisticsScreen
        journals={data.journals}
        onBack={() => setExtra(undefined)}
      />
    );
  }
  if (extra === 'local') {
    return <LocalPlayScreen onBack={() => setExtra(undefined)} />;
  }
  if (extra === 'insights') {
    return <PlayerInsightsScreen
      snapshot={data}
      onBack={() => setExtra(undefined)}
      onReview={id => {
        setReviewId(id);
        setExtra(undefined);
      }}
      onPractice={id => {
        setInsightLesson(id);
        setExtra('training');
      }}
    />;
  }
  if (extra === 'training') {
    return <TrainingScreen initialLessonId={insightLesson} onBack={() => {
      setExtra(insightLesson ? 'insights' : undefined);
      setInsightLesson(undefined);
    }} />;
  }
  if (extra === 'tournaments') {
    async function enter(kind: TournamentKind) {
      if (operating.current) return;
      const now = Date.now();
      operating.current = true;
      setBusy(true);
      setError('');
      try {
        await storage.updateTournaments(current => [
          ...current,
          createTournament(kind, `tournament-${now}-${current.length}`, now),
        ]);
      } catch {
        setError('Could not save the tournament.');
      } finally {
        operating.current = false;
        setBusy(false);
      }
    }
    function play(id: string) {
      if (operating.current) return;
      const tournament = tournaments.find(entry => entry.id === id);
      const opponent = tournament && currentTournamentOpponent(tournament);
      if (!tournament || !opponent) return;
      setSelectedTournament(id);
      const active = availableMatch('career');
      if (active && active.id === tournament.currentMatchId) {
        setMode('career');
      } else if (active) {
        setError(
          'Resume or resign your active Career match before starting this round.',
        );
        setExtra(undefined);
      } else {
        const pendingId =
          tournament.currentMatchId ??
          `${tournament.id}-round-${tournament.rounds.length}`;
        start('career', 5, opponent.id, opponent.strength, pendingId, id);
      }
    }
    return (
      <TournamentScreen
        tournaments={tournaments}
        initialTournamentId={selectedTournament}
        onBack={() => setExtra(undefined)}
        onCreate={enter}
        onPlay={play}
        busy={busy}
        error={error || undefined}
      />
    );
  }
  if (replayId && data.journals[replayId]) {
    return (
      <ReplayScreen
        journal={data.journals[replayId]}
        record={data.history.find(record => record.id === replayId)}
        reviews={data.reviews[replayId]}
        onBack={() => setReplayId(undefined)}
      />
    );
  }
  if (settingsOpen) {
    return (
      <SettingsScreen
        onBack={() => setSettingsOpen(false)}
        onDice={() => setExtra('dice')}
        onLocal={() => setExtra('local')}
        onTraining={() => setExtra('training')}
        exportData={() => JSON.stringify(data, null, 2)}
        onExportBackup={async () =>
          shareCareerBackup(await storage.exportBackup())
        }
        onPickBackup={async () => {
          const payload = await pickCareerBackup();
          if (payload === null) return null;
          const snapshot = readCareerBackup(payload);
          const career = snapshot.history.filter(
            record => record.mode === 'career',
          );
          const practices = snapshot.history.length - career.length;
          return {
            summary: `Rating ${careerStats(career).rating} · ${
              career.length
            } Career played · ${practices} Practice played · ${
              snapshot.tournaments.length
            } tournaments`,
            restore: async () => {
              await storage.restoreBackup(payload);
              setReviewId(undefined);
              setSelectedTournament(undefined);
              if (storage === deviceCareer)
                Settings.set({ [tournamentKey]: '[]' });
            },
          };
        }}
        onDataAction={async action => {
          if (action === 'discard-practice') await storage.discardPractice();
          else {
            await storage.resetMode(action);
            if (action === 'career') {
              setSelectedTournament(undefined);
              if (storage === deviceCareer)
                Settings.set({ [tournamentKey]: '[]' });
            }
          }
          setReviewId(undefined);
        }}
        diagnostic={() => `System: iOS ${Platform.Version}`}
      />
    );
  }

  function availableMatch(targetMode: CareerMode) {
    const match = data?.active[targetMode]?.match;
    return match && !matchWinner(match) ? match : null;
  }

  return (
    <CareerShell
      key={reviewId ?? 'dashboard'}
      initialPage={reviewId ? 'history' : 'home'}
      initialMatchId={reviewId}
      active={{
        career: availableMatch('career'),
        practice: availableMatch('practice'),
      }}
      history={data.history}
      journals={data.journals}
      tournaments={tournaments}
      reviews={data.reviews}
      pendingReviewIds={data.jobs.map(job => job.matchId)}
      onResume={targetMode => {
        setReviewId(undefined);
        setError('');
        setMode(targetMode);
      }}
      onStart={start}
      onResign={resign}
      onOpenSettings={() => setSettingsOpen(true)}
      onOpenTournaments={() => setExtra('tournaments')}
      onOpenDice={() => setExtra('dice')}
      onOpenInsights={() => setExtra('insights')}
      onOpenReplay={id => {
        setReviewId(id);
        setReplayId(id);
      }}
      replayMatchIds={Object.keys(data.journals)}
      favoriteIds={preferences.favoriteIds}
      onToggleFavorite={id =>
        update({
          favoriteIds: preferences.favoriteIds.includes(id)
            ? preferences.favoriteIds.filter(favorite => favorite !== id)
            : [...preferences.favoriteIds, id],
        })
      }
      error={error || undefined}
      busy={busy}
    />
  );
}

export default function App() {
  return (
    <SafeAreaProvider initialMetrics={initialWindowMetrics}>
      <PreferencesProvider>
        <Backgammon />
      </PreferencesProvider>
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  loading: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: 14,
    paddingHorizontal: 24,
  },
  text: { fontSize: 15, textAlign: 'center' },
  retry: { fontSize: 16, padding: 14 },
});
