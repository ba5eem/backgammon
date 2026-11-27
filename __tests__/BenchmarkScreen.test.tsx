import React from 'react';
import { act, create } from 'react-test-renderer';
import { BenchmarkScreen } from '../src/ui/benchmark/BenchmarkScreen';
import NativeEngine from '../specs/NativeBackgammonEngine';

jest.mock(
  'react-native-safe-area-context',
  () => require('react-native-safe-area-context/jest/mock').default,
);
jest.mock('../specs/NativeBackgammonEngine', () => ({
  __esModule: true,
  default: { analyze: jest.fn() },
}));

test('shows the Phase 1 engine benchmark', async () => {
  let view!: ReturnType<typeof create>;
  await act(() => {
    view = create(<BenchmarkScreen />);
  });
  expect(JSON.stringify(view.toJSON())).toContain('On-device engine benchmark');
  await act(() => view.unmount());
});

test('records censored timings and continues to later fixtures after native timeouts', async () => {
  jest
    .mocked(NativeEngine!.analyze)
    .mockImplementation(async (input: string) => {
      const { id, kind } = JSON.parse(input);
      if (/^2-Contact.*-[01]$/.test(id)) {
        throw Object.assign(new Error('native budget exceeded'), {
          code: 'ANALYSIS_TIMEOUT',
        });
      }
      return JSON.stringify({
        id,
        kind,
        elapsedMs: 4,
        analysis:
          kind === 'cube'
            ? { optimal_action: 'No Double', optimal_equity: 0 }
            : { moves: [{ board: [], equity: 0.15 }] },
      });
    });

  let view!: ReturnType<typeof create>;
  await act(() => {
    view = create(<BenchmarkScreen />);
  });
  await act(async () => {
    const button = view.root.findAll(
      node =>
        node.props.accessibilityRole === 'button' &&
        typeof node.props.onPress === 'function',
    )[0];
    expect(button).toBeDefined();
    await button.props.onPress();
  });
  const rendered = JSON.stringify(view.toJSON());
  expect(rendered).toContain('2 timed out');
  expect(rendered).toContain('>1,000 ms');
  expect(rendered).toContain('Bearoff 4–2');
  await act(() => view.unmount());
});
