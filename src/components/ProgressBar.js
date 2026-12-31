import React from 'react';
import { StyleSheet, View } from 'react-native';
import theme from '../theme/theme';

const { colors, borderRadius } = theme;

export default function ProgressBar({
  progress = 0,
  height = 10,
  trackColor = colors.surfaceMuted,
  fillColor = colors.primary,
  style,
}) {
  const clamped = Math.max(0, Math.min(1, Number(progress) || 0));

  return (
    <View
      style={[
        styles.track,
        { height, backgroundColor: trackColor, borderRadius: borderRadius.pill },
        style,
      ]}
      accessibilityRole="progressbar"
      accessibilityValue={{
        min: 0,
        max: 100,
        now: Math.round(clamped * 100),
      }}
    >
      <View
        style={[
          styles.fill,
          {
            width: `${Math.round(clamped * 100)}%`,
            backgroundColor: fillColor,
            borderRadius: borderRadius.pill,
          },
        ]}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  track: {
    width: '100%',
    overflow: 'hidden',
  },
  fill: {
    height: '100%',
  },
});
