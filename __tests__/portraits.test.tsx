import React from 'react';
import { StyleSheet } from 'react-native';
import { act, create, type ReactTestRenderer } from 'react-test-renderer';
import { roster } from '../src/opponents/roster';
import { creatureDesign } from '../src/ui/portraits/creaturePortrait';
import { OpponentAvatar } from '../src/ui/portraits/OpponentAvatar';
import {
  portraitFor,
  portraitIdentity,
  opponentSpecies,
} from '../src/ui/portraits/portrait';

test('gives each calibrated opponent a distinct portrait without consuming gameplay randomness', () => {
  const random = jest.spyOn(Math, 'random');
  try {
    const identities = roster.map(({ id }) => portraitIdentity(id));
    const artwork = roster.map(({ id }) => portraitFor(id));
    expect(random).not.toHaveBeenCalled();
    expect(new Set(artwork.map(value => JSON.stringify(value))).size).toBe(100);

    for (const [index, left] of identities.entries()) {
      expect(left).not.toEqual(portraitIdentity('unknown'));
      for (const right of identities.slice(index + 1)) {
        // Compare only large, recognizable traits. Fine expression details do
        // not count toward the distance between two portraits.
        const distance = left
          .slice(0, 8)
          .filter((value, trait) => value !== right[trait]);
        expect(distance.length).toBeGreaterThanOrEqual(3);
      }
    }
  } finally {
    random.mockRestore();
  }
});

test('pins portrait identity by ID and covers the Open Sage fallback', () => {
  // Appearance tuple positions are a versioned format. Reordering the roster
  // or updating opponent ratings must never alter them. The rendered art
  // includes the human and creature designs for the full roster.
  const ids = ['open-sage', ...roster.map(opponent => opponent.id)].sort();
  const pinned = JSON.stringify(
    ids.map(id => [id, portraitIdentity(id), portraitFor(id)]),
  );
  let checksum = 0;
  for (const character of pinned) {
    checksum = (checksum * 31 + character.charCodeAt(0)) % 2147483647;
  }
  expect(checksum).toBe(206318976);
  expect(portraitFor(undefined)).toEqual(portraitFor('open-sage'));
  expect(portraitFor('retired-profile')).toEqual(portraitFor('open-sage'));
});

test('renders the same decorative avatar geometry at roster and profile sizes', async () => {
  let view!: ReactTestRenderer;
  await act(async () => {
    view = create(<OpponentAvatar opponentId="flint-v1" size={32} />);
  });
  const avatar = () =>
    view.root.findAllByProps({ testID: 'opponent-avatar' })[0];
  const style = () => StyleSheet.flatten(avatar().props.style);
  expect(avatar().props.accessibilityElementsHidden).toBe(true);
  expect(style().width).toBe(32);
  const count = avatar().props.children.length;
  await act(async () =>
    view.update(<OpponentAvatar opponentId="flint-v1" size={88} />),
  );
  expect(style().width).toBe(88);
  expect(avatar().props.children).toHaveLength(count);
  await act(async () => view.unmount());
});

test('represents 50 women and 50 men across the fictional roster', () => {
  expect(
    roster.filter(opponent => opponent.profile.gender === 'woman'),
  ).toHaveLength(50);
  expect(
    roster.filter(opponent => opponent.profile.gender === 'man'),
  ).toHaveLength(50);
  for (const tier of new Set(roster.map(opponent => opponent.tier))) {
    const inTier = roster.filter(opponent => opponent.tier === tier);
    expect(
      Math.abs(
        inTier.filter(opponent => opponent.profile.gender === 'woman').length -
          inTier.filter(opponent => opponent.profile.gender === 'man').length,
      ),
    ).toBeLessThanOrEqual(1);
  }
});

test('assigns one species to each of the five rated difficulty bands', () => {
  const groups = new Map([
    [0, 'human'],
    [0.28, 'amphibian'],
    [0.55, 'insectoid'],
    [0.78, 'avian'],
    [1, 'stone'],
  ]);
  for (const { id, strength } of roster) {
    expect(opponentSpecies(id)).toBe(groups.get(strength));
  }
  expect(new Set(roster.map(({ id }) => opponentSpecies(id))).size).toBe(5);
  expect(opponentSpecies('open-sage')).toBeUndefined();
});

test('gives all 100 opponents different portrait anatomy independently of color', () => {
  const aliens = roster.filter(({ id }) => opponentSpecies(id) !== 'human');
  const designs = aliens.map(({ id }) => creatureDesign(id));
  expect(designs.filter(Boolean)).toHaveLength(aliens.length);
  expect(
    new Set(designs.map(design => design?.slice(0, 2).join('/'))).size,
  ).toBe(aliens.length);

  const visibleShapes = roster.map(({ id }) =>
    portraitFor(id).shapes.map(({ x, y, width, height, radius, angle }) => [
      x,
      y,
      width,
      height,
      radius,
      angle,
    ]),
  );
  expect(
    new Set(visibleShapes.map(shapes => JSON.stringify(shapes))).size,
  ).toBe(100);
  expect(creatureDesign('open-sage')).toBeUndefined();
  expect(creatureDesign('constructor')).toBeUndefined();
});
