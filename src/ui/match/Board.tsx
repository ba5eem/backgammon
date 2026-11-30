import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  Easing,
  Pressable,
  StyleSheet,
  Text,
  View,
  type GestureResponderEvent,
} from 'react-native';
import {
  type Board as Position,
  type Move,
  type MoveSource,
  type Side,
} from '../../game/rules';
import { CheckerStack } from './CheckerStack';
import { usePreferences } from '../preferences/PreferencesProvider';
import { type BoardPalette } from '../preferences/preferences';
import {
  topLeft,
  topRight,
  bottomLeft,
  bottomRight,
  boardTargetAt,
  type BoardMetrics,
} from './boardLayout';
import { type MoveFrame } from './opponentMotion';

export type CheckerFlight = MoveFrame & {
  duration: number;
  complete: (finished: boolean) => void;
};

function MovingChecker({
  flight,
  from,
  to,
  size,
  style,
}: {
  flight: CheckerFlight;
  from: { x: number; y: number };
  to: { x: number; y: number };
  size: number;
  style: ReturnType<typeof createStyles>['flight'];
}) {
  const [progress] = useState(() => new Animated.Value(0));
  useLayoutEffect(() => {
    const animation = Animated.timing(progress, {
      toValue: 1,
      duration: flight.duration,
      easing: Easing.inOut(Easing.quad),
      useNativeDriver: true,
    });
    // The mounted overlay owns its animation, so the native node is attached
    // before playback starts and stays attached until the landing.
    const frame = requestAnimationFrame(() => {
      animation.start(({ finished }) => flight.complete(finished));
    });
    return () => {
      cancelAnimationFrame(frame);
      animation.stop();
    };
  }, [flight, progress]);

  const translate = useMemo(
    () => ({
      translateX: progress.interpolate({
        inputRange: [0, 1],
        outputRange: [from.x - size / 2, to.x - size / 2],
      }),
      translateY: progress.interpolate({
        inputRange: [0, 0.2, 0.8, 1],
        outputRange: [
          from.y - size / 2,
          from.y * 0.8 + to.y * 0.2 - size * 0.76,
          from.y * 0.2 + to.y * 0.8 - size * 0.76,
          to.y - size / 2,
        ],
      }),
      scale: progress.interpolate({
        inputRange: [0, 0.2, 0.8, 1],
        outputRange: [1, 1.1, 1.1, 1],
      }),
    }),
    [from.x, from.y, progress, size, to.x, to.y],
  );

  return (
    <Animated.View
      testID="ai-checker-flight"
      pointerEvents="none"
      accessibilityElementsHidden
      style={[
        style,
        {
          width: size,
          height: size,
          borderRadius: size / 2,
          transform: [
            { translateX: translate.translateX },
            { translateY: translate.translateY },
            { scale: translate.scale },
          ],
        },
      ]}
    >
      <CheckerStack count={1} side="opponent" size={size} />
    </Animated.View>
  );
}

function center(
  metrics: BoardMetrics,
  position: Position,
  point: number | 'bar' | 'off',
) {
  const { width, tray, column, rowHeight, checker, divider } = metrics;
  if (point === 'bar') {
    const stack = Math.min(5, position.bar.opponent);
    const depth = (13 + stack * (checker + 1)) / 2;
    return {
      x: width / 2,
      y: 2 + rowHeight / 2 - depth + 13 + (stack - 0.5) * (checker + 1),
    };
  }
  if (point === 'off') return { x: 1 + tray / 2, y: rowHeight / 2 };
  const top = point >= 13;
  const left = top ? point <= 18 : point >= 7;
  const row = top
    ? left
      ? topLeft
      : topRight
    : left
    ? bottomLeft
    : bottomRight;
  const groupLeft = left ? 1 + tray : metrics.barLeft + metrics.barWidth;
  const stackIndex = Math.max(
    0,
    Math.min(4, Math.abs(position.points[point - 1]) - 1),
  );
  const depth = 19 + checker / 2 + stackIndex * (checker + 1);
  return {
    x: groupLeft + (row.indexOf(point) + 0.5) * column,
    y: top ? depth : 1 + 2 * rowHeight + divider - depth,
  };
}

type Props = {
  board: Position;
  metrics: BoardMetrics;
  flight?: CheckerFlight;
  trace?: Move;
  interactive: boolean;
  interactiveSide?: Side;
  localNames?: Record<Side, string>;
  rotated?: boolean;
  opponentName: string;
  moves: readonly Move[];
  reachable?: readonly Move['to'][];
  selected: MoveSource | null;
  onPoint: (point: MoveSource | 'off') => void;
  onDragMove?: (from: MoveSource, to: Move['to']) => void;
};

