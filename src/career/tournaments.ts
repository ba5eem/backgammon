import {
  getRosterOpponent,
  roster,
  type RosterOpponent,
} from '../opponents/roster';
import { type MatchRecord } from './progression';

export const playerEntrant = 'player';
export const tournamentFormats = [
  { id: 'club', title: 'Club Championship', size: 8 },
  { id: 'invitational', title: 'Invitational', size: 16 },
  { id: 'masters', title: 'Masters Cup', size: 32 },
  { id: 'grand', title: 'Grand Championship', size: 64 },
  { id: 'gauntlet', title: 'Gauntlet', size: 6 },
] as const;
export type TournamentKind = (typeof tournamentFormats)[number]['id'];

type Pair = {
  left: string;
  right: string;
  winner?: string;
  simulated: boolean;
  matchId?: string;
  score?: MatchRecord['score'];
};

export type Tournament = {
  version: 1;
  id: string;
  kind: TournamentKind;
  createdAt: number;
  entrants: string[];
  rounds: Pair[][];
  status: 'active' | 'won' | 'lost';
  currentMatchId?: string;
  champion?: string;
  endedAt?: number;
};

function draw(seed: string) {
  const modulus = 2147483647;
  let state = 1;
  for (const char of seed) {
    state = (state * 48271 + char.charCodeAt(0)) % modulus;
  }
  return ((state * 48271) % modulus) / modulus;
}

function bracketRound(entrants: string[], seed: string): Pair[] {
  const pairs: Pair[] = [];
  for (let index = 0; index < entrants.length; index += 2) {
    const left = entrants[index];
    const right = entrants[index + 1];
    if (left === playerEntrant || right === playerEntrant) {
      pairs.push({ left, right, simulated: false });
      continue;
    }
    const leftRating = getRosterOpponent(left)!.rating;
    const rightRating = getRosterOpponent(right)!.rating;
    const leftChance = 1 / (1 + 10 ** ((rightRating - leftRating) / 400));
    const winner = draw(`${seed}:${left}:${right}`) < leftChance ? left : right;
    pairs.push({ left, right, winner, simulated: true });
  }
  return pairs;
}

export function createTournament(
  kind: TournamentKind,
  id: string,
  createdAt: number,
): Tournament {
  const format = tournamentFormats.find(item => item.id === kind)!;
  const sortedRoster = roster
    .map(opponent => ({ opponent, seed: draw(`${id}:entry:${opponent.id}`) }))
    .sort((a, b) => a.seed - b.seed)
    .map(entry => entry.opponent);
  const opponents =
    kind === 'gauntlet'
      ? [0, 1, 2].flatMap(tier =>
          sortedRoster
            .filter(item => item.tier === tier)
            .slice(0, tier === 2 ? 1 : 2),
        )
      : sortedRoster.slice(0, format.size - 1);
  const entrants = [playerEntrant, ...opponents.map(item => item.id)];
  return {
    version: 1,
    id,
    kind,
    createdAt,
    entrants,
    rounds: [
      bracketRound(
        kind === 'gauntlet' ? entrants.slice(0, 2) : entrants,
        `${id}:0`,
      ),
    ],
    status: 'active',
  };
}

export function currentTournamentOpponent(
  tournament: Tournament,
): RosterOpponent | undefined {
  if (tournament.status !== 'active') return;
  const playerPair = tournament.rounds
    .at(-1)
    ?.find(pair => !pair.simulated && !pair.winner);
  if (playerPair)
    return getRosterOpponent(
      playerPair.left === playerEntrant ? playerPair.right : playerPair.left,
    );
}

export function attachTournamentMatch(
  tournament: Tournament,
  matchId: string,
): Tournament {
  if (
    !matchId ||
    tournament.currentMatchId ||
    !currentTournamentOpponent(tournament)
  )
    return tournament;
  return { ...tournament, currentMatchId: matchId };
}

