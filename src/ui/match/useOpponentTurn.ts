import { useEffect, useEffectEvent, useState } from 'react';
import { Animated, Easing } from 'react-native';
import { type Roll } from '../../game/dice';
import {
  applyMatch,
  canOfferDouble,
  recordGame,
  type MatchAction,
  type MatchState,
} from '../../game/match';
import { type Board, type Move } from '../../game/rules';
import {
  chooseOpponentCube,
  chooseOpponentTurn,
  commitOpponentTurn,
} from '../../opponents/baseline';
import { type CheckerFlight } from './Board';
import { opponentMotion, playOpponentMoves } from './opponentMotion';
import { type CommitMatch } from './useActiveMatch';
import { type MatchAutomation } from '../../game/matchJournal';

type Playback = {
  source: MatchState;
  board: Board;
  steps: readonly Move[];
  flight?: CheckerFlight;
};

export function useOpponentTurn(
  match: MatchState | null | undefined,
  commit: CommitMatch,
  roll: () => Roll,
  motion: typeof opponentMotion | undefined,
  automation?: MatchAutomation,
) {
  const [playback, setPlayback] = useState<Playback>();
  const [lastTurn, setLastTurn] = useState<{
    matchId: string;
    gameNumber: number;
    dice: Roll;
    fallback: boolean;
    passed: boolean;
    step?: Move;
  }>();
  const waitingForMotion = match?.game.phase === 'move' && motion === undefined;
  const getMotion = useEffectEvent(() => motion);
  const getAutomation = useEffectEvent(() => automation);
  useEffect(() => {
    if (!match || match.result || waitingForMotion) return;
    const { game, offerBy } = match;
    const { moveMs, gapMs, leadMs, holdMs } = getMotion() ?? opponentMotion;
    const responding = offerBy === 'player';
    const moving =
      !offerBy &&
      (game.phase === 'roll' || game.phase === 'move') &&
      game.side === 'opponent';
    if (!responding && !moving) return;

    let cancelled = false;
    let cancelMotion: (() => void) | undefined;

    async function runTurn(current: MatchState) {
      if (responding) {
        const cube = await chooseOpponentCube(current, 'player');
        if (!cancelled) {
          const action: MatchAction = {
            type: cube.take ? 'take' : 'drop',
            side: 'opponent',
          };
          await commit(current, applyMatch(current, action), action);
        }
        return;
      }

      if (game.phase === 'roll') {
        const shouldDouble =
          canOfferDouble(current, 'opponent') &&
          (await chooseOpponentCube(current, 'opponent')).double;
        if (cancelled) return;
        const action: MatchAction = shouldDouble
          ? { type: 'offer', side: 'opponent' }
          : { type: 'game', action: { type: 'roll', dice: roll() } };
        await commit(current, applyMatch(current, action), action);
        return;
      }

      if (game.phase !== 'move') return;
      const decision = await chooseOpponentTurn(game, current);
      if (cancelled) return;
      const finished = commitOpponentTurn(game, game, decision);
      if (finished === game) return;
      const shown: Move[] = [];
      if (moveMs > 0 || leadMs) {
        await playOpponentMoves(game.board, decision.steps, {
          moveMs,
          gapMs,
          leadMs,
          holdMs,
          move(frame, duration) {
            if (cancelled) return Promise.resolve(false);
            if (duration === 0) {
              shown.push(frame.step);
              setPlayback({
                source: current,
                board: frame.next,
                steps: [...shown],
              });
              return Promise.resolve(true);
            }
            const progress = new Animated.Value(0);
            const timing = Animated.timing(progress, {
              toValue: 1,
              duration,
              easing: Easing.inOut(Easing.cubic),
              useNativeDriver: true,
            });
            setPlayback({
              source: current,
              board: frame.board,
              steps: [...shown],
              flight: { ...frame, progress },
            });
            return new Promise<boolean>(resolve => {
              // Mount the overlay before starting the native transform.
              const request = requestAnimationFrame(() => {
                cancelMotion = () => timing.stop();
                timing.start(({ finished: animated }) => {
                  cancelMotion = undefined;
                  if (animated && !cancelled) {
                    shown.push(frame.step);
                    setPlayback({
                      source: current,
                      board: frame.next,
                      steps: [...shown],
                    });
                  }
                  resolve(animated && !cancelled);
                });
              });
              cancelMotion = () => {
                cancelAnimationFrame(request);
                resolve(false);
              };
            });
          },
          pause(duration) {
            if (cancelled) return Promise.resolve(false);
            return new Promise<boolean>(resolve => {
              const timer = setTimeout(() => {
                cancelMotion = undefined;
                resolve(!cancelled);
              }, duration);
              cancelMotion = () => {
                clearTimeout(timer);
                resolve(false);
              };
            });
          },
        });
        if (cancelled) return;
      }

      setLastTurn({
        matchId: current.id,
        gameNumber: current.gameNumber,
        dice: game.dice,
        fallback: decision.fallback,
        passed: decision.steps.length === 0,
        step: decision.steps.at(-1),
      });
      const actions: MatchAction[] = decision.steps.map(step => ({
        type: 'game',
        action: { type: 'move', ...step },
      }));
      actions.push({ type: 'game', action: { type: 'confirm' } });
      const saved = await commit(
        current,
        recordGame(current, finished),
        undefined,
        { actions, automation: getAutomation() },
      );
      if (!saved && !cancelled) setPlayback(undefined);
    }

    runTurn(match);
    return () => {
      cancelled = true;
      cancelMotion?.();
    };
  }, [match, commit, roll, waitingForMotion]);

  return {
    playback: playback?.source === match ? playback : undefined,
    lastTurn:
      lastTurn &&
      lastTurn.matchId === match?.id &&
      lastTurn.gameNumber === match?.gameNumber
        ? lastTurn
        : undefined,
  };
}