function checkerLabel(count: number, side: Side) {
  return count === 0
    ? 'empty'
    : `${count} of ${side === 'player' ? 'your' : 'the AI’s'} checkers`;
}

export function Board({
  board,
  metrics,
  flight,
  trace,
  interactive,
  interactiveSide = 'player',
  localNames,
  rotated = false,
  opponentName,
  moves,
  reachable,
  selected,
  onPoint,
  onDragMove,
}: Props) {
  const { board: matchroom, preferences } = usePreferences();
  const styles = useMemo(() => createStyles(matchroom), [matchroom]);
  const frame = useRef<React.ComponentRef<typeof View>>(null);
  const drag = useRef<{
    screenX: number;
    screenY: number;
    from: MoveSource;
    x: number;
    y: number;
  } | null>(null);
  const {
    width,
    tray,
    column,
    barWidth,
    rowHeight,
    checker: stackSize,
    divider,
  } = metrics;
  const sources = new Set(
    preferences.legalMoves ? moves.map(move => move.from) : [],
  );
  const legalDestinations = new Set(
    reachable ??
      moves.filter(move => move.from === selected).map(move => move.to),
  );
  const destinations = preferences.legalMoves
    ? legalDestinations
    : new Set<Move['to']>();
  const canBearOff = legalDestinations.has('off');
  const canEnter = moves.some(move => move.from === 'bar');
  const describe = (count: number, side: Side) =>
    count && localNames
      ? `${count} of ${localNames[side]}’s checkers`
      : checkerLabel(count, side);

  const rotation = rotated ? styles.rotated : undefined;
  function hitTarget(x: number, y: number) {
    return boardTargetAt(
      metrics,
      rotated ? width - x : x,
      rotated ? metrics.height - y : y,
      preferences.reverseBoard,
    );
  }

  function beginDrag(event: GestureResponderEvent) {
    drag.current = null;
    if (!interactive || !onDragMove) return;
    const { pageX, pageY } = event.nativeEvent;
    frame.current?.measure((_x, _y, _width, _height, x, y) => {
      const source = hitTarget(pageX - x, pageY - y);
      if (
        !source ||
        source.point === 'off' ||
        (source.point === 'bar' && source.side !== interactiveSide)
      )
        return;
      const from = source.point;
      if (moves.some(move => move.from === from))
        drag.current = { screenX: pageX, screenY: pageY, from, x, y };
    });
  }

  function finishDrag(event: GestureResponderEvent) {
    const start = drag.current;
    drag.current = null;
    if (!start || !interactive || !onDragMove) return;
    const { pageX, pageY } = event.nativeEvent;
    const target = hitTarget(pageX - start.x, pageY - start.y);
    if (
      target &&
      target.point !== 'bar' &&
      (target.point !== 'off' || target.side === interactiveSide)
    ) {
      onDragMove(start.from, target.point);
    }
  }

  function renderPoint(point: number, top: boolean) {
    const checkers = board.points[point - 1];
    const side = checkers > 0 ? 'player' : 'opponent';
    const highlighted = destinations.has(point);
    const active = selected === point;
    const canSelect = sources.has(point);
    const availability = highlighted
      ? ', legal destination'
      : canSelect
      ? ', can move'
      : '';
    const color = point % 2 === 0 ? matchroom.pointLight : matchroom.pointDark;
    const pointWidth = matchroom.wood ? column * 0.86 : column;
    const pointInset = matchroom.wood ? 12 : 0;
    const pointEdge = top ? 'top' : 'bottom';
    return (
      <Pressable
        key={point}
        testID={`point-${point}`}
        accessibilityRole="button"
        accessibilityLabel={`Point ${point}, ${describe(
          Math.abs(checkers),
          side,
        )}${availability}`}
        accessibilityState={{ selected: active }}
        accessibilityHint={
          trace?.to === point
            ? `${opponentName} landed here`
            : trace?.from === point
            ? `${opponentName} moved from here`
            : undefined
        }
        disabled={!interactive}
        onPress={() => onPoint(point)}
        style={[
          styles.point,
          { width: column },
          top ? styles.top : styles.bottom,
          highlighted && styles.highlight,
          active && styles.selection,
          trace?.from === point && styles.traceSource,
          trace?.to === point && styles.traceTarget,
        ]}
      >
        {matchroom.wood && (
          <View
            pointerEvents="none"
            style={[
              styles.pointCap,
              top ? styles.pointCapTop : styles.pointCapBottom,
              { width: pointWidth, backgroundColor: color },
            ]}
          />
        )}
        <View
          pointerEvents="none"
          style={[
            styles.triangle,
            {
              [pointEdge]: pointInset,
              borderLeftWidth: pointWidth / 2,
              borderRightWidth: pointWidth / 2,
              ...(top
                ? {
                    borderTopWidth: Math.max(0, rowHeight - 20 - pointInset),
                    borderTopColor: color,
                  }
                : {
                    borderBottomWidth: Math.max(0, rowHeight - 20 - pointInset),
                    borderBottomColor: color,
                  }),
            },
          ]}
        />
        <Text
          maxFontSizeMultiplier={1}
          style={[
            styles.pointNumber,
            rotation,
            !preferences.pointNumbers && styles.hidden,
          ]}
        >
          {point}
        </Text>
        <CheckerStack
          count={Math.max(
            0,
            Math.abs(checkers) - (flight?.step.from === point ? 1 : 0),
          )}
          side={side}
          size={stackSize}
          rotated={rotated}
          reversed={!top}
        />
        {(highlighted || canSelect) && (
          <View
            pointerEvents="none"
            style={[styles.moveMarker, highlighted && styles.destinationMarker]}
          />
        )}
      </Pressable>
    );
  }

  function renderBar(side: Side) {
    const player = side === 'player';
    const isActiveSide = side === interactiveSide;
    const active = isActiveSide && selected === 'bar';
    const canSelect = isActiveSide && sources.has('bar');
    const count = board.bar[side];
    const visible = count - (!player && flight?.step.from === 'bar' ? 1 : 0);
    return (
      <Pressable
        testID={`bar-${side}`}
        accessibilityRole={isActiveSide ? 'button' : undefined}
        accessibilityLabel={`Captured, ${describe(count, side)}${
          canSelect ? ', ready to reenter' : ''
        }`}
        accessibilityState={{ selected: active }}
        disabled={!interactive || !isActiveSide || !canEnter}
        onPress={() => onPoint('bar')}
        style={[
          styles.bar,
          { width: barWidth },
          active && styles.selection,
          !player && trace?.from === 'bar' && styles.traceSource,
        ]}
      >
        <Text maxFontSizeMultiplier={1} style={[styles.railLabel, rotation]}>
          BAR
        </Text>
        {visible > 0 && (
          <CheckerStack
            side={side}
            count={visible}
            size={stackSize}
            rotated={rotated}
            reversed={player}
          />
        )}
        {canSelect && <View pointerEvents="none" style={styles.moveMarker} />}
      </Pressable>
    );
  }

  function renderOff(side: Side) {
    const player = side === 'player';
    const isActiveSide = side === interactiveSide;
    const highlighted = isActiveSide && destinations.has('off');
    const name = localNames
      ? `${localNames[side]}’s checkers`
      : player
      ? 'your checkers'
      : 'AI checkers';
    return (
      <Pressable
        testID={`off-${side}`}
        accessibilityRole={isActiveSide ? 'button' : undefined}
        accessibilityLabel={`Bear off, ${board.off[side]} of ${name} off${
          highlighted ? ', legal destination' : ''
        }`}
        disabled={!interactive || !isActiveSide || !canBearOff}
        onPress={() => onPoint('off')}
        style={[
          styles.rail,
          styles.offRail,
          { width: tray },
          highlighted && styles.highlight,
          !player && trace?.to === 'off' && styles.traceTarget,
        ]}
      >
        <Text
          maxFontSizeMultiplier={1}
          style={[
            styles.offCount,
            rotation,
            highlighted && styles.highlightText,
          ]}
        >
          {board.off[side]}
        </Text>
        <Text maxFontSizeMultiplier={1} style={[styles.railLabel, rotation]}>
          OFF
        </Text>
        {highlighted && (
          <View
            pointerEvents="none"
            style={[styles.moveMarker, styles.destinationMarker]}
          />
        )}
      </Pressable>
    );
  }

  function flightCenter(position: Position, point: number | 'bar' | 'off') {
    const anchor = center(metrics, position, point);
    return preferences.reverseBoard
      ? { x: width - anchor.x, y: anchor.y }
      : anchor;
  }
  const from = flight && flightCenter(flight.board, flight.step.from);
  const to = flight && flightCenter(flight.next, flight.step.to);
  const row = [
    styles.row,
    preferences.reverseBoard && styles.mirroredRow,
    { height: rowHeight },
  ];
  return (
    <View
      ref={frame}
      testID="backgammon-board"
      style={[
        styles.board,
        rotation,
        preferences.boardTheme === 'chrome' && styles.chrome,
        matchroom.wood && {
          experimental_backgroundImage: matchroom.wood.grain,
        },
        { width },
      ]}
      onTouchStart={beginDrag}
      onMoveShouldSetResponderCapture={({ nativeEvent }) =>
        Boolean(
          drag.current &&
            Math.hypot(
              nativeEvent.pageX - drag.current.screenX,
              nativeEvent.pageY - drag.current.screenY,
            ) > 8,
        )
      }
      onResponderRelease={finishDrag}
      onResponderTerminate={() => {
        drag.current = null;
      }}
    >
      <View style={row}>
        {renderOff('opponent')}
        {topLeft.map(point => renderPoint(point, true))}
        {renderBar('opponent')}
        {topRight.map(point => renderPoint(point, true))}
        <View style={[styles.rail, { width: tray }]} />
      </View>
      <View style={[styles.divider, { height: divider }]}>
        <View
          style={[
            styles.barBridge,
            { left: metrics.barLeft - 1, width: barWidth },
          ]}
        />
      </View>
      <View style={row}>
        <View style={[styles.rail, { width: tray }]} />
        {bottomLeft.map(point => renderPoint(point, false))}
        {renderBar('player')}
        {bottomRight.map(point => renderPoint(point, false))}
        {renderOff('player')}
      </View>
      {flight && from && to && (
        <MovingChecker
          key={flight.index}
          flight={flight}
          from={from}
          to={to}
          size={stackSize}
          style={styles.flight}
        />
      )}
    </View>
  );
}

