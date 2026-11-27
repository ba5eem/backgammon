import {
  advanceTournament,
  attachTournamentMatch,
  createTournament,
  currentTournamentOpponent,
  isTournament,
  playerEntrant,
  tournamentFormats,
} from '../src/career/tournaments';
import { type MatchRecord } from '../src/career/progression';

function result(
  id: string,
  opponentId: string,
  winner: MatchRecord['winner'] = 'player',
): MatchRecord {
  return {
    id,
    opponentId,
    opponentName: 'Opponent',
    opponentTier: 0,
    mode: 'career',
    winner,
    score: { player: 5, opponent: 2 },
    endedAt: 200,
    games: 4,
    resigned: false,
  };
}

test.each(tournamentFormats.filter(format => format.id !== 'gauntlet'))(
  'builds a deterministic $size-entrant bracket with one human match in each round',
  ({ id, size }) => {
    let tournament = createTournament(id, 'stable-id', 100);
    expect(createTournament(id, 'stable-id', 100)).toEqual(tournament);
    expect(new Set(tournament.entrants).size).toBe(size);
    expect(tournament.rounds[0].filter(pair => pair.simulated)).toHaveLength(
      size / 2 - 1,
    );
    while (tournament.status === 'active') {
      const opponent = currentTournamentOpponent(tournament)!;
      const matchId = `game-${tournament.rounds.length}`;
      const pending = attachTournamentMatch(tournament, matchId);
      const restored = JSON.parse(JSON.stringify(pending));
      expect(isTournament(restored)).toBe(true);
      expect(advanceTournament(restored, result('other-id', opponent.id))).toBe(
        restored,
      );
      tournament = advanceTournament(restored, result(matchId, opponent.id));
      expect(advanceTournament(tournament, result(matchId, opponent.id))).toBe(
        tournament,
      );
    }
    expect(tournament.status).toBe('won');
    expect(tournament.champion).toBe(playerEntrant);
    expect(tournament.rounds).toHaveLength(Math.log2(size));
  },
);

test('records elimination and resolves the rest of the bracket without inventing more player matches', () => {
  const created = createTournament('club', 'elimination', 100);
  const pending = attachTournamentMatch(created, 'loss');
  const opponent = currentTournamentOpponent(pending)!;
  const final = advanceTournament(
    pending,
    result('loss', opponent.id, 'opponent'),
  );
  expect(final.status).toBe('lost');
  expect(final.champion).not.toBe(playerEntrant);
  expect(final.rounds.flat().filter(pair => !pair.simulated)).toHaveLength(1);
  expect(currentTournamentOpponent(final)).toBeUndefined();
  expect(isTournament(JSON.parse(JSON.stringify(final)))).toBe(true);
});

test('gauntlet climbs the calibrated difficulty ladder and ignores unrelated Career results', () => {
  let tournament = createTournament('gauntlet', 'ladder', 100);
  const tiers: number[] = [];
  while (tournament.status === 'active') {
    const next = currentTournamentOpponent(tournament)!;
    tiers.push(next.tier);
    const matchId = `game-${tiers.length}`;
    const pending = attachTournamentMatch(tournament, matchId);
    expect(advanceTournament(pending, result(matchId, 'wrong-opponent'))).toBe(
      pending,
    );
    tournament = advanceTournament(pending, result(matchId, next.id));
  }
  expect(tiers).toEqual([0, 0, 1, 1, 2]);
  expect(tournament.status).toBe('won');
  expect(tournament.rounds.flat().every(pair => !pair.simulated)).toBe(true);
});
