"""Replay the Arkadium MAT archive into local, match-grouped decision data."""
from __future__ import annotations

import argparse
from collections import Counter
from dataclasses import dataclass
import hashlib
import json
from pathlib import Path
import re
from typing import Any
from zipfile import ZipFile

import bgbot_cpp

START = (0, -2, 0, 0, 0, 0, 5, 0, 3, 0, 0, 0, -5, 5, 0, 0, 0, -3, 0, -5, 0, 0, 0, 0, 2, 0)
HEADER = re.compile(r'^;\s*\[(\w+)\s+"([^"]*)"\]$')
MATCH = re.compile(r'^(\d+) point match$')
GAME = re.compile(r'^Game (\d+)$')
SCORE = re.compile(r'^pl1\s*:\s*(\d+)\s+pl2\s*:\s*(\d+)$')
ROW = re.compile(r'^\s*(\d+)\)(.*)$')
EVENT_START = re.compile(r'(?<!\S)(?:[1-6]{2}:|Doubles\b|Takes\b|Drops\b|Wins\b)')
MOVE = re.compile(r'([1-9]|1\d|2[0-5])/(\d|1\d|2[0-4])(\*)?')
ROLL = re.compile(r'([1-6])([1-6]):\s*(.*)')
OFFER = re.compile(r'Doubles\s*=>\s*(\d+)')
WIN = re.compile(r'Wins (\d+) points?( and the match)?')
RESULT = re.compile(r'pl([12])\+(\d+)')


class InvalidMatch(ValueError):
    """An ambiguous, structurally invalid, or incomplete trajectory."""


@dataclass(frozen=True)
class Event:
    kind: str
    side: int
    data: tuple[Any, ...] = ()


@dataclass
class Game:
    number: int
    score: tuple[int, int] | None
    events: list[Event]


@dataclass
class Match:
    target: int
    cube_limit: int
    date: str | None
    result: tuple[int, int]
    games: list[Game]


def parse_event(side: int, label: str) -> Event:
    if roll := ROLL.fullmatch(label):
        steps = []
        for word in roll[3].split():
            move = MOVE.fullmatch(word)
            if not move:
                raise InvalidMatch('unsupported move notation')
            steps.append((int(move[1]), int(move[2]), bool(move[3])))
        return Event('roll', side, ((int(roll[1]), int(roll[2])), tuple(steps)))
    if offer := OFFER.fullmatch(label):
        return Event('offer', side, (int(offer[1]),))
    if label in ('Takes', 'Drops'):
        return Event('take' if label == 'Takes' else 'drop', side)
    if win := WIN.fullmatch(label):
        return Event('win', side, (int(win[1]), bool(win[2])))
    raise InvalidMatch('unsupported event notation')


def parse_mat(document: str) -> Match:
    headers: dict[str, str] = {}
    target = None
    games: list[Game] = []
    row_number = 0
    for line in document.splitlines():
        trimmed = line.strip()
        if not trimmed:
            continue
        if trimmed.startswith(';'):
            if header := HEADER.fullmatch(trimmed):
                headers[header[1]] = header[2]
            continue
        if length := MATCH.fullmatch(trimmed):
            if target is not None or games:
                raise InvalidMatch('unexpected match header')
            target = int(length[1])
            continue
        if game := GAME.fullmatch(trimmed):
            if target is None or int(game[1]) != len(games) + 1:
                raise InvalidMatch('unexpected game number')
            games.append(Game(int(game[1]), None, []))
            row_number = 0
            continue
        if not games:
            raise InvalidMatch('missing game header')
        current = games[-1]
        if score := SCORE.fullmatch(trimmed):
            if current.score is not None or current.events:
                raise InvalidMatch('unexpected score header')
            current.score = (int(score[1]), int(score[2]))
            continue
        if current.score is None:
            raise InvalidMatch('missing score header')
        if WIN.fullmatch(trimmed):
            current.events.append(parse_event(1 if len(line) - len(line.lstrip()) < 20 else 2, trimmed))
            continue
        row = ROW.fullmatch(line)
        if row is None or int(row[1]) != row_number + 1:
            raise InvalidMatch('invalid row numbering')
        row_number += 1
        content = row[2]
        starts = [match.start() for match in EVENT_START.finditer(content)]
        if not starts or len(starts) > 2 or content[:starts[0]].strip():
            raise InvalidMatch('invalid event columns')
        sides = [1 if start < 20 else 2 for start in starts]
        if len(set(sides)) != len(sides):
            raise InvalidMatch('ambiguous event columns')
        for index, (side, start) in enumerate(zip(sides, starts)):
            end = starts[index + 1] if index + 1 < len(starts) else len(content)
            current.events.append(parse_event(side, content[start:end].strip()))

    result = RESULT.fullmatch(headers.get('RE', ''))
    if not result:
        raise InvalidMatch('void or missing match result')
    cube_limit = headers.get('CubeLimit', '')
    if target is None or target < 1 or not games or not cube_limit.isdigit():
        raise InvalidMatch('incomplete match metadata')
    limit = int(cube_limit)
    if limit < 1 or limit & (limit - 1):
        raise InvalidMatch('invalid cube limit')
    return Match(target, limit, headers.get('EventDate'), (int(result[1]), int(result[2])), games)


