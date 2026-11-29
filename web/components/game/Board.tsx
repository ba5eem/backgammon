'use client';

import { useLayoutEffect, useRef, type DragEventHandler, type ReactNode } from 'react';
import type {
  Board as Position,
  Move,
  MoveDestination,
  MoveSource,
  Side,
} from '@core/game/rules';
import styles from './board.module.css';

type Spot = number | `bar-${Side}` | `off-${Side}`;
type Theme = 'classic' | 'obsidian' | 'walnut' | 'ivory';
export type CheckerFlight = { step: Move; duration: number; key: string };

type BoardProps = {
  position: Position;
  selected?: MoveSource | null;
  sources?: ReadonlySet<MoveSource>;
  destinations?: ReadonlySet<MoveDestination>;
  onSpot?: (spot: MoveSource | 'off') => void;
  showNumbers?: boolean;
  theme?: Theme;
  flight?: CheckerFlight | null;
  lastMove?: Move | null;
  hideHints?: boolean;
};

const halfBoards = [
  [13, 14, 15, 16, 17, 18],
  [19, 20, 21, 22, 23, 24],
  [12, 11, 10, 9, 8, 7],
  [6, 5, 4, 3, 2, 1],
];

function Stack({
  side,
  count,
  concealLast,
}: {
  side: Side;
  count: number;
  concealLast?: boolean;
}) {
  const drawn = Math.min(count, 5);
  return (
    <span className={styles.stack} aria-hidden="true">
      <span className={styles.anchor} data-checker-anchor />
      {Array.from({ length: drawn }, (_, index) => (
        <span
          className={`${styles.checker} ${side === 'player' ? styles.playerChecker : styles.aiChecker}`}
          data-checker={side}
          data-hidden={concealLast && index === drawn - 1}
          key={index}
        >
          {count > 5 && index === drawn - 1 ? count : null}
        </span>
      ))}
    </span>
  );
}

function BoardSpot({
  spot,
  top,
  className,
  label,
  source,
  target,
  chosen,
  trace,
  onClick,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
  children,
}: {
  spot: Spot;
  top: boolean;
  className: string;
  label: string;
  source?: boolean;
  target?: boolean;
  chosen?: boolean;
  trace?: boolean;
  onClick?: () => void;
  onDragStart?: DragEventHandler<HTMLButtonElement>;
  onDragOver?: DragEventHandler<HTMLButtonElement>;
  onDrop?: DragEventHandler<HTMLButtonElement>;
  onDragEnd?: DragEventHandler<HTMLButtonElement>;
  children: ReactNode;
}) {
  const common = {
    'data-location': spot,
    'data-row': top ? 'top' : 'bottom',
    'data-source': source || undefined,
    'data-target': target || undefined,
    'data-legal-source': source || undefined,
    'data-legal-destination': target || undefined,
    'data-testid': typeof spot === 'number' ? `point-${spot}` : spot,
    'data-selected': chosen || undefined,
    'data-trace': trace || undefined,
    className: `${styles.spot} ${className}`,
  };
  return onClick ? (
    <button type="button" {...common} aria-label={label} aria-pressed={source ? Boolean(chosen) : undefined} onClick={onClick}
      draggable={Boolean(onDragStart)} onDragStart={onDragStart} onDragOver={onDragOver} onDrop={onDrop} onDragEnd={onDragEnd}>
      {children}
    </button>
  ) : (
    <div {...common}>{children}</div>
  );
}

function spotFor(move: Move, endpoint: 'from' | 'to'): Spot {
  const value = move[endpoint];
  return typeof value === 'number' ? value : value === 'bar' ? 'bar-opponent' : 'off-opponent';
}