const createStyles = (matchroom: BoardPalette) =>
  StyleSheet.create({
    chrome: {
      experimental_backgroundImage:
        'linear-gradient(135deg, #303C48, #758A98 46%, #354551 78%, #586E7D)',
    },
    board: {
      borderWidth: 1,
      borderColor: matchroom.line,
      borderRadius: 14,
      overflow: 'hidden',
      backgroundColor: matchroom.panel,
    },
    rotated: { transform: [{ rotate: '180deg' }] },
    row: { flexDirection: 'row' },
    hidden: { opacity: 0 },
    mirroredRow: { flexDirection: 'row-reverse' },
    divider: { backgroundColor: matchroom.line },
    barBridge: {
      position: 'absolute',
      top: 0,
      bottom: 0,
      backgroundColor: matchroom.wood?.bar ?? '#10191D',
    },
    bar: {
      backgroundColor: matchroom.wood?.bar ?? '#10191D',
      alignItems: 'center',
      justifyContent: 'center',
      gap: 3,
      borderLeftWidth: 1,
      borderRightWidth: 1,
      borderColor: matchroom.line,
    },
    traceSource: {
      borderWidth: 1,
      borderColor: matchroom.opponent,
      borderStyle: 'dashed',
    },
    traceTarget: {
      borderWidth: 1,
      borderColor: matchroom.opponentRim,
      backgroundColor: matchroom.wood ? matchroom.highlight : '#493223',
    },
    flight: {
      position: 'absolute',
      left: 0,
      top: 0,
      zIndex: 2,
      shadowColor: matchroom.accent,
      shadowOffset: { width: 0, height: 2 },
      shadowRadius: 5,
      shadowOpacity: 0.9,
    },
    point: { alignItems: 'center', gap: 4 },
    top: { paddingTop: 6 },
    bottom: { flexDirection: 'column-reverse', paddingBottom: 6 },
    triangle: {
      position: 'absolute',
      width: 0,
      height: 0,
      borderLeftColor: 'transparent',
      borderRightColor: 'transparent',
    },
    pointCap: { position: 'absolute', height: 14, borderRadius: 7 },
    pointCapTop: { top: 5 },
    pointCapBottom: { bottom: 5 },
    pointNumber: { color: matchroom.muted, fontSize: 9, fontWeight: '700' },
    rail: { backgroundColor: matchroom.rail, alignItems: 'center', gap: 4 },
    offRail: { justifyContent: 'center' },
    railLabel: { color: matchroom.muted, fontSize: 8, fontWeight: '800' },
    offCount: {
      color: matchroom.text,
      fontSize: 13,
      fontWeight: '700',
      fontVariant: ['tabular-nums'],
    },
    highlightText: { color: matchroom.accent },
    highlight: { backgroundColor: matchroom.highlight },
    selection: { borderWidth: 1, borderColor: matchroom.accent },
    moveMarker: {
      marginTop: 1,
      width: 5,
      height: 5,
      borderRadius: 3,
      backgroundColor: matchroom.accent,
    },
    destinationMarker: {
      width: 9,
      height: 9,
      borderRadius: 5,
      borderColor: matchroom.accentInk,
      borderWidth: 1,
    },
  });
