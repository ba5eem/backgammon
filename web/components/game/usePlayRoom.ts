'use client';

import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { type CareerMode, type CareerOpponent } from '@core/career/progression';
import { rollDice, type Roll } from '@core/game/dice';
import { isOpeningTie, type MatchAutomation } from '@core/game/matchJournal';
import { guaranteedSingleGame } from '@core/game/endgame';
import { applyMatch, canOfferDouble, createMatch, matchWinner, recordGame, type MatchAction, type MatchLength, type MatchState } from '@core/game/match';
import { legalTurns, playStep, type Board, type Move, type MoveSource } from '@core/game/rules';
import { checkerChoices } from '@core/game/state';
import { chooseOpponentCube, chooseOpponentTurn, commitOpponentTurn } from '@core/opponents/baseline';
import { getRosterOpponent } from '@core/opponents/roster';
import type { CareerSnapshot } from '@core/storage/careerStorage';
import { opponentMotion, opponentPace, type OpponentMotion } from '@core/ui/match/opponentMotion';
import { createBrowserCareer, defaultWebSettings, readWebSettings, saveWebSettings, type WebSettings } from '@/lib/storage';
import type { CheckerFlight } from './Board';

type Playback = {
  match: MatchState;
  board: Board;
  flight?: CheckerFlight;
  trace?: Move;
  diceUsed: readonly Move[];
};

const timing: Record<WebSettings['pace'], OpponentMotion> = {
  natural: opponentMotion,
  faster: { moveMs: 510, gapMs: 200, leadMs: 580, holdMs: 330 },
  slower: { moveMs: 1000, gapMs: 350, leadMs: 900, holdMs: 500 },
  instant: { moveMs: 0, gapMs: 0, leadMs: 0, holdMs: 0 },
};
const fastFinish = { moveMs: 180, gapMs: 55 };

function pause(ms: number) {
  return new Promise<void>(resolve => globalThis.setTimeout(resolve, ms));
}

function opponentActs(match: MatchState) {
  if (match.result) return false;
  if (match.offerBy) return match.offerBy === 'player';
  const game = match.game;
  return (game.phase === 'roll' || game.phase === 'move') && game.side === 'opponent';
}