def match_id(match: Match) -> str:
    """Canonicalize decoded play, including duplicates with player columns swapped."""
    def canonical(swap: bool) -> str:
        games = [
            (
                game.score[::-1] if swap and game.score is not None else game.score,
                [(event.kind, 3 - event.side if swap else event.side, event.data) for event in game.events],
            )
            for game in match.games
        ]
        return json.dumps((match.target, games), separators=(',', ':'))
    return hashlib.sha256(min(canonical(False), canonical(True)).encode()).hexdigest()


def checker_turn(board: tuple[int, ...], dice: tuple[int, int], steps: tuple) -> tuple[tuple[int, ...], int]:
    legal = [tuple(endpoint) for endpoint in bgbot_cpp.possible_moves(board, *dice)]
    if not legal:
        legal = [board]
    position = list(board)
    initial_dice = dice * 2 if dice[0] == dice[1] else tuple(sorted(dice))
    remaining = {initial_dice}
    for source, target, hit in steps:
        if target >= source or position[source] < 1 or (position[25] and source != 25):
            raise InvalidMatch('illegal checker move')
        if target and (position[target] <= -2 or hit != (position[target] == -1)):
            raise InvalidMatch('illegal hit or blocked point')
        if not target and (hit or any(count > 0 for count in position[7:])):
            raise InvalidMatch('illegal bearoff')

        distance = source - target
        oversize_allowed = not target and not any(count > 0 for count in position[source + 1:])
        next_remaining = set()
        for unused in remaining:
            for die in set(unused):
                if die == distance or (oversize_allowed and die > distance):
                    available = list(unused)
                    available.remove(die)
                    next_remaining.add(tuple(available))
        if not next_remaining:
            raise InvalidMatch('checker move does not match dice')
        remaining = next_remaining

        position[source] -= 1
        if target:
            if hit:
                position[0] += 1
                position[target] = 0
            position[target] += 1
    endpoint = tuple(position)
    if endpoint not in legal:
        raise InvalidMatch('checker endpoint not legal for full roll')
    # Identical bear-off endpoints can be reachable using different amounts
    # of dice. Validate the logged individual steps as well as the endpoint.
    if steps and len(steps) < len(initial_dice):
        if can_spend_dice(board, initial_dice, len(steps) + 1):
            raise InvalidMatch('checker turn left a usable die')
        if len(steps) == 1 and dice[0] != dice[1] and (min(dice),) not in remaining:
            if bgbot_cpp.possible_single_die_moves(board, max(dice)):
                raise InvalidMatch('checker turn did not use the higher die')
    return endpoint, len(legal)


def can_spend_dice(board: tuple[int, ...], unused: tuple[int, ...], count: int) -> bool:
    if count == 0:
        return True
    for die in set(unused):
        remaining = list(unused)
        remaining.remove(die)
        for move in bgbot_cpp.possible_single_die_moves(board, die):
            if can_spend_dice(tuple(move['board']), tuple(remaining), count - 1):
                return True
    return False


def cube_available(side, expected, target, score, stake, owner, limit, crawford, opening):
    return (
        expected == side and not opening and not crawford and target > 1
        and owner in (None, side) and stake < target - score[side - 1] and stake * 2 <= limit
    )


