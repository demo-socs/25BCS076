import React, { forwardRef, useState } from 'react';
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import theme from '../theme/theme';

const {
  colors,
  spacing,
  borderRadius,
  typography,
  inputStyles,
  layout,
} = theme;

const AppInput = forwardRef(function AppInput(
  {
    label,
    error,
    helperText,
    secureTextEntry = false,
    showPasswordToggle = false,
    rightLabel,
    onRightLabelPress,
    containerStyle,
    inputContainerStyle,
    inputStyle,
    onFocus,
    onBlur,
    accessibilityLabel,
    ...textInputProps
  },
  ref
) {
  const [isFocused, setIsFocused] = useState(false);
  const [isHidden, setIsHidden] = useState(secureTextEntry);

  const handleFocus = (e) => {
    setIsFocused(true);
    if (onFocus) onFocus(e);
  };

  const handleBlur = (e) => {
    setIsFocused(false);
    if (onBlur) onBlur(e);
  };

  const shouldShowToggle = secureTextEntry && showPasswordToggle;

  return (
    <View style={[styles.fieldGroup, containerStyle]}>
      {(label || rightLabel) && (
        <View style={styles.labelRow}>
          {label ? <Text style={styles.label}>{label}</Text> : <View />}
          {rightLabel ? (
            <TouchableOpacity
              onPress={onRightLabelPress}
              hitSlop={layout.hitSlop}
              accessibilityRole="button"
              accessibilityLabel={rightLabel}
            >
              <Text style={styles.rightLabel}>{rightLabel}</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      )}

      <View
        style={[
          styles.inputContainer,
          isFocused && styles.inputFocused,
          error && styles.inputError,
          inputContainerStyle,
        ]}
      >
        <TextInput
          ref={ref}
          style={[
            styles.input,
            shouldShowToggle && styles.inputWithToggle,
            inputStyle,
          ]}
          placeholderTextColor={colors.textDisabled}
          secureTextEntry={shouldShowToggle ? isHidden : secureTextEntry}
          onFocus={handleFocus}
          onBlur={handleBlur}
          accessibilityLabel={accessibilityLabel || label}
          {...textInputProps}
        />

        {shouldShowToggle && (
          <TouchableOpacity
            style={styles.toggleButton}
            onPress={() => setIsHidden((prev) => !prev)}
            hitSlop={layout.hitSlop}
            accessibilityRole="button"
            accessibilityLabel={isHidden ? 'Show password' : 'Hide password'}
          >
            <Text style={styles.toggleText}>
              {isHidden ? 'Show' : 'Hide'}
            </Text>
          </TouchableOpacity>
        )}
      </View>

      {error ? (
        <Text style={styles.errorText}>{error}</Text>
      ) : helperText ? (
        <Text style={styles.helperText}>{helperText}</Text>
      ) : null}
    </View>
  );
});

export default AppInput;

const styles = StyleSheet.create({
  fieldGroup: {
    marginBottom: spacing.base,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs + 2,
  },
  label: {
    ...typography.label,
    color: colors.textPrimary,
  },
  rightLabel: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: typography.fontWeight.semibold,
  },
  inputContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    minHeight: 48,
    paddingHorizontal: spacing.base,
  },
  inputFocused: {
    ...inputStyles.focused,
    backgroundColor: colors.surface,
  },
  inputError: {
    ...inputStyles.error,
  },
  input: {
    flex: 1,
    fontSize: typography.fontSize.base,
    color: colors.textPrimary,
    paddingVertical: spacing.md,
  },
  inputWithToggle: {
    paddingRight: spacing.sm,
  },
  toggleButton: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs + 2,
    borderRadius: borderRadius.sm,
    backgroundColor: colors.primarySoft,
    marginLeft: spacing.xs,
  },
  toggleText: {
    ...typography.caption,
    color: colors.primaryDark,
    fontWeight: typography.fontWeight.semibold,
  },
  errorText: {
    ...typography.caption,
    color: colors.error,
    marginTop: spacing.xs + 2,
  },
  helperText: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: spacing.xs + 2,
  },
});
