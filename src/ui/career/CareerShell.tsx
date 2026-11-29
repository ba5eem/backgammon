import React, { useMemo, useState } from 'react';
import {
  Alert,
  FlatList,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { type ReviewDecision } from '../../career/decisionQuality';
import { type CareerMode, type MatchRecord } from '../../career/progression';
import {
  careerProgress,
  dailyOpponent,
  gameBreakdown,
  recommendOpponents,
} from '../../career/progress';
import { type MatchLength, type MatchState } from '../../game/match';
import { type MatchJournal } from '../../game/matchJournal';
import { type Tournament } from '../../career/tournaments';
import {
  getRosterOpponent,
  roster,
  tierNames,
  type RosterOpponent,
} from '../../opponents/roster';
import { usePreferences } from '../preferences/PreferencesProvider';
import { type Palette } from '../preferences/preferences';
import { Action, Metric, useUi } from './components';
import {
  DecisionQuality,
  MatchReview,
  QualityTrend,
  RatingSummary,
  RatingTrend,
} from './MatchInsights';
import {
  CareerMilestones,
  CollectionProgress,
  GameResults,
  RankBadge,
  RankLadder,
  Rivals,
  type CareerProgressData,
} from './CareerProgress';
import {
  OpponentLibrary,
  OpponentSetup,
  type LibraryFilters,
} from './OpponentLibrary';

import { PlayerAvatar } from '../portraits/PlayerAvatar';
import { OpponentAvatar } from '../portraits/OpponentAvatar';
import { PrivacyNotice } from './PrivacyNotice';

const tabs = [
  ['home', 'Home'],
  ['opponents', 'Opponents'],
  ['stats', 'Stats'],
  ['history', 'History'],
] as const;
const modes = ['career', 'practice'] as const;
type Page = (typeof tabs)[number][0] | 'career-record' | 'rivalries';

export type CareerShellProps = {
  active: Record<CareerMode, MatchState | null>;
  history: MatchRecord[];
  reviews: Record<string, ReviewDecision[]>;
  pendingReviewIds?: readonly string[];
  onResume: (mode: CareerMode) => void;
  onStart: (
    mode: CareerMode,
    target: MatchLength,
    opponentId: string | undefined,
    strength: number,
  ) => void;
  onResign: (mode: CareerMode) => void;
  error?: string;
  busy?: boolean;
  initialPage?: Page;
  initialMatchId?: string;
  favoriteIds?: readonly string[];
  onToggleFavorite?: (opponentId: string) => void;
  onOpenSettings?: () => void;
  onOpenTournaments?: () => void;
  onOpenReplay?: (id: string) => void;
  replayMatchIds?: readonly string[];
  onOpenDice?: () => void;
  onOpenInsights?: () => void;
  journals?: Readonly<Record<string, MatchJournal>>;
  tournaments?: readonly Tournament[];
};

const emptyFavorites: readonly string[] = [];
const noJournals: Readonly<Record<string, MatchJournal>> = {};
const noTournaments: readonly Tournament[] = [];

function modeLabel(mode: CareerMode) {
  return mode === 'career' ? 'Career' : 'Practice';
}

function Home({
  active,
  progress,
  recent,
  quick,
  challenge,
  daily,
  busy,
  onResume,
  onResign,
  onChallenge,
  onLibrary,
  onReview,
  onCareerRecord,
  onRivalries,
  onStats,
  onHistory,
  onOpenInsights,
  onOpenTournaments,
}: Pick<CareerShellProps, 'active' | 'busy' | 'onResume' | 'onResign'> & {
  progress: CareerProgressData;
  recent: MatchRecord[];
  quick: RosterOpponent;
  challenge?: RosterOpponent;
  daily: RosterOpponent;
  onChallenge: (opponent: RosterOpponent) => void;
  onLibrary: () => void;
  onReview: (matchId: string) => void;
  onCareerRecord: () => void;
  onRivalries: () => void;
  onStats: () => void;
  onOpenInsights?: () => void;
  onHistory: () => void;
  onOpenTournaments?: () => void;
}) {
  const {
    preferences: { playerPicture },
  } = usePreferences();
  const ui = useUi();
  const s = useStyles();
  const saved = modes.filter(mode => Boolean(active[mode]));
  const latestRating = progress.rated.at(-1);
  const ratingChange =
    latestRating?.ratingAfter !== undefined &&
    latestRating.ratingBefore !== undefined
      ? latestRating.ratingAfter - latestRating.ratingBefore
      : undefined;
  return (
    <View style={ui.stack}>
      {saved.length > 0 && (
        <View style={ui.panel}>
          <Text accessibilityRole="header" style={ui.title}>
            Continue playing
          </Text>
          {saved.map((mode, index) => {
            const match = active[mode];
            if (!match) return null;
            const name =
              getRosterOpponent(match.profileId)?.name ?? 'Open Sage';
            return (
              <View key={mode} style={ui.stack}>
                <View style={s.savedRow}>
                  <OpponentAvatar opponentId={match.profileId} size={32} />
                  <View style={ui.stretch}>
                    <Text style={ui.body}>
                      {modeLabel(mode)} · {name}
                    </Text>
                    <Text style={ui.tag}>
                      {match.score.player}–{match.score.opponent} · Game{' '}
                      {match.gameNumber} · To {match.target}
                    </Text>
                  </View>
                </View>
                <View style={s.savedRow}>
                  <View style={ui.stretch}>
                    <Action
                      label={`Resume ${mode}`}
                      testID={`resume-${mode}`}
                      onPress={() => onResume(mode)}
                      disabled={busy}
                      secondary={index > 0}
                    />
                  </View>
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`Resign ${mode} match`}
                    testID={`resign-${mode}`}
                    disabled={busy}
                    style={s.inlineAction}
                    onPress={() => {
                      Alert.alert(
                        `Resign ${mode} match?`,
                        mode === 'career'
                          ? 'This records a loss and updates your career rating.'
                          : 'This records a practice loss in your history.',
                        [
                          { text: 'Keep playing', style: 'cancel' },
                          {
                            text: 'Resign',
                            style: 'destructive',
                            onPress: () => onResign(mode),
                          },
                        ],
                      );
                    }}
                  >
                    <Text style={ui.muted}>Resign</Text>
                  </Pressable>
                </View>
              </View>
            );
          })}
        </View>
      )}
      <View style={[ui.panel, s.progress]}>
        <View style={[ui.row, ui.between]}>
          <Text accessibilityRole="header" style={ui.title}>
            Career progress
          </Text>
          <PlayerAvatar picture={playerPicture} size={32} />
        </View>
        <View style={[ui.row, ui.between]}>
          <Text style={s.bigRating}>{progress.rating}</Text>
          <RankBadge rating={progress.rating} />
        </View>
        <Text style={ui.muted}>
          Local career rating
          {ratingChange === undefined
            ? ''
            : ` · ${ratingChange >= 0 ? '+' : ''}${ratingChange} last match`}
        </Text>
        <RatingTrend values={progress.ratings} />
        <View style={[ui.row, s.progressMetrics]}>
          <Metric label="Peak" value={progress.peak} />
          <Metric
            label="Career record"
            value={`${progress.wins}–${progress.losses}`}
          />
          <Metric
            label="Roster defeated"
            value={`${progress.defeated}/${roster.length}`}
          />
        </View>
      </View>
      <View style={ui.panel}>
        <Text accessibilityRole="header" style={ui.title}>
          Play a match
        </Text>
        <View style={ui.row}>
          <OpponentAvatar opponentId={quick.id} size={32} />
          <Text style={ui.body}>
            {quick.name} · {tierNames[quick.tier]}
          </Text>
        </View>
        <Text style={ui.muted}>Near your current rating</Text>
        <Action
          label="Quick Match"
          testID="quick-match"
          onPress={() => onChallenge(quick)}
          disabled={busy}
          secondary={saved.length > 0}
        />
        {challenge && (
          <Action
            label={`Challenge ${challenge.name}`}
            testID="next-challenge"
            onPress={() => onChallenge(challenge)}
            disabled={busy}
            secondary
          />
        )}
        <Action
          label="Browse opponents"
          testID="browse-opponents"
          onPress={onLibrary}
          secondary
        />
      </View>
      <View style={ui.panel}>
        <Text accessibilityRole="header" style={ui.title}>
          Today’s opponent
        </Text>
        <View style={ui.row}>
          <OpponentAvatar opponentId={daily.id} size={32} />
          <Text style={ui.body}>
            {daily.name} · {tierNames[daily.tier]}
          </Text>
        </View>
        <Text style={ui.muted}>{daily.description}</Text>
        <Action
          label={`Play ${daily.name}`}
          testID="daily-challenge"
          onPress={() => onChallenge(daily)}
          disabled={busy}
          secondary
        />
      </View>
      <View style={ui.panel}>
        <Text accessibilityRole="header" style={ui.title}>
          Your Career
        </Text>
        {progress.achievements.at(-1) && (
          <Text style={ui.muted}>
            Latest achievement · {progress.achievements.at(-1)?.name}
          </Text>
        )}
        {progress.tournamentWins > 0 && (
          <Text style={ui.muted}>
            Tournament trophies · {progress.tournamentWins}
          </Text>
        )}
        <View style={s.links}>
          <Action
            label="Collection & milestones"
            testID="career-record"
            onPress={onCareerRecord}
            secondary
          />
          <Action
            label="Rivalries"
            testID="career-rivalries"
            onPress={onRivalries}
            secondary
          />
          {onOpenTournaments && (
            <Action
              label="Tournaments"
              testID="career-tournaments"
              onPress={onOpenTournaments}
              secondary
            />
          )}
          <Action label="Statistics" onPress={onStats} secondary />
          {onOpenInsights && <Action label="Insights" testID="open-insights" onPress={onOpenInsights} secondary />}
          <Action label="Match history" onPress={onHistory} secondary />
        </View>
      </View>
      {recent.length > 0 && (
        <View style={ui.panel}>
          <Text accessibilityRole="header" style={ui.title}>
            Recent results
          </Text>
          {recent.map((match, index) => (
            <Pressable
              key={match.id}
              accessibilityRole="button"
              accessibilityLabel={`${match.opponentName}, ${
                match.winner === 'player' ? 'win' : 'loss'
              }. Review match.`}
              testID={
                index === 0 ? 'review-last-match' : `review-recent-${match.id}`
              }
              style={({ pressed }) => [s.recentRow, pressed && s.dimmed]}
              onPress={() => onReview(match.id)}
            >
              <OpponentAvatar opponentId={match.opponentId} size={34} />
              <View style={ui.stretch}>
                <Text style={ui.body}>{match.opponentName}</Text>
                <Text style={ui.tag}>
                  {modeLabel(match.mode)} ·{' '}
                  {match.winner === 'player' ? 'Win' : 'Loss'}
                </Text>
              </View>
              <Text style={ui.number}>
                {match.score.player}–{match.score.opponent}
              </Text>
            </Pressable>
          ))}
        </View>
      )}
    </View>
  );
}

