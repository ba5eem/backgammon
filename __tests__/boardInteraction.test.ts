import { boardMetrics, boardTargetAt } from '../src/ui/match/boardLayout';

test('drag targets use the same points, center bar and trays in both orientations', () => {
  const metrics = boardMetrics(360, 430);
  const { width, barLeft, barWidth, rowHeight, tray } = metrics;
  expect(boardTargetAt(metrics, 2, 40)).toEqual({
    side: 'opponent',
    point: 'off',
  });
  expect(boardTargetAt(metrics, width - 2, 40, true)).toEqual({
    side: 'opponent',
    point: 'off',
  });
  expect(
    boardTargetAt(metrics, barLeft + barWidth / 2, rowHeight + 25),
  ).toEqual({ side: 'player', point: 'bar' });
  expect(boardTargetAt(metrics, 2 + tray, 40)).toEqual({
    side: 'opponent',
    point: 13,
  });
  expect(boardTargetAt(metrics, width + 5, 40)).toBeUndefined();
});