def replay(match: Match) -> tuple[list[dict], list[dict], Counter]:
    checker: list[dict] = []
    cube: list[dict] = []
    counts: Counter = Counter()
    score = (0, 0)
    crawford_used = False
    match_finished = False
    for game in match.games:
        if match_finished:
            raise InvalidMatch('extra game after match end')
        if game.score != score:
            raise InvalidMatch('score does not match previous games')
        position = START
        stake = 1
        owner = None
        expected = None
        offer = None
        just_accepted = False
        terminal = None
        result = None
        crawford = match.target > 1 and not crawford_used and max(score) == match.target - 1
        if crawford:
            crawford_used = True
        counts['crawford_games'] += int(crawford)

        def context(side: int) -> dict:
            board = position if side == 1 else tuple(bgbot_cpp.flip_board(position))
            return {
                'side': side, 'board': board,
                'away': (match.target - score[side - 1], match.target - score[2 - side]),
                'cube': stake,
                'owner': 0 if owner is None else (1 if owner == side else 2),
                'crawford': crawford,
            }

        for event in game.events:
            if result is not None:
                raise InvalidMatch('event after game result')
            side = event.side
            if event.kind == 'win':
                points, ends_match = event.data
                if terminal != (side, points):
                    raise InvalidMatch('unverified game result or resignation')
                updated = list(score)
                updated[side - 1] += points
                score = tuple(updated)
                match_finished = score[side - 1] >= match.target
                if ends_match != match_finished:
                    raise InvalidMatch('match end marker disagrees with score')
                result = (side, score[side - 1])
                continue
            if terminal is not None:
                raise InvalidMatch('event after terminal position')

            if event.kind in ('take', 'drop'):
                if offer is None or side != 3 - offer:
                    raise InvalidMatch('unexpected double response')
                cube.append({**context(offer), 'action': event.kind, 'perspective': 'offerer'})
                if event.kind == 'drop':
                    terminal = (offer, stake)
                else:
                    owner = side
                    stake *= 2
                    just_accepted = True
                offer = None
                continue
            if offer is not None:
                raise InvalidMatch('double without response')

            opening = expected is None
            available = cube_available(side, expected, match.target, score, stake, owner, match.cube_limit, crawford, opening)
            if event.kind == 'offer':
                if not available or event.data[0] != stake * 2:
                    raise InvalidMatch('illegal recorded double')
                cube.append({**context(side), 'action': 'offer', 'perspective': 'offerer'})
                offer = side
                continue
            if not opening and side != expected:
                raise InvalidMatch('checker turn out of order')
            dice, steps = event.data
            if opening and dice[0] == dice[1]:
                raise InvalidMatch('double on opening roll')
            current = context(side)
            endpoint, legal_count = checker_turn(current['board'], dice, steps)
            if available and not just_accepted:
                cube.append({**current, 'action': 'hold', 'perspective': 'offerer'})
            just_accepted = False
            counts['checker_turns'] += 1
            if not steps:
                counts['blocked_turns'] += 1
            if legal_count > 1:
                checker.append({**current, 'dice': dice, 'chosen': endpoint, 'legal_count': legal_count})
            else:
                counts['single_endpoint_turns'] += 1
            if steps and any(target == 0 for _, target, _ in steps):
                outcome = bgbot_cpp.check_game_over(endpoint)
                if outcome < 0:
                    raise InvalidMatch('invalid terminal board')
                if outcome:
                    terminal = (side, outcome * stake)
            position = endpoint if side == 1 else tuple(bgbot_cpp.flip_board(endpoint))
            expected = 3 - side
        if result is None:
            raise InvalidMatch('incomplete game')
        counts['games'] += 1
    if not match_finished or result != match.result:
        raise InvalidMatch('incomplete match or result header mismatch')
    return checker, cube, counts


def split_for(group: str) -> str:
    return 'holdout' if int(group[:8], 16) % 5 == 0 else 'train'


def run(archive: Path, decisions: Path, audit_path: Path, cube_decisions: Path | None = None) -> dict:
    counts: Counter = Counter()
    exclusions: Counter = Counter()
    splits = {key: Counter() for key in ('train', 'holdout')}
    cube_actions: Counter = Counter()
    seen: set[str] = set()
    with ZipFile(archive) as zf, decisions.open('w', encoding='utf-8') as output:
        cube_output = cube_decisions.open('w', encoding='utf-8') if cube_decisions else None
        try:
            for member in zf.infolist():
                if member.is_dir() or not member.filename.lower().endswith('.mat'):
                    continue
                counts['mat_members'] += 1
                try:
                    match = parse_mat(zf.read(member).decode('utf-8-sig'))
                    group = match_id(match)
                    if group in seen:
                        counts['duplicate_matches'] += 1
                        continue
                    checker, cube, local = replay(match)
                except UnicodeDecodeError:
                    exclusions['invalid encoding'] += 1
                    continue
                except InvalidMatch as error:
                    exclusions[str(error)] += 1
                    continue
                seen.add(group)
                split = split_for(group)
                metadata = {'group': group, 'split': split, 'date': match.date}
                for row in checker:
                    output.write(json.dumps({**metadata, **row}, separators=(',', ':')) + '\n')
                for row in cube:
                    cube_actions[row['action']] += 1
                    if cube_output:
                        cube_output.write(json.dumps({**metadata, **row}, separators=(',', ':')) + '\n')
                counts.update(local)
                counts['accepted_matches'] += 1
                counts['checker_decisions'] += len(checker)
                splits[split].update({'matches': 1, 'checker_decisions': len(checker)})
        finally:
            if cube_output:
                cube_output.close()

    with archive.open('rb') as source:
        checksum = hashlib.file_digest(source, 'sha256').hexdigest()
    counts.setdefault('duplicate_matches', 0)
    audit = {
        'archive_sha256': checksum,
        'counts': dict(counts),
        'excluded': dict(exclusions),
        'split': {key: dict(values) for key, values in splits.items()},
        'cube_actions': dict(cube_actions),
    }
    audit_path.write_text(json.dumps(audit, indent=2, sort_keys=True) + '\n', encoding='utf-8')
    return audit


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('archive', type=Path)
    parser.add_argument('--decisions', type=Path, required=True)
    parser.add_argument('--audit', type=Path, required=True)
    parser.add_argument('--cube-decisions', type=Path)
    args = parser.parse_args()
    audit = run(args.archive, args.decisions, args.audit, args.cube_decisions)
    print(json.dumps(audit, indent=2, sort_keys=True))


if __name__ == '__main__':
    main()
