import React, { useMemo, useState } from 'react';
import {
  FlatList,
  Linking,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { type CareerMode } from '../../career/progression';
import { type HeadToHead } from '../../career/progress';
import {
  matchLengths,
  type MatchLength,
  type MatchState,
} from '../../game/match';
import {
  type RosterOpponent,
  type ScoutingTrait,
  roster,
} from '../../opponents/roster';
import {
  strengthBand,
  strengthBands,
  type PresetStrength,
} from '../../opponents/strengthBands';
import { usePreferences } from '../preferences/PreferencesProvider';
import { type Palette } from '../preferences/preferences';
import { Action, useUi } from './components';
import { OpponentAvatar } from '../portraits/OpponentAvatar';

const source = 'https://huggingface.co/datasets/ArkadiumInc/ArkadiumBackgammon';
const engineSource = 'https://pypi.org/project/bgsage/2.1.20261122/#files';

const stylesOfPlay = [
  ['Hitting', 'hitting'],
  ['Safer play', 'safer'],
  ['Home board', 'home'],
  ['Escaping', 'escape'],
  ['Anchors', 'anchors'],
] as const satisfies readonly (readonly [string, ScoutingTrait])[];

const results = [
  'All results',
  'Unplayed',
  'Undefeated by you',
  'Defeated',
] as const;
const sorts = ['By difficulty', 'A–Z', 'Recently played'] as const;
export type LibraryFilters = {
  query: string;
  scope?: 'guided' | 'all';
  strength?: PresetStrength;
  style?: number;
  result?: number;
  sort?: number;
  favorites?: boolean;
};

export function OpponentLibrary({
  series,
  favoriteIds,
  filters,
  guidedTier,
  showAllByDefault,
  setFilters,
  onSelect,
}: {
  series: ReadonlyMap<string, HeadToHead>;
  favoriteIds: readonly string[];
  filters: LibraryFilters;
  guidedTier: number;
  showAllByDefault: boolean;
  setFilters: (filters: LibraryFilters) => void;
  onSelect: (profile: RosterOpponent | undefined) => void;
}) {
  const ui = useUi();
  const s = useStyles();
  const { app } = usePreferences();
  const [showFilters, setShowFilters] = useState(false);
  const favorites = useMemo(() => new Set(favoriteIds), [favoriteIds]);
  const scope = filters.scope ?? (showAllByDefault ? 'all' : 'guided');
  const query = filters.query.trim().toLowerCase();
  const guided = scope === 'guided' && !query && filters.strength === undefined;
  const entries = useMemo(() => {
    const style =
      filters.style === undefined ? undefined : stylesOfPlay[filters.style][1];
    const matches: (RosterOpponent | null)[] = roster.filter(item => {
      const record = series.get(item.id);
      return (
        (!guided || item.tier === guidedTier) &&
        (filters.strength === undefined ||
          item.strength === filters.strength) &&
        (!filters.favorites || favorites.has(item.id)) &&
        (!style || item.scouting.traits.includes(style)) &&
        (filters.result === undefined ||
          filters.result === 0 ||
          (filters.result === 1 && !record) ||
          (filters.result === 2 && record && !record.wins) ||
          (filters.result === 3 && record && record.wins > 0)) &&
        `${item.name} ${item.profile.title} ${item.personality} ${item.scouting.title} ${item.description}`
          .concat(' ', strengthBand(item.strength)?.speciesLabel ?? '')
          .toLowerCase()
          .includes(query)
      );
    });
    if (filters.sort === 1)
      matches.sort((a, b) => a!.name.localeCompare(b!.name));
    if (filters.sort === 2)
      matches.sort(
        (a, b) =>
          (series.get(b!.id)?.latest.endedAt ?? -1) -
          (series.get(a!.id)?.latest.endedAt ?? -1),
      );
    if (
      filters.strength === undefined &&
      !filters.favorites &&
      filters.style === undefined &&
      !filters.result &&
      'open sage'.includes(query)
    ) {
      if (filters.sort === 2) matches.push(null);
      else matches.unshift(null);
    }
    return matches;
  }, [favorites, filters, guided, guidedTier, query, series]);

  return (
    <FlatList
      testID="opponent-library"
      keyboardShouldPersistTaps="handled"
      data={entries}
      keyExtractor={item => item?.id ?? 'open-sage'}
      initialNumToRender={14}
      contentContainerStyle={s.library}
      ListHeaderComponent={
        <View style={s.listHeader}>
          <Text accessibilityRole="header" style={ui.heading}>
            Opponents
          </Text>
          <View style={ui.row}>
            <Action
              label="At your level"
              secondary
              selected={guided}
              onPress={() => setFilters({ query: '', scope: 'guided' })}
              testID="show-guided-opponents"
              style={ui.stretch}
            />
            <Action
              label={`All ${roster.length} opponents`}
              secondary
              selected={scope === 'all' && filters.strength === undefined}
              onPress={() => setFilters({ query: '', scope: 'all' })}
              testID="show-all-opponents"
              style={ui.stretch}
            />
          </View>
          {guided && <Text style={ui.muted}>Suggested for your rating</Text>}
          <TextInput
            testID="search-opponents"
            placeholder="Search names or styles"
            accessibilityLabel="Search opponents"
            placeholderTextColor={app.muted}
            value={filters.query}
            onChangeText={value => setFilters({ ...filters, query: value })}
            autoCorrect={false}
            clearButtonMode="while-editing"
            style={s.search}
          />
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
          >
            <View style={ui.row}>
              {strengthBands.map(band => (
                <Action
                  key={band.strength}
                  label={band.name}
                  secondary
                  selected={filters.strength === band.strength}
                  onPress={() =>
                    setFilters({ ...filters, strength: band.strength })
                  }
                  testID={`opponent-strength-${Math.round(
                    band.strength * 100,
                  )}`}
                />
              ))}
            </View>
          </ScrollView>
          <Action
            label={showFilters ? 'Fewer filters' : 'More filters'}
            onPress={() => setShowFilters(!showFilters)}
            testID="toggle-roster-filters"
            secondary
          />
          {showFilters && (
            <View style={s.listHeader}>
              <Text style={ui.tag}>Career results</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={ui.row}>
                  {results.map((label, result) => (
                    <Action
                      key={label}
                      label={label}
                      testID={`filter-result-${result}`}
                      onPress={() => setFilters({ ...filters, result })}
                      selected={(filters.result ?? 0) === result}
                      secondary
                    />
                  ))}
                  <Action
                    label="Favorites"
                    onPress={() =>
                      setFilters({ ...filters, favorites: !filters.favorites })
                    }
                    selected={filters.favorites}
                    secondary
                  />
                </View>
              </ScrollView>
              <Text style={ui.tag}>Scouting style</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={ui.row}>
                  <Action
                    label="All styles"
                    onPress={() => setFilters({ ...filters, style: undefined })}
                    selected={filters.style === undefined}
                    secondary
                  />
                  {stylesOfPlay.map(([label], style) => (
                    <Action
                      key={label}
                      label={label}
                      onPress={() => setFilters({ ...filters, style })}
                      selected={filters.style === style}
                      secondary
                    />
                  ))}
                </View>
              </ScrollView>
              <Text style={ui.tag}>Sort</Text>
              <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                <View style={ui.row}>
                  {sorts.map((label, sort) => (
                    <Action
                      key={label}
                      label={label}
                      onPress={() => setFilters({ ...filters, sort })}
                      selected={(filters.sort ?? 0) === sort}
                      secondary
                    />
                  ))}
                </View>
              </ScrollView>
            </View>
          )}
        </View>
      }
      ListEmptyComponent={
        <Text style={ui.muted}>No opponents match your search.</Text>
      }
      renderItem={({ item }) => {
        const opponent = item ?? undefined;
        const band = item && strengthBand(item.strength);
        const preset = item
          ? band?.name ?? `${Math.round(item.strength * 100)}%`
          : 'Original engine';
        const name = item?.name ?? 'Open Sage';
        const record = item && series.get(item.id);
        const won = Boolean(record && record.wins > 0);
        const favorite = Boolean(item && favorites.has(item.id));
        return (
          <Pressable
            testID={`opponent-${opponent?.id ?? 'open-sage'}`}
            accessibilityRole="button"
            accessibilityLabel={`${name}, ${preset}${
              band ? `, ${band.speciesLabel}` : ''
            }${won ? ', career win recorded' : ''}${
              favorite ? ', favorite' : ''
            }`}
            onPress={() => onSelect(opponent)}
            style={({ pressed }) => [s.libraryRow, pressed && s.pressed]}
          >
            <OpponentAvatar opponentId={opponent?.id} />
            <View style={s.identity}>
              <Text style={ui.title}>{name}</Text>
              <Text style={ui.muted}>
                {item?.profile.title ?? 'Full-strength reference'}
              </Text>
            </View>
            <View style={s.rowTrailing}>
              <Text style={ui.tag}>{preset}</Text>
              {band && <Text style={ui.tag}>{band.speciesLabel}</Text>}
              {(record || !item) && (
                <Text style={[ui.tag, won && ui.accent]}>
                  {won ? 'Beaten' : record ? 'Played' : 'Practice'}
                </Text>
              )}
            </View>
          </Pressable>
        );
      }}
      ListFooterComponent={
        <View>
          <Pressable
            accessibilityRole="link"
            onPress={() => Linking.openURL(source).catch(() => {})}
          >
            <Text style={s.credit}>
              Opponent styles derived from Arkadium gameplay · CC BY 4.0
            </Text>
          </Pressable>
          <Pressable
            accessibilityRole="link"
            onPress={() => Linking.openURL(engineSource).catch(() => {})}
          >
            <Text style={s.credit}>
              Open Sage engine source · Mozilla Public License 2.0
            </Text>
          </Pressable>
        </View>
      }
    />
  );
}

function DifficultyPicker({
  strength,
  setStrength,
}: {
  strength: number;
  setStrength: (strength: number) => void;
}) {
  const ui = useUi();
  const s = useStyles();
  const [width, setWidth] = useState(0);
  const percent = Math.round(strength * 100);
  const change = (value: number) =>
    setStrength(Math.max(0, Math.min(100, value)) / 100);
  const touch = (x: number) => {
    if (width > 0)
      change(Math.round(((x - 8) / Math.max(1, width - 16)) * 100));
  };

  return (
    <>
      <View style={[ui.row, ui.between]} accessibilityElementsHidden>
        <Text style={ui.title}>Difficulty</Text>
        <Text style={ui.number}>{percent}%</Text>
      </View>
      <View
        accessible
        testID="difficulty-track"
        accessibilityRole="adjustable"
        accessibilityLabel="Difficulty"
        accessibilityValue={{
          min: 0,
          max: 100,
          now: percent,
          text: `${percent} percent`,
        }}
        accessibilityActions={[
          { name: 'increment', label: 'Increase difficulty' },
          { name: 'decrement', label: 'Decrease difficulty' },
        ]}
        onAccessibilityAction={({ nativeEvent }) => {
          if (nativeEvent.actionName === 'increment') change(percent + 5);
          if (nativeEvent.actionName === 'decrement') change(percent - 5);
        }}
        onLayout={({ nativeEvent }) => setWidth(nativeEvent.layout.width)}
        onStartShouldSetResponder={() => true}
        onResponderGrant={({ nativeEvent }) => touch(nativeEvent.locationX)}
        onResponderMove={({ nativeEvent }) => touch(nativeEvent.locationX)}
        style={s.trackTarget}
      >
        <View pointerEvents="none" style={s.track}>
          <View style={[s.trackFill, { width: `${percent}%` }]} />
          <View style={[s.thumb, { left: `${percent}%` }]} />
        </View>
      </View>
      <View style={ui.row}>
        <Action
          label="− Lower"
          testID="strength-decrease"
          disabled={percent === 0}
          secondary
          onPress={() => change(percent - 5)}
          style={ui.stretch}
        />
        <Action
          label="+ Higher"
          testID="strength-increase"
          disabled={percent === 100}
          secondary
          onPress={() => change(percent + 5)}
          style={ui.stretch}
        />
      </View>
    </>
  );
}

export function OpponentSetup({
  opponent,
  record,
  favorite,
  onToggleFavorite,
  active,
  busy,
  mode,
  setMode,
  length,
  setLength,
  strength,
  setStrength,
  onResume,
  onStart,
  onBack,
}: {
  opponent?: RosterOpponent;
  record?: HeadToHead;
  favorite?: boolean;
  onToggleFavorite?: () => void;
  active: Record<CareerMode, MatchState | null>;
  busy?: boolean;
  mode: CareerMode;
  setMode: (mode: CareerMode) => void;
  length: MatchLength;
  setLength: (length: MatchLength) => void;
  strength: number;
  setStrength: (strength: number) => void;
  onResume: (mode: CareerMode) => void;
  onStart: (
    mode: CareerMode,
    length: MatchLength,
    opponentId: string | undefined,
    strength: number,
  ) => void;
  onBack: () => void;
}) {
  const ui = useUi();
  const s = useStyles();
  const name = opponent?.name ?? 'Open Sage';
  const resume = Boolean(active[mode]);
  const rated = mode === 'career';
  const available = !rated || Boolean(opponent);
  const fixed = opponent?.strength ?? 0.55;

  return (
    <View style={ui.stack}>
      <Action label="← Opponents" onPress={onBack} secondary />
      <View style={ui.panel}>
        <View style={ui.row}>
          <OpponentAvatar opponentId={opponent?.id} size={64} />
          <View style={s.identity}>
            <Text accessibilityRole="header" style={ui.heading}>
              {name}
            </Text>
            <Text style={ui.muted}>
              {opponent?.profile.title ?? 'Original engine'}
            </Text>
          </View>
        </View>
        {opponent ? (
          <>
            <Text style={ui.body}>{opponent.profile.bio}</Text>
            <Text style={[ui.body, s.profileQuote]}>
              “{opponent.profile.quote}”
            </Text>
            <Text style={ui.tag}>
              {strengthBand(opponent.strength)?.name} ·{' '}
              {strengthBand(opponent.strength)?.speciesLabel} · Tier rating{' '}
              {opponent.rating}
            </Text>
            {onToggleFavorite && (
              <Action
                label={favorite ? 'Remove favorite' : 'Add favorite'}
                onPress={onToggleFavorite}
                testID="favorite-opponent"
                secondary
                selected={favorite}
              />
            )}
          </>
        ) : (
          <Text style={ui.body}>
            Play the original Open Sage engine in an unrated match.
          </Text>
        )}
      </View>
      {opponent && (
        <View style={ui.panel}>
          <Text accessibilityRole="header" style={ui.title}>
            Scouting report
          </Text>
          <Text style={ui.body}>{opponent.scouting.title}</Text>
          <Text style={ui.body}>{opponent.description}</Text>
          <Text style={ui.tag}>How to respond</Text>
          <Text style={ui.body}>{opponent.scouting.counterplay}</Text>
        </View>
      )}
      {opponent && (
        <View style={ui.panel}>
          <Text accessibilityRole="header" style={ui.title}>
            Career head-to-head
          </Text>
          {record ? (
            <>
              <Text style={ui.body}>
                {`${record.matches} ${
                  record.matches === 1 ? 'match' : 'matches'
                } · ${record.wins} ${record.wins === 1 ? 'win' : 'wins'} · ${
                  record.losses
                } ${record.losses === 1 ? 'loss' : 'losses'}`}
              </Text>
              <Text style={ui.muted}>
                {Math.round((100 * record.wins) / record.matches)}% win rate ·{' '}
                {Math.abs(record.streak)}{' '}
                {record.streak > 0 ? 'winning' : 'losing'} streak
              </Text>
              <Text style={ui.muted}>
                Most recent:{' '}
                {record.latest.winner === 'player' ? 'Win' : 'Loss'}
              </Text>
              {record.firstWin !== undefined && (
                <Text style={ui.muted}>
                  First win:{' '}
                  {record.firstWin
                    ? new Date(record.firstWin).toLocaleDateString()
                    : 'Earlier match'}
                </Text>
              )}
              {record.nemesis && (
                <Text style={[ui.tag, ui.accent]}>Nemesis</Text>
              )}
            </>
          ) : (
            <Text style={ui.muted}>
              Your first rated match starts the record.
            </Text>
          )}
        </View>
      )}
      <View style={ui.panel}>
        {opponent && (
          <View style={ui.row}>
            <Action
              label="Career"
              testID="mode-career"
              onPress={() => setMode('career')}
              selected={rated}
              secondary
              style={ui.stretch}
            />
            <Action
              label="Practice"
              testID="mode-practice"
              onPress={() => setMode('practice')}
              selected={!rated}
              secondary
              style={ui.stretch}
            />
          </View>
        )}
        {resume ? (
          <Text style={ui.muted}>
            A {mode} match is already in progress. Finish it or resign from Home
            before starting another.
          </Text>
        ) : rated ? (
          <Text style={ui.body}>
            Five-point rated match · {Math.round(fixed * 100)}% opponent
            difficulty
          </Text>
        ) : (
          <>
            <Text style={ui.title}>Match length</Text>
            <View style={s.lengths}>
              {matchLengths.map(points => (
                <Action
                  key={points}
                  label={`${points} ${points === 1 ? 'point' : 'points'}`}
                  testID={`length-${points}`}
                  secondary
                  selected={length === points}
                  onPress={() => setLength(points)}
                  style={s.lengthOption}
                />
              ))}
            </View>
            {opponent && (
              <DifficultyPicker strength={strength} setStrength={setStrength} />
            )}
          </>
        )}
        <Action
          label={
            resume && available
              ? 'Resume saved match'
              : rated
              ? 'Start career match'
              : 'Start practice match'
          }
          testID="start-selected-match"
          disabled={!available || busy}
          onPress={() => {
            if (!available || busy) return;
            if (resume) onResume(mode);
            else
              onStart(
                mode,
                rated ? 5 : length,
                opponent?.id,
                rated ? fixed : strength,
              );
          }}
        />
      </View>
    </View>
  );
}

function useStyles() {
  const { app } = usePreferences();
  return useMemo(() => createStyles(app), [app]);
}
const createStyles = (matchroom: Palette) =>
  StyleSheet.create({
    profileQuote: { fontStyle: 'italic' },
    library: { gap: 8, padding: 16, paddingBottom: 24 },
    listHeader: { gap: 12, marginBottom: 4 },
    search: {
      minHeight: 46,
      borderWidth: 1,
      borderColor: matchroom.line,
      borderRadius: 12,
      paddingHorizontal: 12,
      color: matchroom.text,
      backgroundColor: matchroom.rail,
      fontSize: 16,
    },
    libraryRow: {
      minHeight: 66,
      flexDirection: 'row',
      alignItems: 'center',
      gap: 10,
      paddingHorizontal: 11,
      paddingVertical: 8,
      borderRadius: 13,
      borderWidth: 1,
      borderColor: matchroom.line,
      backgroundColor: matchroom.panel,
    },
    identity: { flex: 1, gap: 2 },
    rowTrailing: { alignItems: 'flex-end', gap: 3 },
    pressed: { opacity: 0.65 },
    credit: { color: matchroom.muted, fontSize: 12, paddingVertical: 12 },
    lengths: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
    lengthOption: { flexGrow: 1, minWidth: '22%', minHeight: 46 },
    trackTarget: {
      minHeight: 44,
      justifyContent: 'center',
      paddingHorizontal: 8,
    },
    track: { height: 6, borderRadius: 3, backgroundColor: matchroom.line },
    trackFill: {
      height: 6,
      borderRadius: 3,
      backgroundColor: matchroom.accent,
    },
    thumb: {
      position: 'absolute',
      width: 15,
      height: 15,
      borderRadius: 8,
      top: -5,
      marginLeft: -7.5,
      backgroundColor: matchroom.accent,
      borderColor: matchroom.accentInk,
      borderWidth: 1,
    },
  });
