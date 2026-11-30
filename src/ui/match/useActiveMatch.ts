import { useCallback, useEffect, useRef, useState } from 'react';
import { AppState, NativeModules } from 'react-native';
import { type MatchState, type MatchAction } from '../../game/match';
import { isOpeningTie } from '../../game/matchJournal';
import { usePreferences } from '../preferences/PreferencesProvider';
import {
  InvalidMatchSave,
  type ActiveMatchStorage,
  type MatchSaveContext,
} from '../../storage/activeMatch';

type SaveOptions = Pick<
  MatchSaveContext,
  'actions' | 'rollSource' | 'automation'
>;
const timer = (globalThis as { performance?: { now(): number } }).performance;
const nowMs = () => timer?.now() ?? Date.now();
export type CommitMatch = (
  expected: MatchState | null,
  next: MatchState,
  action?: MatchAction,
  options?: SaveOptions,
) => Promise<boolean>;

export function useActiveMatch(storage: ActiveMatchStorage) {
  const { preferences } = usePreferences();
  const { diceSound, checkerSound, completionSound, haptics } = preferences;
  const [match, setMatch] = useState<MatchState | null>();
  const [doubleReply, setDoubleReply] = useState<{
    matchId: string;
    gameNumber: number;
    turn: number;
    side: 'player' | 'opponent';
  }>();
  const latest = useRef(match);
  const [loadingAttempt, setLoadingAttempt] = useState(0);
  const [problem, setProblem] = useState<'read' | 'invalid' | 'write'>();
  const [saving, setSaving] = useState(false);
  const nextWrite = useRef<{
    next: MatchState;
    context: MatchSaveContext;
  } | null>(null);
  const writing = useRef(false);
  const clock = useRef<{ start: number | null; buffered: number }>({
    start: null,
    buffered: 0,
  });

  useEffect(() => {
    clock.current = {
      start: AppState.currentState === 'active' ? nowMs() : null,
      buffered: 0,
    };
    const subscription = AppState.addEventListener('change', state => {
      const now = nowMs();
      if (clock.current.start !== null)
        clock.current.buffered += now - clock.current.start;
      clock.current.start = state === 'active' ? now : null;
    });
    return () => subscription.remove();
  }, [storage]);

  useEffect(() => {
    let cancelled = false;
    storage.load().then(
      loaded => {
        if (cancelled) return;
        latest.current = loaded;
        setMatch(loaded);
      },
      (error: unknown) => {
        if (cancelled) return;
        if (error instanceof InvalidMatchSave) {
          latest.current = null;
          setMatch(null);
          setProblem('invalid');
        } else {
          setProblem('read');
        }
      },
    );
    return () => {
      cancelled = true;
    };
  }, [storage, loadingAttempt]);

  const flush = useCallback(async () => {
    const pending = nextWrite.current;
    if (!pending || writing.current) return false;
    const { next, context } = pending;
    writing.current = true;
    setSaving(true);
    try {
      await storage.save(next, context);
      const actions =
        context.actions ?? (context.action ? [context.action] : []);
      const completed = !!next.result && !context.before?.result;
      const rolled = actions.some(
        action => action.type === 'game' && action.action.type === 'roll',
      );
      const moved = actions.some(
        action => action.type === 'game' && action.action.type === 'move',
      );
      if (completed || rolled || moved) {
        const sound = completed
          ? completionSound
          : rolled
          ? diceSound
          : checkerSound;
        if (sound || haptics) {
          try {
            NativeModules.MatchroomFeedback?.play(
              completed ? 2 : rolled ? 0 : 1,
              sound,
              haptics,
            );
          } catch {
            // Feedback cannot change the outcome of a completed save.
          }
        }
      }
      if (context.action?.type === 'take') {
        setDoubleReply({
          matchId: next.id,
          gameNumber: next.gameNumber,
          turn: next.game.turn,
          side: context.action.side,
        });
      }
      nextWrite.current = null;
      latest.current = next;
      setMatch(next);
      setProblem(undefined);
      return true;
    } catch {
      setProblem('write');
      return false;
    } finally {
      writing.current = false;
      setSaving(false);
    }
  }, [storage, diceSound, checkerSound, completionSound, haptics]);

  const commit = useCallback<CommitMatch>(
    (expected, next, action, options) => {
      if (
        latest.current !== expected ||
        (next === expected && !isOpeningTie(next, action)) ||
        nextWrite.current ||
        writing.current
      ) {
        return Promise.resolve(false);
      }
      const now = nowMs();
      const { start, buffered } = clock.current;
      const foregroundMs =
        expected && !expected.result
          ? Math.max(
              0,
              Math.round(buffered + (start === null ? 0 : now - start)),
            )
          : 0;
      clock.current = { start: start === null ? null : now, buffered: 0 };
      nextWrite.current = {
        next,
        context: {
          before: expected,
          action,
          ...options,
          ...(foregroundMs && { foregroundMs }),
        },
      };
      return flush();
    },
    [flush],
  );

  function retry() {
    if (problem === 'write') {
      flush();
    } else if (problem === 'read') {
      setProblem(undefined);
      setLoadingAttempt(attempt => attempt + 1);
    }
  }

  return { match, saving, problem, commit, retry, doubleReply };
}
