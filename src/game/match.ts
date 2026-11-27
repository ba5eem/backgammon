import { otherSide, type Side } from './rules';
import {
  applyAction,
  createGame,
  type GameAction,
  type GameState,
} from './state';

export const matchLengths = [1, 3, 5, 7] as const;
export type MatchLength = (typeof matchLengths)[number];
export type MatchState = {
  id: string;
  profileId?: string;
  strength?: number;
  manualDice?: true;
  target: MatchLength;
  score: Record<Side, number>;
  gameNumber: number;
  game: GameState;
  cube: { value: number; owner: Side | null };
  crawford: 'available' | 'active' | 'used';
  offerBy: Side | null;
  result: {
    winner: Side;
    points: number;
    reason: 'single' | 'gammon' | 'backgammon' | 'drop' | 'resign';
  } | null;
};

export type MatchAction =
  | { type: 'game'; action: GameAction }
  | { type: 'offer' | 'take' | 'drop'; side: Side }
  | { type: 'resign-game'; side: Side }
  | { type: 'next-game' };

function freshCube(): MatchState['cube'] {
  return { value: 1, owner: null };
}

export function createMatch(
  id: string,
  target: MatchLength = 5,
  profileId?: string,
  strength?: number,
): MatchState {
  return {
    id,
    ...(profileId === undefined ? {} : { profileId }),
    ...(strength === undefined ? {} : { strength }),
    target,
    score: { player: 0, opponent: 0 },
    gameNumber: 1,
    game: createGame(),
    cube: freshCube(),
    crawford: 'available',
    offerBy: null,
    result: null,
  };
}

export function matchWinner(match: MatchState): Side | null {
  return match.result && match.score[match.result.winner] >= match.target
    ? match.result.winner
    : null;
}

export function canOfferDouble(match: MatchState, side: Side): boolean {
  return (
    !match.result &&
    !match.offerBy &&
    match.target > 1 &&
    match.crawford !== 'active' &&
    match.game.phase === 'roll' &&
    match.game.side === side &&
    (!match.cube.owner || match.cube.owner === side) &&
    match.cube.value < match.target - match.score[side]
  );
}

function scoreGame(
  match: MatchState,
  winner: Side,
  reason: NonNullable<MatchState['result']>['reason'],
): MatchState {
  const multiplier = reason === 'gammon' ? 2 : reason === 'backgammon' ? 3 : 1;
  const points = match.cube.value * multiplier;
  return {
    ...match,
    score: { ...match.score, [winner]: match.score[winner] + points },
    offerBy: null,
    result: { winner, reason, points },
  };
}

export function recordGame(match: MatchState, game: GameState): MatchState {
  if (match.offerBy || match.result || game === match.game) return match;
  const next = { ...match, game };
  if (game.phase !== 'finished') return next;
  const loser = otherSide(game.winner);
  if (game.board.off[loser] > 0) return scoreGame(next, game.winner, 'single');
  const home =
    game.winner === 'player'
      ? game.board.points.slice(0, 6)
      : game.board.points.slice(18);
  const inHome = home.some(point =>
    loser === 'player' ? point > 0 : point < 0,
  );
  return scoreGame(
    next,
    game.winner,
    game.board.bar[loser] > 0 || inHome ? 'backgammon' : 'gammon',
  );
}

export function applyMatch(match: MatchState, action: MatchAction): MatchState {
  if (action.type === 'next-game') {
    if (!match.result || matchWinner(match)) return match;
    let crawford = match.crawford;
    if (crawford === 'active') {
      crawford = 'used';
    } else if (
      crawford === 'available' &&
      Math.max(match.score.player, match.score.opponent) === match.target - 1
    ) {
      crawford = 'active';
    }
    return {
      ...match,
      game: createGame(),
      gameNumber: match.gameNumber + 1,
      cube: freshCube(),
      crawford,
      result: null,
    };
  }
  if (match.result) return match;
  if (action.type === 'resign-game') {
    return match.offerBy
      ? match
      : scoreGame(match, otherSide(action.side), 'resign');
  }
  if (action.type === 'offer') {
    return canOfferDouble(match, action.side)
      ? { ...match, offerBy: action.side }
      : match;
  }
  if (action.type === 'take' || action.type === 'drop') {
    if (!match.offerBy || match.offerBy === action.side) return match;
    return action.type === 'drop'
      ? scoreGame(match, match.offerBy, 'drop')
      : {
          ...match,
          offerBy: null,
          cube: { value: match.cube.value * 2, owner: action.side },
        };
  }
  return action.type === 'game' && !match.offerBy
    ? recordGame(match, applyAction(match.game, action.action))
    : match;
}