export function usePlayRoom(initialMode: CareerMode = 'practice') {
  const [mode, setMode] = useState<CareerMode>(initialMode);
  const [storage, setStorage] = useState<ReturnType<typeof createBrowserCareer>>();
  const [snapshot, setSnapshot] = useState<CareerSnapshot>();
  const [settings, setSettings] = useState(defaultWebSettings);
  const [selectedSource, setSelected] = useState<MoveSource | null>(null);
  const [playback, setPlayback] = useState<Playback>();
  const [turnCue, setTurnCue] = useState<{
    id: string;
    gameNumber: number;
    turn: number;
    step?: Move;
    fallback: boolean;
  }>();
  const [openingTie, setOpeningTie] = useState<Roll>();
  const [finishRequest, setFinish] = useState<{
    id: string;
    game: number;
    method: MatchAutomation;
  }>();
  const [savedReducedMotion, setReducedMotion] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const writing = useRef(false);
  const match = snapshot?.active[mode]?.match;
  const rival = snapshot?.active[mode]?.opponent;
  const guaranteed = match ? guaranteedSingleGame(match) : null;
  const finish = finishRequest && match && !match.result &&
    finishRequest.id === match.id && finishRequest.game === match.gameNumber
    ? finishRequest.method
    : undefined;

  useEffect(() => {
    let disposed = false;
    let unsubscribe: (() => void) | undefined;
    const media = window.matchMedia('(prefers-reduced-motion: reduce)');
    const checkMotion = () => setReducedMotion(media.matches);
    const timer = window.setTimeout(() => {
      try {
        const career = createBrowserCareer();
        setStorage(career);
        setSettings(readWebSettings());
        checkMotion();
        unsubscribe = career.subscribe(value => { if (!disposed) setSnapshot(value); });
        career.load().then(
          value => { if (!disposed) setSnapshot(value); },
          () => { if (!disposed) setError('Could not read your saved matches.'); },
        );
      } catch {
        setError('Saved matches are unavailable in this browser.');
      }
    }, 0);
    media.addEventListener('change', checkMotion);
    return () => {
      disposed = true;
      unsubscribe?.();
      window.clearTimeout(timer);
      media.removeEventListener('change', checkMotion);
    };
  }, []);

  const transaction = useCallback(async (work: () => Promise<void>) => {
    if (writing.current) return false;
    writing.current = true;
    setBusy(true);
    setError('');
    try {
      await work();
      return true;
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Could not save your match. Please try again.');
      return false;
    } finally {
      writing.current = false;
      setBusy(false);
    }
  }, []);

  const commit = useCallback(async (prior: MatchState, next: MatchState, actions: MatchAction[], options?: {manual?: boolean; automation?: MatchAutomation}) => {
    const action = actions.at(-1);
    if (!storage || !action || (prior === next && !isOpeningTie(prior, action))) return false;
    return transaction(() =>
      storage.save(mode, next, Date.now(), {
        before: prior,
        action,
        actions,
        ...(options?.manual ? { rollSource: 'manual' } : {}),
        ...(options?.automation ? { automation: options.automation } : {}),
      }),
    );
  }, [mode, storage, transaction]);

  const roll = useCallback(async (prior: MatchState, dice = rollDice(), options?: {manual?: boolean; automation?: MatchAutomation}) => {
    const action: MatchAction = { type: 'game', action: { type: 'roll', dice } };
    const tie = isOpeningTie(prior, action);
    if (await commit(prior, applyMatch(prior, action), [action], options)) {
      setOpeningTie(tie ? dice : undefined);
      setSelected(null);
    }
  }, [commit]);

  const motion = useMemo(() => {
    const base = finish ? fastFinish : timing[settings.pace];
    const chosen: OpponentMotion = savedReducedMotion
      ? settings.pace === 'instant'
        ? timing.instant
        : { ...base, moveMs: 0 }
      : base;
    const profile = getRosterOpponent(match?.profileId);
    return match && profile ? opponentPace(chosen, match.game, {
      ...profile,
      strength: match.strength ?? profile.strength,
    }) : chosen;
  }, [finish, match, savedReducedMotion, settings.pace]);

  useEffect(() => {
    if (!match || !opponentActs(match) || busy || error) return;
    let cancelled = false;
    async function play(prior: MatchState) {
      if (prior.offerBy === 'player') {
        const { take } = await chooseOpponentCube(prior, 'player');
        if (cancelled) return;
        const action = { type: take ? 'take' : 'drop', side: 'opponent' } as const;
        await commit(prior, applyMatch(prior, action), [action]);
        return;
      }
      const game = prior.game;
      if (game.phase === 'roll') {
        const offer = canOfferDouble(prior, 'opponent') && (await chooseOpponentCube(prior, 'opponent')).double;
        if (cancelled) return;
        if (offer) {
          const action = { type: 'offer', side: 'opponent' } as const;
          await commit(prior, applyMatch(prior, action), [action]);
        } else {
          await roll(prior, undefined, { automation: finish });
        }
        return;
      }
      if (game.phase !== 'move') return;
      const [, decision] = await Promise.all([pause(motion.leadMs ?? 0), chooseOpponentTurn(game, prior)]);
      if (cancelled) return;
      const finished = commitOpponentTurn(game, game, decision);
      if (finished === game) return;

      let board = game.board;
      const used: Move[] = [];
      for (const step of decision.steps) {
        if (motion.moveMs) {
          setPlayback({ match: prior, board, diceUsed: [...used], trace: step, flight: {
            step,
            duration: motion.moveMs,
            key: `${game.turn}:${used.length}`,
          } });
          await pause(motion.moveMs);
          if (cancelled) return;
        }
        board = playStep(board, 'opponent', step);
        used.push(step);
        const hold = used.length < decision.steps.length ? motion.gapMs : motion.holdMs ?? 0;
        if (hold) {
          setPlayback({ match: prior, board, diceUsed: [...used], trace: step });
          await pause(hold);
          if (cancelled) return;
        }
      }

      const actions: MatchAction[] = [
        ...decision.steps.map(step => ({ type: 'game' as const, action: { type: 'move' as const, ...step } })),
        { type: 'game', action: { type: 'confirm' } },
      ];
      setTurnCue({ id: prior.id, gameNumber: prior.gameNumber, turn: finished.turn, step: used.at(-1), fallback: decision.fallback });
      await commit(prior, recordGame(prior, finished), actions, { automation: finish });
    }
    const timer = globalThis.setTimeout(() => { void play(match); }, 0);
    return () => {
      cancelled = true;
      globalThis.clearTimeout(timer);
    };
  }, [busy, commit, error, finish, match, motion, roll]);

  const game = match?.game;
  const canRoll = Boolean(match && !match.offerBy && !match.result && (
    game?.phase === 'opening' || (game?.phase === 'roll' && game.side === 'player')
  ));
  const canDouble = match ? canOfferDouble(match, 'player') : false;
  useEffect(() => {
    if (!match || finish || !settings.autoRoll || !canRoll || canDouble || busy || error || match.manualDice) return;
    const timer = globalThis.setTimeout(() => { void roll(match); }, motion.leadMs ?? 0);
    return () => globalThis.clearTimeout(timer);
  }, [busy, canDouble, canRoll, error, finish, match, motion.leadMs, roll, settings.autoRoll]);

  const playerMoving = Boolean(match && game?.phase === 'move' && game.side === 'player' && !match.offerBy && !match.result);
  useEffect(() => {
    if (!finish || !match || busy || error || match.offerBy || match.manualDice) return;
    let cancelled = false;
    const timer = globalThis.setTimeout(async () => {
      if (finish === 'guaranteed' && !guaranteedSingleGame(match)) {
        setFinish(undefined);
        return;
      }
      if (canRoll && !canDouble) {
        await roll(match, undefined, { automation: finish });
      } else if (playerMoving && match.game.phase === 'move' && !match.game.steps.length) {
        const game = match.game;
        const steps = finish === 'guaranteed'
          ? legalTurns(game.board, 'player', game.dice)[0].steps
          : (await chooseOpponentTurn(game, { ...match, profileId: undefined, strength: undefined })).steps;
        if (cancelled) return;
        const actions: MatchAction[] = steps.map(step => ({ type: 'game', action: { type: 'move', ...step } }));
        actions.push({ type: 'game', action: { type: 'confirm' } });
        const next = actions.reduce(applyMatch, match);
        if (next.game.phase !== 'move') await commit(match, next, actions, { automation: finish });
      }
    }, 140);
    return () => {
      cancelled = true;
      globalThis.clearTimeout(timer);
    };
  }, [busy, canDouble, canRoll, commit, error, finish, match, playerMoving, roll]);
  const choices = useMemo(() => playerMoving && game?.phase === 'move' ? checkerChoices(game) : undefined, [game, playerMoving]);
  const sources = new Set(choices?.moves.map(move => move.from));
  const selected = sources.has('bar') ? 'bar' : selectedSource !== null && sources.has(selectedSource) ? selectedSource : null;
  const destinations = new Set(selected === null ? [] : choices?.paths.get(selected)?.keys());
  const visible = playback?.match === match ? playback : undefined;
  const trace = turnCue?.id === match?.id && turnCue?.gameNumber === match?.gameNumber && turnCue?.turn === game?.turn ? turnCue : undefined;

  async function action(nextAction: MatchAction) {
    if (!match || busy) return;
    const next = applyMatch(match, nextAction);
    if (await commit(match, next, [nextAction])) setSelected(null);
  }

  async function tapSpot(spot: MoveSource | 'off') {
    if (!match || busy || !playerMoving) return;
    const path = selected !== null && spot !== 'bar' ? choices?.paths.get(selected)?.get(spot) : undefined;
    if (path?.length) {
      const actions: MatchAction[] = path.map(step => ({ type: 'game', action: { type: 'move', ...step } }));
      const changed = actions.reduce(applyMatch, match);
      if (await commit(match, changed, actions)) setSelected(typeof spot === 'number' ? spot : null);
      return;
    }
    setSelected(spot !== 'off' && sources.has(spot) && spot !== selected ? spot : null);
  }

  function selectMode(next: CareerMode) {
    if (next === mode || busy) return;
    setSelected(null);
    setPlayback(undefined);
    setOpeningTie(undefined);
    setFinish(undefined);
    setError('');
    setMode(next);
  }

  async function start(opponent: CareerOpponent, length: MatchLength, strength: number, manualDice = false) {
    if (!storage) return;
    const profileId = opponent.id === 'open-sage' ? undefined : opponent.id;
    const id = globalThis.crypto?.randomUUID?.() ?? `browser-${Date.now()}-${Math.random().toString(36).slice(2)}`;
    const newMatch = createMatch(id, mode === 'career' ? 5 : length, profileId, profileId ? strength : undefined);
    const active = manualDice && mode === 'practice' ? { ...newMatch, manualDice: true as const } : newMatch;
    if (await transaction(() => storage.start(mode, active, opponent))) {
      setOpeningTie(undefined);
      setSelected(null);
      setPlayback(undefined);
    }
  }

  async function resign() {
    if (!storage || !match || matchWinner(match)) return;
    await transaction(() => storage.resign(mode, match.id, Date.now()));
  }

  function retry() {
    if (!storage || error.startsWith('Another Matchroom tab')) {
      window.location.reload();
      return;
    }
    setError('');
    if (!snapshot) {
      void storage?.load().then(setSnapshot, () => setError('Could not read your saved matches.'));
    }
  }

  function updateSettings(patch: Partial<WebSettings>) {
    const next = { ...settings, ...patch };
    saveWebSettings(next);
    setSettings(next);
  }

  function requestFinish() {
    if (!match || match.result || match.manualDice || match.offerBy ||
      (match.game.phase === 'move' && match.game.steps.length)) return;
    if (guaranteed || mode === 'practice') {
      setFinish({ id: match.id, game: match.gameNumber, method: guaranteed ? 'guaranteed' : 'assisted' });
    }
  }

  return {
    mode, selectMode, snapshot, storage, settings, updateSettings, match, rival, busy, error,
    retry,
    winner: match ? matchWinner(match) : null,
    canRoll, canDouble, playerMoving, sources, destinations, selected, tapSpot,
    action, roll: (dice?: Roll) => match && canRoll && !busy ? roll(match, dice, { manual: Boolean(dice) }) : undefined,
    start, resign, openingTie,
    opponentThinking: match ? opponentActs(match) : false,
    position: visible?.board ?? game?.board,
    flight: visible?.flight,
    lastMove: visible?.trace ?? trace?.step,
    diceUsed: visible?.diceUsed ?? (game?.phase === 'move' ? game.steps : []),
    fallback: trace?.fallback,
    canConfirm: playerMoving && choices?.moves.length === 0,
    finish, guaranteed, requestFinish, cancelFinish: () => setFinish(undefined),
    canFinish: Boolean(match && !match.manualDice && !match.offerBy && !match.result &&
      (match.game.phase !== 'move' || !match.game.steps.length) &&
      (guaranteed || mode === 'practice')),
  };
}
