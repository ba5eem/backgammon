import React, { memo, useMemo } from 'react';
import { StyleSheet, View } from 'react-native';
import { portraitFor } from './portrait';

type Props = {
  opponentId?: string;
  size?: number;
};

export const OpponentAvatar = memo(function OpponentAvatarView({
  opponentId,
  size = 40,
}: Props) {
  const portrait = useMemo(() => portraitFor(opponentId), [opponentId]);
  const scale = size / 100;

  return (
    <View
      testID="opponent-avatar"
      accessible={false}
      accessibilityElementsHidden
      importantForAccessibility="no-hide-descendants"
      pointerEvents="none"
      style={[
        styles.avatar,
        {
          width: size,
          height: size,
          borderRadius: size * 0.24,
          backgroundColor: portrait.background,
        },
      ]}
    >
      {portrait.shapes.map((shape, index) => (
        <View
          key={index}
          style={[
            styles.layer,
            {
              left: shape.x * scale,
              top: shape.y * scale,
              width: shape.width * scale,
              height: shape.height * scale,
              backgroundColor: shape.fill,
              borderRadius: (shape.radius ?? 0) * scale,
              borderColor: shape.stroke,
              borderWidth: (shape.strokeWidth ?? 0) * scale,
              transform: shape.angle
                ? [{ rotate: shape.angle + 'deg' }]
                : undefined,
            },
          ]}
        />
      ))}
    </View>
  );
});

const styles = StyleSheet.create({
  avatar: { overflow: 'hidden', flexShrink: 0 },
  layer: { position: 'absolute' },
});