function History({
  records,
  onReview,
}: {
  records: MatchRecord[];
  onReview: (matchId: string) => void;
}) {
  const ui = useUi();
  const s = useStyles();
  return (
    <FlatList
      data={records}
      keyExtractor={record => record.id}
      contentContainerStyle={[s.page, ui.stack]}
      ListHeaderComponent={
        <Text style={ui.heading} accessibilityRole="header">
          Match history
        </Text>
      }
      ListEmptyComponent={
        <Text style={ui.muted}>Complete a match to see it here.</Text>
      }
      renderItem={({ item: match }) => (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${match.opponentName}, ${
            match.winner === 'player' ? 'win' : 'loss'
          }, ${modeLabel(match.mode)}. Open match review.`}
          testID={`match-review-${match.id}`}
          style={({ pressed }) => [ui.panel, s.historyRow, pressed && s.dimmed]}
          onPress={() => onReview(match.id)}
        >
          <OpponentAvatar opponentId={match.opponentId} size={36} />
          <View style={ui.stretch}>
            <Text style={ui.title}>{match.opponentName}</Text>
            <Text style={ui.muted}>
              {modeLabel(match.mode)} ·{' '}
              {match.endedAt
                ? new Date(match.endedAt).toLocaleDateString()
                : 'Earlier match'}
            </Text>
            {match.resigned && <Text style={ui.tag}>Resigned</Text>}
          </View>
          <View style={s.summary}>
            <Text
              style={match.winner === 'player' ? [ui.body, ui.accent] : ui.body}
            >
              {match.winner === 'player' ? 'Won' : 'Lost'}
            </Text>
            <Text style={ui.number}>
              {match.score.player}–{match.score.opponent}
            </Text>
          </View>
        </Pressable>
      )}
    />
  );
}

export function CareerShell({
  active,
  history,
  reviews,
  pendingReviewIds = [],
  onResume,
  onStart,
  onResign,
  error,
  busy,
  initialPage = 'home',
  initialMatchId,
  favoriteIds = emptyFavorites,
  onToggleFavorite,
  onOpenSettings,
  onOpenTournaments,
  onOpenReplay,
  replayMatchIds = [],
  onOpenDice,
  onOpenInsights,
  journals = noJournals,
  tournaments = noTournaments,
}: CareerShellProps) {
  const ui = useUi();
  const s = useStyles();
  const { scheme, preferences } = usePreferences();
  const [page, setPage] = useState<Page>(
    initialMatchId ? 'history' : initialPage,
  );
  const [reviewId, setReviewId] = useState(initialMatchId);
  const [selected, setSelected] = useState<RosterOpponent | null | undefined>();
  const [mode, setMode] = useState<CareerMode>('career');
  const [length, setLength] = useState<MatchLength>(5);
  const [strength, setStrength] = useState(0.55);
  const [filters, setFilters] = useState<LibraryFilters>({ query: '' });
  const records = useMemo(
    () => [...history].sort((a, b) => b.endedAt - a.endedAt),
    [history],
  );
  const progress = useMemo(
    () =>
      careerProgress(history, {
        journals,
        reviews,
        pendingReviewIds,
        tournaments,
      }),
    [history, journals, reviews, pendingReviewIds, tournaments],
  );
  const recommendations = useMemo(
    () => recommendOpponents(progress.rating, progress.byOpponent),
    [progress],
  );
  const now = new Date();
  const today = dailyOpponent(
    `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(
      2,
      '0',
    )}-${String(now.getDate()).padStart(2, '0')}`,
  );
  const reviewMatch = records.find(record => record.id === reviewId);
  const recentCareer = progress.rated.slice(-10);
  const rolling = recentCareer.flatMap(match => reviews[match.id] ?? []);
  const qualitySample = progress.rated
    .filter(
      match =>
        !pendingReviewIds.includes(match.id) && reviews[match.id]?.length,
    )
    .slice(-10);
  const middle = Math.floor(qualitySample.length / 2);
  const priorQuality = qualitySample
    .slice(0, middle)
    .flatMap(match => reviews[match.id]);
  const recentQuality = qualitySample
    .slice(middle)
    .flatMap(match => reviews[match.id]);
  const practice = useMemo(
    () => records.filter(record => record.mode === 'practice'),
    [records],
  );
  const careerGames = useMemo(
    () => gameBreakdown(progress.rated, journals),
    [progress.rated, journals],
  );
  const practiceGames = useMemo(
    () => gameBreakdown(practice, journals),
    [practice, journals],
  );

  function go(nextPage: Page) {
    setSelected(undefined);
    setReviewId(undefined);
    setPage(nextPage);
  }

  function setup(
    opponent: RosterOpponent | undefined,
    selectedMode?: CareerMode,
    prior?: Pick<MatchState, 'target' | 'strength'>,
  ) {
    setPage('opponents');
    setReviewId(undefined);
    setSelected(opponent ?? null);
    setMode(opponent ? selectedMode ?? 'career' : 'practice');
    setLength(prior?.target ?? 5);
    setStrength(prior?.strength ?? opponent?.strength ?? 1);
  }

  function openReview(matchId: string) {
    setPage('history');
    setReviewId(matchId);
  }

  return (
    <SafeAreaView style={s.safe}>
      <StatusBar
        barStyle={scheme === 'dark' ? 'light-content' : 'dark-content'}
      />
      <View style={s.frame}>
        <View style={s.brand}>
          <Text accessibilityRole="header" style={s.brandText}>
            Backgammon
          </Text>
          <PrivacyNotice />
          {onOpenSettings && (
            <Action
              label="Settings"
              testID="open-settings"
              onPress={onOpenSettings}
              secondary
            />
          )}
        </View>
        {error ? (
          <Text accessibilityRole="alert" style={s.error}>
            {error}
          </Text>
        ) : null}
        {page === 'opponents' && selected === undefined ? (
          <OpponentLibrary
            series={progress.byOpponent}
            favoriteIds={favoriteIds}
            filters={filters}
            guidedTier={recommendations.quick.tier}
            showAllByDefault={preferences.showAllOpponents}
            setFilters={setFilters}
            onSelect={setup}
          />
        ) : page === 'history' && !reviewMatch ? (
          <History records={records} onReview={openReview} />
        ) : (
          <ScrollView
            key={`${page}-${reviewId ?? ''}-${
              selected?.id ?? (selected === null ? 'open-sage' : '')
            }`}
            contentContainerStyle={s.page}
          >
            {page === 'home' && (
              <Home
                active={active}
                progress={progress}
                recent={records.slice(0, 3)}
                quick={recommendations.quick}
                challenge={recommendations.challenge}
                daily={today}
                busy={busy}
                onResume={onResume}
                onResign={onResign}
                onLibrary={() => go('opponents')}
                onChallenge={setup}
                onReview={openReview}
                onCareerRecord={() => go('career-record')}
                onRivalries={() => go('rivalries')}
                onStats={() => go('stats')}
                onOpenInsights={onOpenInsights}
                onHistory={() => go('history')}
                onOpenTournaments={onOpenTournaments}
              />
            )}
            {page === 'career-record' && (
              <View style={ui.stack}>
                <Action label="← Home" onPress={() => go('home')} secondary />
                <CollectionProgress data={progress} />
                <CareerMilestones data={progress} />
              </View>
            )}
            {page === 'rivalries' && (
              <View style={ui.stack}>
                <Action label="← Home" onPress={() => go('home')} secondary />
                <Rivals records={recommendations.rivals} onRematch={setup} />
              </View>
            )}
            {page === 'opponents' && (
              <OpponentSetup
                opponent={selected ?? undefined}
                record={
                  selected ? progress.byOpponent.get(selected.id) : undefined
                }
                favorite={Boolean(
                  selected && favoriteIds.includes(selected.id),
                )}
                onToggleFavorite={
                  selected && onToggleFavorite
                    ? () => onToggleFavorite(selected.id)
                    : undefined
                }
                active={active}
                busy={busy}
                mode={mode}
                setMode={setMode}
                length={length}
                setLength={setLength}
                strength={strength}
                setStrength={setStrength}
                onResume={onResume}
                onStart={onStart}
                onBack={() => setSelected(undefined)}
              />
            )}
            {page === 'stats' && (
              <View style={ui.stack}>
                <Text accessibilityRole="header" style={ui.heading}>
                  Your stats
                </Text>
                {onOpenInsights && <Action label="Insights" testID="stats-insights" onPress={onOpenInsights} secondary />}
                <RatingSummary
                  rating={progress.rating}
                  peak={progress.peak}
                  values={progress.ratings}
                />
                <RankLadder rating={progress.rating} />
                <View style={ui.panel}>
                  <Text accessibilityRole="header" style={ui.title}>
                    Rated Career
                  </Text>
                  <View style={ui.row}>
                    <Metric label="Matches" value={progress.matches} />
                    <Metric label="Games" value={progress.games} />
                    <Metric
                      label="Win rate"
                      value={
                        progress.matches
                          ? `${Math.round(
                              (100 * progress.wins) / progress.matches,
                            )}%`
                          : '—'
                      }
                    />
                  </View>
                  <View style={ui.row}>
                    <Metric label="Wins" value={progress.wins} />
                    <Metric label="Losses" value={progress.losses} />
                    <Metric
                      label="Current winning streak"
                      value={progress.winStreak}
                    />
                  </View>
                </View>
                <View style={ui.panel}>
                  <Text accessibilityRole="header" style={ui.title}>
                    Practice
                  </Text>
                  <View style={ui.row}>
                    <Metric label="Matches" value={practice.length} />
                    <Metric
                      label="Games"
                      value={practice.reduce(
                        (count, match) => count + match.games,
                        0,
                      )}
                    />
                    <Metric
                      label="Wins"
                      value={
                        practice.filter(match => match.winner === 'player')
                          .length
                      }
                    />
                  </View>
                </View>
                <Text style={ui.tag}>Last 10 completed Career matches</Text>
                <DecisionQuality
                  decisions={rolling}
                  pending={recentCareer.some(match =>
                    pendingReviewIds.includes(match.id),
                  )}
                />
                <QualityTrend prior={priorQuality} recent={recentQuality} />
                <GameResults label="Career game results" data={careerGames} />
                <GameResults
                  label="Practice game results"
                  data={practiceGames}
                />
                {onOpenDice && (
                  <Action
                    label="Dice statistics"
                    testID="open-dice-stats"
                    onPress={onOpenDice}
                    secondary
                  />
                )}
                {records[0] && (
                  <Action
                    label="Review last match"
                    secondary
                    onPress={() => openReview(records[0].id)}
                  />
                )}
              </View>
            )}
            {page === 'history' && reviewMatch && (
              <MatchReview
                match={reviewMatch}
                decisions={reviews[reviewMatch.id] ?? []}
                pending={pendingReviewIds.includes(reviewMatch.id)}
                onBack={() => setReviewId(undefined)}
                headToHead={
                  reviewMatch.mode === 'career'
                    ? progress.byOpponent.get(reviewMatch.opponentId)
                    : undefined
                }
                achievements={progress.achievements.filter(
                  award => award.matchId === reviewMatch.id,
                )}
                onRematch={() =>
                  setup(
                    getRosterOpponent(reviewMatch.opponentId),
                    reviewMatch.mode,
                    journals[reviewMatch.id]?.initial,
                  )
                }
                onAnother={
                  recommendations.challenge
                    ? () => setup(recommendations.challenge)
                    : undefined
                }
                onHome={() => go('home')}
                onReplay={
                  onOpenReplay && replayMatchIds.includes(reviewMatch.id)
                    ? () => onOpenReplay(reviewMatch.id)
                    : undefined
                }
              />
            )}
          </ScrollView>
        )}
        <View accessibilityRole="tablist" style={s.tabBar}>
          {tabs.map(([key, label]) => (
            <Pressable
              key={key}
              testID={`tab-${key}`}
              accessibilityRole="tab"
              accessibilityState={{ selected: page === key }}
              onPress={() => go(key)}
              style={({ pressed }) => [
                s.tab,
                page === key && s.activeTab,
                pressed && s.dimmed,
              ]}
            >
              <Text style={[s.tabText, page === key && ui.accent]}>
                {label}
              </Text>
            </Pressable>
          ))}
        </View>
      </View>
    </SafeAreaView>
  );
}

function useStyles() {
  const { app } = usePreferences();
  return useMemo(() => createStyles(app), [app]);
}
const createStyles = (matchroom: Palette) =>
  StyleSheet.create({
    safe: { flex: 1, backgroundColor: matchroom.background },
    frame: { flex: 1, maxWidth: 680, width: '100%', alignSelf: 'center' },
    brand: {
      flexDirection: 'row',
      justifyContent: 'space-between',
      alignItems: 'center',
      paddingHorizontal: 16,
      paddingTop: 6,
      paddingBottom: 4,
    },
    brandText: {
      color: matchroom.text,
      fontSize: 21,
      fontWeight: '800',
      letterSpacing: -0.5,
    },
    error: {
      color: matchroom.opponentRim,
      paddingHorizontal: 16,
      paddingVertical: 8,
    },
    page: { paddingHorizontal: 16, paddingTop: 13, paddingBottom: 30 },
    savedRow: {
      flexDirection: 'row',
      gap: 8,
      alignItems: 'center',
      flexWrap: 'wrap',
    },
    inlineAction: {
      minWidth: 49,
      minHeight: 48,
      justifyContent: 'center',
      alignItems: 'center',
    },
    progress: { borderColor: matchroom.highlight },
    bigRating: {
      color: matchroom.accent,
      fontSize: 42,
      letterSpacing: -1.2,
      fontWeight: '800',
      fontVariant: ['tabular-nums'],
    },
    progressMetrics: { paddingTop: 5 },
    links: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    historyRow: { flexDirection: 'row', alignItems: 'center' },
    recentRow: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      minHeight: 48,
    },
    summary: { alignItems: 'flex-end' },
    dimmed: { opacity: 0.65 },
    tabBar: {
      flexDirection: 'row',
      gap: 3,
      backgroundColor: matchroom.background,
      borderTopWidth: StyleSheet.hairlineWidth,
      borderColor: matchroom.line,
      paddingHorizontal: 6,
      paddingTop: 5,
    },
    tab: {
      flex: 1,
      justifyContent: 'center',
      alignItems: 'center',
      minHeight: 46,
      borderRadius: 10,
    },
    activeTab: { backgroundColor: matchroom.highlight },
    tabText: {
      color: matchroom.muted,
      fontSize: 13,
      fontWeight: '700',
      textAlign: 'center',
    },
  });