export function advanceTournament(
  tournament: Tournament,
  match: MatchRecord,
): Tournament {
  if (tournament.currentMatchId !== match.id || match.mode !== 'career')
    return tournament;
  const opponent = currentTournamentOpponent(tournament);
  if (!opponent || opponent.id !== match.opponentId) return tournament;

  const won = match.winner === 'player';
  const winner = won ? playerEntrant : opponent.id;
  const prior = tournament.rounds.slice(0, -1);
  const played = tournament.rounds
    .at(-1)!
    .map(pair =>
      pair.simulated
        ? pair
        : { ...pair, winner, matchId: match.id, score: match.score },
    );
  const rounds = [...prior, played];
  const next = { ...tournament, currentMatchId: undefined, rounds };
  if (tournament.kind === 'gauntlet') {
    const challenger = tournament.entrants[rounds.length + 1];
    if (won && challenger) {
      rounds.push(
        bracketRound(
          [playerEntrant, challenger],
          `${tournament.id}:${rounds.length}`,
        ),
      );
      return next;
    }
    return {
      ...next,
      status: won ? 'won' : 'lost',
      endedAt: match.endedAt,
      champion: won ? playerEntrant : undefined,
    };
  }

  let finalists = played.map(pair => pair.winner!);
  while (finalists.length > 1) {
    const round = bracketRound(finalists, `${tournament.id}:${rounds.length}`);
    rounds.push(round);
    if (won) return next;
    finalists = round.map(pair => pair.winner!);
  }
  return {
    ...next,
    status: won ? 'won' : 'lost',
    champion: finalists[0],
    endedAt: match.endedAt,
  };
}

function fields(value: unknown): value is Record<string, unknown> {
  return value !== null && typeof value === 'object' && !Array.isArray(value);
}

export function isTournament(value: unknown): value is Tournament {
  if (
    !fields(value) ||
    value.version !== 1 ||
    typeof value.id !== 'string' ||
    !value.id ||
    !Number.isFinite(value.createdAt)
  )
    return false;
  const format = tournamentFormats.find(item => item.id === value.kind);
  if (
    !format ||
    !Array.isArray(value.entrants) ||
    value.entrants.length !== format.size ||
    value.entrants[0] !== playerEntrant ||
    new Set(value.entrants).size !== format.size ||
    !value.entrants
      .slice(1)
      .every(id => typeof id === 'string' && getRosterOpponent(id))
  )
    return false;
  const entrants = new Set(value.entrants);
  if (
    !Array.isArray(value.rounds) ||
    value.rounds.length < 1 ||
    value.rounds.length >
      (format.id === 'gauntlet' ? 5 : Math.log2(format.size))
  )
    return false;
  const active = value.status === 'active';
  if (!active && value.status !== 'won' && value.status !== 'lost')
    return false;
  if (active ? value.endedAt !== undefined : !Number.isFinite(value.endedAt))
    return false;
  if (
    value.currentMatchId !== undefined &&
    (!active ||
      typeof value.currentMatchId !== 'string' ||
      !value.currentMatchId)
  )
    return false;
  if (value.champion !== undefined && (!entrants.has(value.champion) || active))
    return false;
  if (value.status === 'won' && value.champion !== playerEntrant) return false;

  const roundCount = value.rounds.length;
  return value.rounds.every((round, index) => {
    const expectedPairs =
      format.id === 'gauntlet' ? 1 : format.size / 2 ** (index + 1);
    if (!Array.isArray(round) || round.length !== expectedPairs) return false;
    const pending = active && index === roundCount - 1;
    let unfinished = 0;
    const seen = new Set();
    for (const pair of round) {
      if (
        !fields(pair) ||
        !entrants.has(pair.left) ||
        !entrants.has(pair.right) ||
        pair.left === pair.right ||
        seen.has(pair.left) ||
        seen.has(pair.right)
      )
        return false;
      seen.add(pair.left);
      seen.add(pair.right);
      const simulated =
        pair.left !== playerEntrant && pair.right !== playerEntrant;
      if (pair.simulated !== simulated) return false;
      if (pair.winner === undefined) {
        if (
          !pending ||
          simulated ||
          pair.matchId !== undefined ||
          pair.score !== undefined
        )
          return false;
        unfinished += 1;
        continue;
      }
      if (pair.winner !== pair.left && pair.winner !== pair.right) return false;
      if (simulated) {
        if (pair.matchId !== undefined || pair.score !== undefined)
          return false;
      } else {
        if (
          typeof pair.matchId !== 'string' ||
          !pair.matchId ||
          !fields(pair.score) ||
          !Number.isInteger(pair.score.player) ||
          !Number.isInteger(pair.score.opponent)
        )
          return false;
      }
    }
    return unfinished === (pending ? 1 : 0);
  });
}
