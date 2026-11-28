export const topLeft = [13, 14, 15, 16, 17, 18];
export const topRight = [19, 20, 21, 22, 23, 24];
export const bottomLeft = [12, 11, 10, 9, 8, 7];
export const bottomRight = [6, 5, 4, 3, 2, 1];

export function boardMetrics(availableWidth: number, availableHeight: number) {
  const width = Math.max(2, Math.min(availableWidth, availableHeight * 2));
  const height = Math.max(4, Math.min(availableHeight, width * 1.42));
  const rowHeight = (height - 4) / 2;
  const column = (width - 2) / 15.2;
  const tray = column * 0.85;
  const barWidth = column * 1.5;
  const divider = 2;
  return {
    height,
    width,
    column,
    tray,
    barWidth,
    divider,
    barLeft: 1 + tray + 6 * column,
    rowHeight,
    checker: Math.max(0, Math.min(column * 0.92, (rowHeight - 28) / 5)),
  };
}

export type BoardMetrics = ReturnType<typeof boardMetrics>;
import { type MoveSource, type Side } from '../../game/rules';

export function boardTargetAt(
  metrics: BoardMetrics,
  x: number,
  y: number,
  mirrored = false,
): { side: Side; point: MoveSource | 'off' } | undefined {
  const { width, height, rowHeight, barLeft, barWidth, column, tray } = metrics;
  if (mirrored) x = width - x;
  if (x <= 1 || x >= width - 1 || y <= 1 || y >= height - 1) return;
  if (y >= rowHeight + 1 && y < rowHeight + 3) return;
  const top = y < rowHeight + 1;
  const side = top ? 'opponent' : 'player';
  if (x < tray + 1) return top ? { side, point: 'off' } : undefined;
  if (x >= width - tray - 1) return top ? undefined : { side, point: 'off' };
  if (x >= barLeft && x < barLeft + barWidth) return { side, point: 'bar' };
  const left = x < barLeft;
  const group = top
    ? left
      ? topLeft
      : topRight
    : left
    ? bottomLeft
    : bottomRight;
  const point =
    group[Math.floor((x - (left ? 1 + tray : barLeft + barWidth)) / column)];
  return point === undefined ? undefined : { side, point };
}
