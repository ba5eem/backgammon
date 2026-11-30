import React, {
  useEffect,
  useEffectEvent,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  AccessibilityInfo,
  Alert,
  Linking,
  Modal,
  Pressable,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
import { rollDice, type Die, type Roll } from '../../game/dice';
import {
  applyMatch,
  canOfferDouble,
  createMatch,
  matchLengths,
  matchWinner,
  type MatchAction,
  type MatchLength,
  type MatchState,
} from '../../game/match';
import { legalTurns, type MoveSource } from '../../game/rules';
import { guaranteedSingleGame } from '../../game/endgame';
import { checkerChoices } from '../../game/state';
import { pilotProfiles } from '../../opponents/profiles';
import { getRosterOpponent } from '../../opponents/roster';
import { chooseOpponentTurn } from '../../opponents/baseline';
import { PlayerAvatar } from '../portraits/PlayerAvatar';
import { OpponentAvatar } from '../portraits/OpponentAvatar';
import { type ActiveMatchStorage } from '../../storage/activeMatch';
import { deviceMatchStorage } from '../../storage/deviceMatch';
import { Board } from './Board';
import { boardMetrics } from './boardLayout';
import { Dice } from './Dice';
import { opponentMotion, opponentPace } from './opponentMotion';
import { usePreferences } from '../preferences/PreferencesProvider';
import {
  animationSpeedLabels,
  animationSpeeds,
  type AnimationSpeed,
  type Palette,
} from '../preferences/preferences';
import { useActiveMatch } from './useActiveMatch';
import { useOpponentTurn } from './useOpponentTurn';
import { useReducedMotion } from './useReducedMotion';

const instantMotion = { moveMs: 0, gapMs: 0 };
const finishMotion = { moveMs: 180, gapMs: 55 };
const staticMotion = { moveMs: 0, gapMs: 380, leadMs: 720, holdMs: 420 };
const motionSpeeds = {
  slow: { moveMs: 1350, gapMs: 420, leadMs: 980, holdMs: 550 },
  fast: { moveMs: 510, gapMs: 200, leadMs: 580, holdMs: 330 },
  instant: instantMotion,
};

function Button({
  id,
  title,
  hint,
  onPress,
  disabled = false,
  secondary = false,
  selected,
  onLongPress,
}: {
  id: string;
  title: string;
  hint?: string;
  onPress: () => void;
  disabled?: boolean;
  secondary?: boolean;
  selected?: boolean;
  onLongPress?: () => void;
}) {
  const { board } = usePreferences();
  const styles = useMemo(() => createStyles(board), [board]);
  return (
    <Pressable
      testID={id}
      accessibilityRole="button"
      accessibilityLabel={title}
      accessibilityHint={hint}
      accessibilityState={{ disabled, selected }}
      disabled={disabled}
      onPress={onPress}
      onLongPress={onLongPress}
      accessibilityActions={
        onLongPress ? [{ name: 'undoAll', label: 'Undo all moves' }] : undefined
      }
      onAccessibilityAction={({ nativeEvent }) => {
        if (nativeEvent.actionName === 'undoAll') onLongPress?.();
      }}
      style={({ pressed }) => [
        styles.button,
        secondary && styles.secondary,
        (pressed || disabled) && styles.dimmed,
      ]}
    >
      <Text
        numberOfLines={2}
        style={[styles.buttonText, secondary && styles.secondaryText]}
      >
        {title}
      </Text>
    </Pressable>
  );
}

function resultName(reason: NonNullable<MatchState['result']>['reason']) {
  if (reason === 'drop') return 'Cube declined';
  if (reason === 'resign') return 'Game resigned';
  if (reason === 'single') return 'Single game';
  return reason === 'gammon' ? 'Gammon' : 'Backgammon';
}

function pipCount(match: MatchState, side: 'player' | 'opponent') {
  const { points, bar } = match.game.board;
  return points.reduce(
    (sum, count, index) =>
      side === 'player'
        ? sum + Math.max(count, 0) * (index + 1)
        : sum + Math.max(-count, 0) * (24 - index),
    bar[side] * 25,
  );
}

export function MatchScreen({
  roll = rollDice,
  storage = deviceMatchStorage,
  motion = opponentMotion,
  onExit,
  onReview,
  localNames,
  rotateLocal = false,
  practice = false,
}: {
  roll?: () => Roll;
  storage?: ActiveMatchStorage;
  motion?: typeof opponentMotion;
  onExit?: () => void;
  onReview?: (matchId: string) => void;
  localNames?: { player: string; opponent: string };
  rotateLocal?: boolean;
  practice?: boolean;
}) {
  const { match, saving, problem, commit, retry, doubleReply } =
    useActiveMatch(storage);
  const { app, board: boardPalette, scheme, preferences } = usePreferences();
  const palette = useMemo(
    () => ({
      ...app,
      player: boardPalette.player,
      opponent: boardPalette.opponent,
    }),
    [app, boardPalette],
  );
  const styles = useMemo(() => createStyles(palette), [palette]);
  const [paceOverride, setPaceOverride] = useState<{
    matchId: string;
    speed: AnimationSpeed;
  }>();
  const [finish, setFinish] = useState<'guaranteed' | 'assisted'>();
  const finishRequest = useRef(0);
  const [hint, setHint] = useState<{ match: MatchState; text: string }>();
  const [hintPending, setHintPending] = useState(false);
  const reducedMotion = useReducedMotion();
  const currentOverride =
    paceOverride?.matchId === match?.id ? paceOverride : undefined;
  const speed = currentOverride?.speed ?? preferences.animation;
  const selectedMotion = speed === 'normal' ? motion : motionSpeeds[speed];
  const reduceAiMotion = reducedMotion || preferences.reducedMotion;
  const baseMotion = reduceAiMotion
    ? speed === 'normal' || selectedMotion.moveMs === 0
      ? staticMotion
      : { ...selectedMotion, moveMs: 0 }
    : selectedMotion;
  const opponentProfile = getRosterOpponent(match?.profileId);
  const naturalMotion =
    match && opponentProfile
      ? opponentPace(baseMotion, match.game, {
          id: opponentProfile.id,
          weights: opponentProfile.weights,
          strength: match.strength ?? opponentProfile.strength,
        })
      : baseMotion;
  const { playback, lastTurn } = useOpponentTurn(
    localNames ? undefined : match,
    commit,
    roll,
    reducedMotion === undefined
      ? undefined
      : finish
      ? reduceAiMotion
        ? instantMotion
        : finishMotion
      : naturalMotion,
    finish,
  );
  const [selectedSource, setSelected] = useState<MoveSource | null>(null);
  const [openingTie, setOpeningTie] = useState<Roll>();
  const [physical, setPhysical] = useState<[Die?, Die?]>();
  const [selectedProfile, setSelectedProfile] = useState<string>();
  const [matchLength, setMatchLength] = useState<MatchLength>(5);
  const [settingUp, setSettingUp] = useState(false);
  const { width, height, fontScale } = useWindowDimensions();
  const insets = useSafeAreaInsets();
  const availableWidth = width - insets.left - insets.right;
  const availableHeight = height - insets.top - insets.bottom;
  const wide = availableWidth > availableHeight && availableWidth >= 600;
  const inlineDice = !wide && availableWidth >= 360 && fontScale <= 1.2;
  const [boardSlot, setBoardSlot] = useState<{
    width: number;
    height: number;
    wide: boolean;
  }>();
  const measured = boardSlot?.wide === wide ? boardSlot : undefined;
  const metrics = boardMetrics(
    measured?.width ?? (wide ? availableWidth * 0.65 : availableWidth - 24),
    measured?.height ?? availableHeight * (wide ? 0.94 : 0.62),
  );
  const game = match?.game;
  const offerBy = match?.offerBy;
  const opponentName =
    localNames?.opponent ?? opponentProfile?.name ?? 'Open Sage';
  const playerName = localNames?.player ?? 'You';
  const moveSide =
    game?.phase === 'move' || game?.phase === 'roll' ? game.side : 'player';
  const actingSide = localNames ? moveSide : 'player';
  const takingSide = offerBy === 'opponent' ? 'player' : 'opponent';
  const result = match?.result;
  const winner = match && matchWinner(match);
  const locked = saving || problem === 'write';
  const playerMoving =
    game?.phase === 'move' && game.side === actingSide && !offerBy && !result;
  const playerCanRoll =
    !offerBy &&
    !result &&
    (game?.phase === 'opening' ||
      (game?.phase === 'roll' && game.side === actingSide));
  const choices = useMemo(
    () =>
      playerMoving && game?.phase === 'move' ? checkerChoices(game) : undefined,
    [game, playerMoving],
  );
  const moves = choices?.moves ?? [];
  const paths = choices?.paths;
  const selected =
    moves[0]?.from === 'bar'
      ? 'bar'
      : moves.some(move => move.from === selectedSource)
      ? selectedSource
      : null;
  const reachable = selected === null ? undefined : paths?.get(selected);
  const passed = playerMoving && moves.length === 0 && game?.steps.length === 0;
  const automaticDraft = useRef(false);
  const suspended = useRef<string | undefined>(undefined);
  const turnId = `${match?.gameNumber}:${game?.turn}`;

  function act(action: MatchAction, rollSource?: 'manual') {
    if (!match || locked) return;
    const next = applyMatch(match, action);
    if (
      action.type === 'game' &&
      action.action.type === 'roll' &&
      game?.phase === 'opening' &&
      next === match
    ) {
      setOpeningTie(action.action.dice);
      commit(match, match, action, { rollSource });
    }
    if (next !== match) {
      setSelected(null);
      setOpeningTie(undefined);
      commit(match, next, action, { rollSource });
    }
  }

  const guaranteed = match && !localNames && guaranteedSingleGame(match);
  const finishAction = useEffectEvent(async () => {
    if (!finish || !match || !game || locked || match.manualDice) return;
    if (result || (finish === 'guaranteed' && !guaranteed)) {
      setFinish(undefined);
      return;
    }
    if (offerBy) return;
    if (playerCanRoll && !canOfferDouble(match, 'player')) {
      const action = {
        type: 'game',
        action: { type: 'roll', dice: roll() },
      } as const;
      await commit(match, applyMatch(match, action), action, {
        automation: finish,
      });
    } else if (
      playerMoving &&
      game.phase === 'move' &&
      game.steps.length === 0
    ) {
      const request = finishRequest.current;
      const steps =
        finish === 'guaranteed'
          ? legalTurns(game.board, game.side, game.dice)[0].steps
          : (
              await chooseOpponentTurn(game, {
                ...match,
                profileId: undefined,
                strength: undefined,
              })
            ).steps;
      if (request !== finishRequest.current) return;
      const actions: MatchAction[] = steps.map(step => ({
        type: 'game',
        action: { type: 'move', ...step },
      }));
      actions.push({ type: 'game', action: { type: 'confirm' } });
      const next = actions.reduce(applyMatch, match);
      if (next.game.phase !== 'move')
        await commit(match, next, undefined, { actions, automation: finish });
    }
  });

  useEffect(() => {
    if (!finish || locked) return;
    const timer = setTimeout(finishAction, 140);
    return () => {
      finishRequest.current += 1;
      clearTimeout(timer);
    };
  }, [finish, locked, match]);

  const automaticAction = useEffectEvent(() => {
    if (
      !match ||
      localNames ||
      finish ||
      locked ||
      problem ||
      suspended.current === turnId
    )
      return;
    if (
      preferences.autoRoll &&
      playerCanRoll &&
      !match.manualDice &&
      !canOfferDouble(match, actingSide)
    ) {
      automaticDraft.current = false;
      act({ type: 'game', action: { type: 'roll', dice: roll() } });
    } else if (
      preferences.autoForced &&
      playerMoving &&
      game?.phase === 'move'
    ) {
      const [only] = moves;
      if (moves.length === 1) {
        if (game.steps.length === 0) automaticDraft.current = true;
        act({ type: 'game', action: { type: 'move', ...only } });
      } else if (
        moves.length === 0 &&
        preferences.autoConfirm &&
        (automaticDraft.current || passed)
      ) {
        automaticDraft.current = false;
        act({ type: 'game', action: { type: 'confirm' } });
      }
    }
  });

  useEffect(() => {
    if (locked || finish || (!preferences.autoRoll && !preferences.autoForced))
      return;
    const timer = setTimeout(automaticAction, 240);
    return () => clearTimeout(timer);
  }, [
    match,
    locked,
    finish,
    preferences.autoRoll,
    preferences.autoForced,
    preferences.autoConfirm,
  ]);

  function moveChecker(from: MoveSource, to: 'off' | number) {
    const path = paths?.get(from)?.get(to);
    if (!match || !playerMoving || locked || !path?.length) return;
    automaticDraft.current = false;
    suspended.current = turnId;
    if (path.length === 1) {
      act({ type: 'game', action: { type: 'move', ...path[0] } });
      return;
    }
    const actions: MatchAction[] = path.map(step => ({
      type: 'game',
      action: { type: 'move', ...step },
    }));
    let next = match;
    for (const action of actions) {
      const advanced = applyMatch(next, action);
      if (advanced === next) return;
      next = advanced;
    }
    setSelected(null);
    commit(match, next, undefined, { actions });
  }

  function tapPoint(point: MoveSource | 'off') {
    if (!playerMoving || locked) return;
    automaticDraft.current = false;
    suspended.current = turnId;
    if (selected === point) {
      setSelected(null);
    } else if (
      selected !== null &&
      point !== 'bar' &&
      paths?.get(selected)?.has(point)
    ) {
      moveChecker(selected, point);
    } else if (point !== 'off' && paths?.has(point)) {
      setSelected(point);
    }
  }

  async function suggest() {
    if (
      !practice ||
      !match ||
      game?.phase !== 'move' ||
      game.steps.length ||
      !playerMoving ||
      hintPending ||
      locked
    )
      return;
    setHintPending(true);
    try {
      const decision = await chooseOpponentTurn(game, {
        ...match,
        profileId: undefined,
        strength: undefined,
      });
      setHint({
        match,
        text: decision.fallback
          ? 'Analysis is unavailable for this position.'
          : decision.steps.length
          ? `Suggested: ${decision.steps
              .map(step => `${step.from}/${step.to}`)
              .join(' ')}`
          : 'There is no legal move.',
      });
    } finally {
      setHintPending(false);
    }
  }

  async function startMatch() {
    if (locked || match === undefined || (match && !winner)) return;
    const id = `match-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    setSelected(null);
    setOpeningTie(undefined);
    setSettingUp(false);
    await commit(match, createMatch(id, matchLength, selectedProfile));
  }

  let status = 'Opening roll';
  let detail =
    openingTie && !locked
      ? `Both rolled ${openingTie[0]}. Roll again.`
      : 'Higher die plays first using both dice.';
  if (result) {
    const overall =
      winner === 'player'
        ? localNames
          ? `${playerName} wins the match`
          : 'You win the match'
        : `${opponentName} wins the match`;
    status = winner
      ? overall
      : result.winner === 'player'
      ? localNames
        ? `${playerName} wins the game`
        : 'You win the game'
      : `${opponentName} wins the game`;
    detail = `${resultName(result.reason)} · ${result.points} ${
      result.points === 1 ? 'point' : 'points'
    }`;
    if (result.reason === 'drop') {
      const responder = result.winner === 'player' ? opponentName : playerName;
      detail = `${responder} declined the double. ${result.points} ${
        result.points === 1 ? 'point' : 'points'
      } awarded.`;
    }
  } else if (match && offerBy) {
    const canAnswer = offerBy === 'opponent' || Boolean(localNames);
    const offerer = offerBy === 'player' ? playerName : opponentName;
    status =
      offerBy === 'opponent'
        ? `Take the ${match.cube.value * 2} cube?`
        : 'Double offered';
    detail = canAnswer
      ? `Play for ${match.cube.value * 2} or give ${offerer} ${
          match.cube.value
        } ${match.cube.value === 1 ? 'point' : 'points'}.`
      : `Waiting for ${opponentName} to take or pass.`;
  } else if (game?.phase === 'roll' || game?.phase === 'move') {
    if (game.side === 'opponent' && !localNames) {
      status = `${opponentName}’s turn`;
      detail = playback ? 'Moving checkers…' : 'Considering its turn…';
    } else {
      status = localNames ? `${localNames[game.side]}’s turn` : 'Your turn';
      detail =
        game.phase === 'roll'
          ? match && canOfferDouble(match, game.side)
            ? 'Roll or offer to double the points at stake.'
            : 'Roll the dice.'
          : passed
          ? 'No legal move.'
          : moves.length === 0
          ? 'Confirm your moves to finish the turn.'
          : selected === null
          ? 'Select a checker.'
          : selected === 'bar'
          ? preferences.legalMoves
            ? 'Tap a highlighted point to reenter.'
            : 'Choose an entry point.'
          : preferences.legalMoves
          ? 'Select a highlighted destination.'
          : 'Select a destination.';
      if (game.phase === 'roll' && lastTurn) {
        detail = `AI rolled ${lastTurn.dice.join('–')}${
          lastTurn.passed
            ? ' and passed'
            : lastTurn.fallback
            ? ' · fallback move'
            : ''
        }.`;
      }
    }
  }

  if (
    doubleReply &&
    match?.id === doubleReply.matchId &&
    match.gameNumber === doubleReply.gameNumber &&
    game?.turn === doubleReply.turn &&
    !offerBy &&
    !result
  ) {
    status = 'Double accepted';
    if (game.phase === 'roll') {
      const responder =
        doubleReply.side === 'opponent' ? opponentName : playerName;
      detail =
        responder === 'You'
          ? `You accepted the double to ${match.cube.value}.`
          : `${responder} accepted the double to ${match.cube.value}.`;
    }
  }

  const errorText =
    problem === 'read'
      ? 'Could not open your saved match.'
      : problem === 'write'
      ? 'Could not save this action.'
      : problem === 'invalid'
      ? 'This saved match could not be read. Starting a match will replace it.'
      : '';
  const showSetup = match === null || settingUp;
  const activeMatchId = match?.id;
  useEffect(() => {
    if (activeMatchId && !showSetup) {
      AccessibilityInfo.announceForAccessibilityWithOptions(status, {
        queue: false,
      });
    }
  }, [activeMatchId, showSetup, status]);

  function showOptions() {
    if (!match || locked || result) return;
    if (finish) {
      finishRequest.current += 1;
      setFinish(undefined);
      return;
    }
    const options: import('react-native').AlertButton[] = [
      { text: 'Cancel', style: 'cancel' },
    ];
    if (!localNames) {
      options.push({
        text: 'AI pace',
        onPress: () =>
          Alert.alert('AI pace', 'Applies from the next AI turn.', [
            { text: 'Cancel', style: 'cancel' },
            { text: 'Use Settings', onPress: () => setPaceOverride(undefined) },
            ...[...animationSpeeds].reverse().map(choice => ({
              text: animationSpeedLabels[choice],
              onPress: () =>
                setPaceOverride({ matchId: match.id, speed: choice }),
            })),
          ]),
      });
      if (!match.manualDice && (guaranteed || practice)) {
        options.push({
          text: guaranteed ? 'Finish guaranteed game' : 'Assisted finish',
          onPress: () => setFinish(guaranteed ? 'guaranteed' : 'assisted'),
        });
      }
    }
    if ((localNames || practice) && !offerBy) {
      options.push({
        text: 'Resign this game',
        style: 'destructive',
        onPress: () =>
          Alert.alert(
            'Resign this game?',
            `The other player receives ${match.cube.value} at the current cube value.`,
            [
              { text: 'Keep playing', style: 'cancel' },
              {
                text: 'Resign game',
                style: 'destructive',
                onPress: () => act({ type: 'resign-game', side: actingSide }),
              },
            ],
          ),
      });
    }
    Alert.alert('Match options', undefined, options);
  }

  const header = (
    <View style={styles.header}>
      <View style={styles.titleRow}>
        <Text accessibilityRole="header" style={styles.title}>
          Backgammon
        </Text>
        {match && !result && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={finish ? 'Stop auto-finish' : 'Match options'}
            onPress={showOptions}
            style={styles.homeButton}
          >
            <Text style={styles.meta}>
              {finish
                ? 'Stop'
                : currentOverride
                ? `Options · ${animationSpeedLabels[speed]}`
                : 'Options'}
            </Text>
          </Pressable>
        )}
        {onExit && (
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Return to home"
            testID="match-home"
            disabled={saving}
            onPress={onExit}
            style={styles.homeButton}
          >
            <Text style={styles.meta}>Home</Text>
          </Pressable>
        )}
      </View>
      {match && !showSetup && (
        <View style={styles.players}>
          <View
            accessible
            accessibilityLabel={`${playerName}, ${match.score.player}${
              preferences.pipCount ? `, ${pipCount(match, 'player')} pips` : ''
            }`}
            style={styles.playerLabel}
          >
            {localNames ? (
              <View style={[styles.swatch, styles.lightSwatch]} />
            ) : (
              <View style={styles.playerPicture}>
                <PlayerAvatar picture={preferences.playerPicture} size={26} />
                <View
                  style={[
                    styles.swatch,
                    styles.lightSwatch,
                    styles.avatarSwatch,
                  ]}
                />
              </View>
            )}
            <View style={styles.scoreGroup}>
              <Text style={styles.playerText}>{playerName}</Text>
              <Text style={styles.score}>{match.score.player}</Text>
              {preferences.pipCount && (
                <Text style={styles.meta}>
                  {pipCount(match, 'player')} pips
                </Text>
              )}
            </View>
          </View>
          <View
            accessible
            accessibilityLabel={`Match to ${match.target} ${
              match.target === 1 ? 'point' : 'points'
            }, game ${match.gameNumber}`}
            style={styles.matchMeta}
          >
            <Text style={styles.matchTarget} testID="match-length">
              {`To ${match.target} ${match.target === 1 ? 'point' : 'points'}`}
            </Text>
            <Text style={styles.gameNumber} testID="match-game-number">
              {`Game ${match.gameNumber}`}
            </Text>
          </View>
          <View
            accessible
            accessibilityLabel={`${opponentName}, ${match.score.opponent}${
              preferences.pipCount
                ? `, ${pipCount(match, 'opponent')} pips`
                : ''
            }`}
            style={[styles.playerLabel, styles.rightPlayer]}
          >
            <View style={styles.scoreGroup}>
              <Text style={[styles.playerText, styles.rightText]}>
                {opponentName}
              </Text>
              <Text style={[styles.score, styles.rightText]}>
                {match.score.opponent}
              </Text>
              {preferences.pipCount && (
                <Text style={[styles.meta, styles.rightText]}>
                  {pipCount(match, 'opponent')} pips
                </Text>
              )}
            </View>
            {localNames ? (
              <View style={[styles.swatch, styles.darkSwatch]} />
            ) : (
              <OpponentAvatar opponentId={match.profileId} size={26} />
            )}
          </View>
        </View>
      )}
    </View>
  );
  const error = errorText !== '' && (
    <View style={styles.error} accessibilityRole="alert">
      <Text style={styles.detail}>{errorText}</Text>
      {problem !== 'invalid' && (
        <Button
          id="retry-save"
          title="Retry"
          onPress={retry}
          disabled={saving}
        />
      )}
    </View>
  );
  const gameplay = !showSetup && match && game;
  const board = gameplay && (
    <View
      testID="board-slot"
      style={styles.boardSlot}
      onLayout={({ nativeEvent: { layout } }) => {
        const { width: slotWidth, height: slotHeight } = layout;
        if (slotWidth > 0 && slotHeight > 0) {
          setBoardSlot(current =>
            current?.width === slotWidth &&
            current.height === slotHeight &&
            current.wide === wide
              ? current
              : { width: slotWidth, height: slotHeight, wide },
          );
        }
      }}
    >
      <Board
        board={playback?.board ?? game.board}
        metrics={metrics}
        flight={playback?.flight}
        trace={
          playback?.flight?.step ??
          playback?.steps.at(-1) ??
          (preferences.lastMove &&
          game.phase === 'roll' &&
          game.side === 'player'
            ? lastTurn?.step
            : undefined)
        }
        interactive={playerMoving && !locked}
        interactiveSide={actingSide}
        localNames={localNames}
        rotated={rotateLocal && actingSide === 'opponent'}
        opponentName={opponentName}
        moves={moves}
        reachable={reachable && [...reachable.keys()]}
        selected={selected}
        onPoint={tapPoint}
        onDragMove={preferences.dragMoves ? moveChecker : undefined}
      />
    </View>
  );
  // Reserve space for the dice and controls so turn changes keep the board still.
  const dock = gameplay && (
    <View style={styles.dock}>
      <View style={inlineDice ? styles.inlineTurnHeader : styles.turnHeader}>
        <Text
          accessibilityRole="header"
          numberOfLines={2}
          style={[
            styles.turnText,
            styles.turnStatus,
            inlineDice && styles.inlineTurnStatus,
            { height: 48 * fontScale },
          ]}
        >
          {status}
        </Text>
        <Dice
          roll={game.phase === 'move' ? game.dice : undefined}
          steps={playback?.steps ?? (game.phase === 'move' ? game.steps : [])}
          usableDice={choices?.usableDice}
          fontScale={fontScale}
          animationMs={
            reducedMotion !== false ||
            preferences.reducedMotion ||
            selectedMotion.moveMs === 0
              ? 0
              : speed === 'fast'
              ? 75
              : 130
          }
        />
      </View>
      <Text
        numberOfLines={2}
        style={[styles.detail, styles.turnDetail, { height: 36 * fontScale }]}
      >
        {hint?.match === match ? hint?.text : detail}
      </Text>
      <Text numberOfLines={1} style={styles.meta} testID="cube-status">
        {match.target === 1
          ? 'Cube off'
          : match.crawford === 'active'
          ? 'Crawford · Cube off'
          : `Cube ${match.cube.value} · ${
              match.cube.owner === 'player'
                ? 'Yours'
                : match.cube.owner === 'opponent'
                ? `${opponentName}’s`
                : 'Centered'
            }`}
      </Text>
      <View
        testID="turn-action-slot"
        style={{
          height: Math.max(46, 22 + (fontScale > 1.2 ? 40 : 20) * fontScale),
        }}
      >
        {playerCanRoll && (
          <View style={styles.buttons}>
            {canOfferDouble(match, actingSide) && (
              <Button
                id="double"
                title="Offer double"
                hint={`Offer to raise the value of this game from ${
                  match.cube.value
                } to ${match.cube.value * 2}.`}
                secondary
                disabled={locked}
                onPress={() => act({ type: 'offer', side: actingSide })}
              />
            )}
            <Button
              id="roll"
              title={
                match.manualDice
                  ? 'Enter dice'
                  : game.phase === 'opening'
                  ? 'Opening roll'
                  : 'Roll dice'
              }
              disabled={locked}
              onPress={() => {
                automaticDraft.current = false;
                if (match.manualDice) setPhysical([]);
                else
                  act({
                    type: 'game',
                    action: { type: 'roll', dice: roll() },
                  });
              }}
            />
          </View>
        )}
        {playerMoving && (
          <View style={styles.buttons}>
            {practice && game.steps.length === 0 && (
              <Button
                id="practice-hint"
                title={hintPending ? 'Checking…' : 'Hint'}
                disabled={locked || hintPending}
                secondary
                onPress={suggest}
              />
            )}
            <Button
              id="undo"
              title="Undo"
              secondary
              disabled={locked || game.steps.length === 0}
              onPress={() => {
                automaticDraft.current = false;
                suspended.current = turnId;
                act({ type: 'game', action: { type: 'undo' } });
              }}
              onLongPress={() => {
                automaticDraft.current = false;
                suspended.current = turnId;
                act({ type: 'game', action: { type: 'undo-all' } });
              }}
            />
            <Button
              id="confirm"
              title={passed ? 'Pass turn' : 'Confirm turn'}
              disabled={locked || moves.length > 0}
              onPress={() => act({ type: 'game', action: { type: 'confirm' } })}
            />
          </View>
        )}
        {(offerBy === 'opponent' || (offerBy && localNames)) && (
          <View style={styles.buttons}>
            <Button
              id="drop"
              title="Pass"
              secondary
              disabled={locked}
              onPress={() => act({ type: 'drop', side: takingSide })}
            />
            <Button
              id="take"
              title="Take"
              disabled={locked}
              onPress={() => act({ type: 'take', side: takingSide })}
            />
          </View>
        )}
        {result &&
          (winner ? (
            <Button
              id={onReview ? 'review-match' : 'new-match'}
              title={onReview ? 'Review match' : 'New match'}
              onPress={
                onReview ? () => onReview(match.id) : () => setSettingUp(true)
              }
            />
          ) : (
            <Button
              id="next-game"
              title="Next game"
              disabled={locked}
              onPress={() => act({ type: 'next-game' })}
            />
          ))}
      </View>
    </View>
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar
        barStyle={scheme === 'dark' ? 'light-content' : 'dark-content'}
      />
      <Modal
        visible={physical !== undefined}
        transparent
        animationType="fade"
        onRequestClose={() => setPhysical(undefined)}
      >
        <View style={styles.modal}>
          <View style={styles.dock} accessibilityViewIsModal>
            <Text style={styles.turnText}>
              {game?.phase === 'opening'
                ? 'Enter opening dice'
                : 'Enter your roll'}
            </Text>
            <Text style={styles.detail}>
              {game?.phase === 'opening'
                ? 'Enter your die first and the opponent’s second.'
                : 'Enter the two dice you rolled. The opponent rolls automatically.'}
            </Text>
            {([0, 1] as const).map(index => (
              <View key={index} style={styles.buttons}>
                {([1, 2, 3, 4, 5, 6] as const).map(die => (
                  <Button
                    key={die}
                    id={`manual-${index}-${die}`}
                    title={String(die)}
                    secondary={physical?.[index] !== die}
                    selected={physical?.[index] === die}
                    onPress={() => {
                      const next: [Die?, Die?] = [...(physical ?? [])];
                      next[index] = die;
                      setPhysical(next);
                    }}
                  />
                ))}
              </View>
            ))}
            <View style={styles.buttons}>
              <Button
                id="manual-cancel"
                title="Cancel"
                secondary
                onPress={() => setPhysical(undefined)}
              />
              <Button
                id="manual-submit"
                title="Use dice"
                disabled={!physical?.[0] || !physical?.[1] || locked}
                onPress={() => {
                  if (!physical?.[0] || !physical[1]) return;
                  act(
                    {
                      type: 'game',
                      action: {
                        type: 'roll',
                        dice: [physical[0], physical[1]],
                      },
                    },
                    'manual',
                  );
                  setPhysical(undefined);
                }}
              />
            </View>
          </View>
        </View>
      </Modal>
      {gameplay ? (
        <View
          testID="gameplay-viewport"
          style={[styles.viewport, wide && styles.wideViewport]}
        >
          {wide ? (
            <>
              {board}
              <View style={styles.sidebar}>
                {header}
                {error}
                {dock}
              </View>
            </>
          ) : (
            <>
              {header}
              {error}
              {board}
              {dock}
            </>
          )}
        </View>
      ) : (
        <ScrollView contentContainerStyle={styles.setup}>
          {header}
          {error}
          {match === undefined && !problem && (
            <Text style={styles.detail}>Opening local match…</Text>
          )}
          {showSetup && (
            <View style={styles.dock}>
              <Text accessibilityRole="header" style={styles.turnText}>
                Choose an opponent
              </Text>
              <View style={styles.roster}>
                {[
                  {
                    id: undefined,
                    name: 'Open Sage',
                    description: 'Original engine opponent.',
                  },
                  ...pilotProfiles,
                ].map(profile => {
                  const active = selectedProfile === profile.id;
                  return (
                    <Pressable
                      key={profile.id ?? 'open-sage'}
                      testID={`opponent-${profile.id ?? 'open-sage'}`}
                      accessibilityRole="button"
                      accessibilityLabel={`${profile.name}. ${profile.description}`}
                      accessibilityState={{
                        selected: active,
                        disabled: locked,
                      }}
                      disabled={locked}
                      onPress={() => setSelectedProfile(profile.id)}
                      style={[styles.profile, active && styles.selectedProfile]}
                    >
                      <Text style={styles.playerText}>{profile.name}</Text>
                      <Text style={styles.detail}>{profile.description}</Text>
                    </Pressable>
                  );
                })}
              </View>
              <Text
                accessibilityRole="link"
                style={styles.meta}
                onPress={() => {
                  Linking.openURL(
                    'https://huggingface.co/datasets/ArkadiumInc/ArkadiumBackgammon',
                  ).catch(() => {});
                }}
              >
                Pilot styles derived from Arkadium gameplay · CC BY 4.0
              </Text>
              <Text style={styles.detail}>Match length</Text>
              <View style={styles.buttons}>
                {matchLengths.map(length => (
                  <Button
                    key={length}
                    id={`length-${length}`}
                    title={`${length}`}
                    selected={matchLength === length}
                    secondary={matchLength !== length}
                    disabled={locked}
                    onPress={() => setMatchLength(length)}
                  />
                ))}
              </View>
              <Button
                id="start-match"
                title="Start match"
                disabled={locked}
                onPress={() => {
                  startMatch();
                }}
              />
            </View>
          )}
        </ScrollView>
      )}
    </SafeAreaView>
  );
}

const createStyles = (matchroom: Palette) =>
  StyleSheet.create({
    safeArea: { flex: 1, backgroundColor: matchroom.background },
    setup: { padding: 12, gap: 10 },
    modal: {
      flex: 1,
      backgroundColor: '#0008',
      justifyContent: 'center',
      padding: 14,
    },
    viewport: { flex: 1, gap: 8, paddingHorizontal: 12, paddingVertical: 6 },
    wideViewport: { flexDirection: 'row', alignItems: 'stretch' },
    sidebar: { width: '34%', minWidth: 215, justifyContent: 'center', gap: 8 },
    boardSlot: {
      flex: 1,
      minHeight: 0,
      minWidth: 0,
      alignItems: 'center',
      justifyContent: 'center',
      overflow: 'hidden',
    },
    header: { gap: 4, paddingHorizontal: 2 },
    titleRow: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
    },
    homeButton: {
      minHeight: 44,
      minWidth: 44,
      paddingHorizontal: 8,
      alignItems: 'center',
      justifyContent: 'center',
    },
    title: {
      color: matchroom.text,
      fontSize: 28,
      fontWeight: '700',
      letterSpacing: -1.2,
    },
    players: {
      flexDirection: 'row',
      alignItems: 'center',
      justifyContent: 'space-between',
      gap: 8,
      paddingHorizontal: 10,
      paddingVertical: 6,
      borderRadius: 12,
      backgroundColor: matchroom.panel,
    },
    playerLabel: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 6,
      flex: 1,
    },
    scoreGroup: { flexShrink: 1 },
    rightPlayer: { justifyContent: 'flex-end' },
    rightText: { textAlign: 'right' },
    matchMeta: { alignItems: 'center', flexShrink: 1, gap: 2 },
    matchTarget: {
      color: matchroom.text,
      fontSize: 15,
      fontWeight: '700',
      textAlign: 'center',
    },
    gameNumber: {
      color: matchroom.muted,
      fontSize: 13,
      fontWeight: '600',
      textAlign: 'center',
    },
    playerPicture: { flexShrink: 0 },
    avatarSwatch: {
      position: 'absolute',
      right: -1,
      bottom: -1,
      borderWidth: 1,
      borderColor: matchroom.panel,
    },
    swatch: { width: 11, height: 11, borderRadius: 6 },
    lightSwatch: { backgroundColor: matchroom.player },
    darkSwatch: { backgroundColor: matchroom.opponent },
    playerText: {
      color: matchroom.text,
      fontSize: 16,
      fontWeight: '600',
      flexShrink: 1,
    },
    dock: {
      gap: 6,
      padding: 10,
      borderRadius: 14,
      borderWidth: 1,
      borderColor: matchroom.line,
      backgroundColor: matchroom.panel,
    },
    turnHeader: {
      alignItems: 'flex-start',
    },
    inlineTurnHeader: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: 8,
    },
    turnText: { color: matchroom.text, fontSize: 20, fontWeight: '700' },
    turnStatus: { lineHeight: 24 },
    inlineTurnStatus: { flex: 1 },
    detail: { color: matchroom.muted, fontSize: 14 },
    turnDetail: { lineHeight: 18 },
    buttons: { flexDirection: 'row', gap: 8 },
    button: {
      flexGrow: 1,
      flexShrink: 1,
      minHeight: 46,
      paddingVertical: 10,
      paddingHorizontal: 12,
      borderRadius: 9,
      backgroundColor: matchroom.accent,
      alignItems: 'center',
      justifyContent: 'center',
    },
    secondary: {
      backgroundColor: matchroom.rail,
      borderWidth: 1,
      borderColor: matchroom.line,
    },
    dimmed: { opacity: 0.45 },
    buttonText: {
      color: matchroom.accentInk,
      fontSize: 15,
      lineHeight: 20,
      fontWeight: '700',
      textAlign: 'center',
    },
    secondaryText: { color: matchroom.text },
    meta: { color: matchroom.muted, fontSize: 12, fontWeight: '600' },
    score: {
      color: matchroom.text,
      fontSize: 26,
      fontWeight: '800',
      fontVariant: ['tabular-nums'],
    },
    roster: { gap: 5, marginVertical: 4 },
    profile: {
      minHeight: 44,
      paddingHorizontal: 10,
      paddingVertical: 8,
      borderRadius: 9,
      borderWidth: 1,
      borderColor: matchroom.line,
      gap: 3,
    },
    selectedProfile: {
      borderColor: matchroom.accent,
      backgroundColor: matchroom.highlight,
    },
    error: {
      gap: 8,
      padding: 10,
      borderWidth: 1,
      borderRadius: 9,
      borderColor: '#D9AD84',
    },
  });