export function Board({
  position,
  selected,
  sources,
  destinations,
  onSpot,
  showNumbers = true,
  theme = 'classic',
  flight,
  lastMove,
  hideHints,
}: BoardProps) {
  const boardRef = useRef<HTMLDivElement>(null);
  const movingRef = useRef<HTMLSpanElement>(null);
  const dragging = useRef(false);
  useLayoutEffect(() => {
    const board = boardRef.current;
    const moving = movingRef.current;
    if (!board || !moving || !flight) return;
    const selector = (spot: Spot) => board.querySelector<HTMLElement>(`[data-location="${spot}"]`);
    const source = selector(spotFor(flight.step, 'from'));
    const destination = selector(spotFor(flight.step, 'to'));
    const from = source?.querySelector<HTMLElement>('[data-checker-anchor]');
    const to = destination?.querySelector<HTMLElement>('[data-checker-anchor]');
    if (!source || !destination || !from || !to) return;
    const pile = source.querySelectorAll<HTMLElement>('[data-checker="opponent"]');
    const start = pile[pile.length - 1]?.getBoundingClientRect() ?? from.getBoundingClientRect();
    const finish = to.getBoundingClientRect();
    const targetPile = destination.querySelectorAll<HTMLElement>('[data-checker="opponent"]');
    const made = targetPile[targetPile.length - 1]?.getBoundingClientRect();
    const root = board.getBoundingClientRect();
    const direction = destination.dataset.row === 'top' ? 1 : -1;
    const endY = made && targetPile.length < 5 ? made.top + direction * made.height : made?.top ?? finish.top;
    moving.style.width = `${start.width}px`;
    moving.style.height = `${start.height}px`;
    const animation = moving.animate(
      [
        { transform: `translate(${start.left - root.left}px, ${start.top - root.top}px)`, opacity: 1 },
        { transform: `translate(${finish.left - root.left}px, ${endY - root.top}px)`, opacity: 1 },
      ],
      { duration: flight.duration, fill: 'both', easing: 'cubic-bezier(.38, 0, .24, 1)' },
    );
    return () => animation.cancel();
  }, [flight]);

  function drag(spot: MoveSource | 'off', source: boolean, target: boolean, chosen: boolean) {
    if (!onSpot) return {};
    const act = onSpot;
    return {
      ...(source && { onDragStart: ((event) => {
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('text/plain', 'matchroom-checker');
        dragging.current = true;
        if (!chosen) act(spot);
      }) as DragEventHandler<HTMLButtonElement> }),
      onDragEnd: () => { dragging.current = false; },
      onDragOver: ((event) => {
        if (!dragging.current || !target) return;
        event.preventDefault();
        event.dataTransfer.dropEffect = 'move';
      }) as DragEventHandler<HTMLButtonElement>,
      onDrop: ((event) => {
        if (!dragging.current || !target) return;
        event.preventDefault();
        dragging.current = false;
        act(spot);
      }) as DragEventHandler<HTMLButtonElement>,
    };
  }

  function point(spot: number) {
    const pieces = position.points[spot - 1];
    const side = pieces > 0 ? 'player' : 'opponent';
    const top = spot > 12;
    const chosen = selected === spot;
    const destination = destinations?.has(spot);
    return (
      <BoardSpot
        spot={spot}
        top={top}
        key={spot}
        className={`${styles.point} ${(spot % 2 === (top ? 1 : 0)) ? styles.warm : ''}`}
        label={`Point ${spot}${pieces ? `, ${Math.abs(pieces)} ${side === 'player' ? 'your' : 'opponent'} ${Math.abs(pieces) === 1 ? 'checker' : 'checkers'}` : ', empty'}${destination ? ', legal destination' : ''}`}
        source={!hideHints && sources?.has(spot)}
        target={!hideHints && destination}
        chosen={chosen}
        trace={lastMove?.from === spot || lastMove?.to === spot}
        onClick={onSpot ? () => onSpot(spot) : undefined}
        {...drag(spot, !!sources?.has(spot), !!destination, chosen)}
      >
        <span className={styles.triangle} aria-hidden="true" />
        {showNumbers && <span className={styles.label} aria-hidden="true">{spot}</span>}
        <Stack side={side} count={Math.abs(pieces)} concealLast={flight?.step.from === spot} />
      </BoardSpot>
    );
  }

  function tray(side: Side, kind: 'bar' | 'off') {
    const player = side === 'player';
    const count = position[kind][side];
    const target = player && kind === 'off' && destinations?.has('off');
    return (
      <BoardSpot
        spot={`${kind}-${side}`}
        top={!player}
        className={kind === 'bar' ? styles.bar : styles.off}
        label={`${player ? 'Your' : 'Opponent'} ${kind === 'bar' ? 'bar' : 'bear off'}, ${count} ${count === 1 ? 'checker' : 'checkers'}${target ? ', legal destination' : ''}`}
        source={player && kind === 'bar' && !hideHints && sources?.has('bar')}
        target={!hideHints && target}
        chosen={player && kind === 'bar' && selected === 'bar'}
        trace={!player && lastMove?.[kind === 'bar' ? 'from' : 'to'] === kind}
        onClick={player && onSpot ? () => onSpot(kind) : undefined}
        {...(player ? drag(kind, kind === 'bar' && !!sources?.has('bar'), !!target, selected === 'bar') : {})}
      >
        <span className={styles.label} aria-hidden="true">{kind === 'bar' ? 'Bar' : 'Off'}</span>
        <Stack side={side} count={count} concealLast={!player && kind === 'bar' && flight?.step.from === 'bar'} />
      </BoardSpot>
    );
  }

  return (
    <div className={styles.board} data-theme={theme} ref={boardRef} role="group" aria-label="Backgammon board" data-testid="backgammon-board">
      <div className={styles.field}>
        <div className={styles.rank}>
          {halfBoards[0].map(point)}
          {tray('opponent', 'bar')}
          {halfBoards[1].map(point)}
          {tray('opponent', 'off')}
        </div>
        <div className={styles.rank}>
          {halfBoards[2].map(point)}
          {tray('player', 'bar')}
          {halfBoards[3].map(point)}
          {tray('player', 'off')}
        </div>
      </div>
      {flight && <span key={flight.key} data-checker-flight={flight.key} ref={movingRef} className={`${styles.checker} ${styles.aiChecker} ${styles.flying}`} aria-hidden="true" />}
    </div>
  );
}
