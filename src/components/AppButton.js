import React from 'react';
import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
} from 'react-native';
import theme from '../theme/theme';

const {
  colors,
  borderRadius,
  typography,
  shadows,
  buttonStyles,
  opacity,
} = theme;

const VARIANT_STYLES = {
  primary: {
    container: buttonStyles.primary,
    textColor: colors.textInverse,
    loaderColor: colors.textInverse,
  },
  secondary: {
    container: buttonStyles.secondary,
    textColor: colors.primaryDark,
    loaderColor: colors.primaryDark,
  },
  outline: {
    container: {
      ...buttonStyles.outline,
      backgroundColor: colors.surface,
    },
    textColor: colors.primary,
    loaderColor: colors.primary,
  },
  ghost: {
    container: buttonStyles.ghost,
    textColor: colors.primary,
    loaderColor: colors.primary,
  },
  danger: {
    container: buttonStyles.danger,
    textColor: colors.textInverse,
    loaderColor: colors.textInverse,
  },
};

export default function AppButton({
  title,
  onPress,
  variant = 'primary',
  loading = false,
  disabled = false,
  style,
  textStyle,
  accessibilityLabel,
}) {
  const variantConfig = VARIANT_STYLES[variant] || VARIANT_STYLES.primary;
  const isDisabled = disabled || loading;

  return (
    <TouchableOpacity
      style={[
        styles.base,
        variantConfig.container,
        variant === 'primary' && shadows.sm,
        isDisabled && styles.disabled,
        style,
      ]}
      onPress={onPress}
      disabled={isDisabled}
      activeOpacity={opacity.pressed}
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel || title}
      accessibilityState={{ disabled: isDisabled, busy: loading }}
    >
      {loading ? (
        <ActivityIndicator color={variantConfig.loaderColor} size="small" />
      ) : (
        <Text
          style={[
            styles.text,
            { color: variantConfig.textColor },
            textStyle,
          ]}
        >
          {title}
        </Text>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  base: {
    minHeight: 52,
    borderRadius: borderRadius.lg,
  },
  text: {
    ...typography.button,
    fontSize: typography.fontSize.md,
  },
  disabled: {
    opacity: opacity.disabled,
  },
});
