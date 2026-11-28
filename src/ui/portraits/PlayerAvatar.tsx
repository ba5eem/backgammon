import React from 'react';
import { Image, StyleSheet, Text, View } from 'react-native';
import { playerEmblems, type PlayerPicture } from './playerPicture';

export function PlayerAvatar({
  picture,
  size,
}: {
  picture: PlayerPicture;
  size: number;
}) {
  const shape = { width: size, height: size, borderRadius: size / 2 };
  if (picture.kind === 'photo') {
    return (
      <Image
        testID="player-avatar-photo"
        accessible={false}
        source={{ uri: `data:image/jpeg;base64,${picture.jpeg}` }}
        style={shape}
      />
    );
  }
  const { background, ink, symbol } = playerEmblems[picture.name];
  return (
    <View
      testID="player-avatar-emblem"
      accessible={false}
      accessibilityElementsHidden
      style={[styles.avatar, shape, { backgroundColor: background }]}
    >
      <Text
        maxFontSizeMultiplier={1}
        style={{ color: ink, fontSize: size * 0.48 }}
      >
        {symbol}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  avatar: { alignItems: 'center', justifyContent: 'center', flexShrink: 0 },
});
