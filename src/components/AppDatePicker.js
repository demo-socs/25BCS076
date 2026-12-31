import React, { useMemo, useState } from 'react';
import {
  Modal,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import DateTimePicker from '@react-native-community/datetimepicker';
import AppButton from './AppButton';
import theme from '../theme/theme';

const {
  colors,
  spacing,
  borderRadius,
  typography,
  shadows,
  inputStyles,
  layout,
  opacity,
} = theme;

export function isValidDate(value) {
  return value instanceof Date && !Number.isNaN(value.getTime());
}

export function normalizeStartOfDay(value, fallback = new Date()) {
  const candidate = value instanceof Date ? new Date(value) : new Date(value);
  const safe = isValidDate(candidate) ? candidate : new Date(fallback);
  safe.setHours(9, 0, 0, 0);
  return safe;
}

export function clampDate(date, minimumDate, maximumDate) {
  const safe = normalizeStartOfDay(date);
  const hasMin = minimumDate && isValidDate(minimumDate);
  const hasMax = maximumDate && isValidDate(maximumDate);
  const min = hasMin ? normalizeStartOfDay(minimumDate) : null;
  const max = hasMax ? normalizeStartOfDay(maximumDate) : null;

  if (min && max && min.getTime() > max.getTime()) {
    return min;
  }
  if (min && safe.getTime() < min.getTime()) return min;
  if (max && safe.getTime() > max.getTime()) return max;
  return safe;
}

export function formatDisplayDate(value) {
  if (!value) return '';
  const date = value instanceof Date ? value : new Date(value);
  if (!isValidDate(date)) return '';
  return date.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

/**
 * Cross-platform, Expo-compatible Date Picker built on
 * @react-native-community/datetimepicker.
 *
 * - Android: Opens the native modal calendar dialog.
 * - iOS: Renders an inline calendar inside a themed bottom-sheet Modal
 *   with Cancel / Done actions for consistent UX across both platforms.
 */
export default function AppDatePicker({
  label,
  value,
  onChange,
  minimumDate,
  maximumDate,
  placeholder = 'Select a date',
  error,
  helperText,
  disabled = false,
  quickPresets,
  containerStyle,
  renderTrigger,
  accessibilityLabel,
}) {
  const [isOpen, setIsOpen] = useState(false);

  const safeValue = useMemo(() => {
    const base = value ? normalizeStartOfDay(value) : normalizeStartOfDay(new Date());
    return clampDate(base, minimumDate, maximumDate);
  }, [value, minimumDate, maximumDate]);

  const [draftDate, setDraftDate] = useState(safeValue);

  const openPicker = () => {
    if (disabled) return;
    setDraftDate(safeValue);
    setIsOpen(true);
  };

  const commitDate = (selected) => {
    if (!selected || !isValidDate(selected)) return;
    const clamped = clampDate(selected, minimumDate, maximumDate);
    if (onChange) onChange(clamped);
  };

  const handleAndroidChange = (event, selectedDate) => {
    setIsOpen(false);
    if (event?.type === 'set' && selectedDate) {
      commitDate(selectedDate);
    }
  };

  const handleIosChange = (_event, selectedDate) => {
    if (selectedDate && isValidDate(selectedDate)) {
      setDraftDate(clampDate(selectedDate, minimumDate, maximumDate));
    }
  };

  const handleIosConfirm = () => {
    setIsOpen(false);
    commitDate(draftDate);
  };

  const handleIosCancel = () => {
    setIsOpen(false);
  };

  const displayLabel = value ? formatDisplayDate(value) : placeholder;

  return (
    <View style={[styles.fieldGroup, containerStyle]}>
      {renderTrigger ? (
        renderTrigger({
          onPress: openPicker,
          formattedDate: displayLabel,
          isOpen,
        })
      ) : (
        <>
          {label ? <Text style={styles.label}>{label}</Text> : null}

          <TouchableOpacity
            style={[
              styles.trigger,
              isOpen && styles.triggerFocused,
              error && styles.triggerError,
              disabled && styles.triggerDisabled,
            ]}
            onPress={openPicker}
            disabled={disabled}
            activeOpacity={opacity.pressed}
            accessibilityRole="button"
            accessibilityLabel={accessibilityLabel || label || placeholder}
          >
            <Text
              style={[
                styles.triggerText,
                !value && styles.placeholderText,
              ]}
            >
              {displayLabel}
            </Text>
            <View style={styles.changePill}>
              <Text style={styles.changePillText}>Select</Text>
            </View>
          </TouchableOpacity>
        </>
      )}

      {quickPresets && quickPresets.length > 0 ? (
        <View style={styles.presetRow}>
          {quickPresets.map((preset) => {
            const presetDate = clampDate(
              preset.date,
              minimumDate,
              maximumDate
            );
            const isSelected =
              value &&
              formatDisplayDate(value) === formatDisplayDate(presetDate);

            return (
              <TouchableOpacity
                key={preset.label}
                style={[
                  styles.presetPill,
                  isSelected && styles.presetPillActive,
                ]}
                onPress={() => commitDate(presetDate)}
                disabled={disabled}
                activeOpacity={opacity.pressed}
                accessibilityRole="button"
              >
                <Text
                  style={[
                    styles.presetText,
                    isSelected && styles.presetTextActive,
                  ]}
                >
                  {preset.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      ) : null}

      {error ? (
        <Text style={styles.errorText}>{error}</Text>
      ) : helperText ? (
        <Text style={styles.helperText}>{helperText}</Text>
      ) : null}

      {/* Android Native Modal Dialog */}
      {isOpen && Platform.OS === 'android' ? (
        <DateTimePicker
          value={safeValue}
          mode="date"
          display="default"
          minimumDate={minimumDate}
          maximumDate={maximumDate}
          onChange={handleAndroidChange}
        />
      ) : null}

      {/* iOS Consistent Bottom-Sheet Modal */}
      {Platform.OS === 'ios' ? (
        <Modal
          visible={isOpen}
          transparent
          animationType="fade"
          onRequestClose={handleIosCancel}
        >
          <View style={styles.modalOverlay}>
            <TouchableOpacity
              style={styles.modalBackdrop}
              activeOpacity={1}
              onPress={handleIosCancel}
            />
            <View style={styles.modalSheet}>
              <View style={styles.modalHeader}>
                <Text style={styles.modalTitle}>
                  {label ? label.replace(/\s*\*$/, '') : 'Select Date'}
                </Text>
                <Text style={styles.modalPreview}>
                  {formatDisplayDate(draftDate)}
                </Text>
              </View>

              <DateTimePicker
                value={draftDate}
                mode="date"
                display="inline"
                themeVariant="light"
                accentColor={colors.primary}
                minimumDate={minimumDate}
                maximumDate={maximumDate}
                onChange={handleIosChange}
                style={styles.iosPicker}
              />

              <View style={styles.modalActions}>
                <AppButton
                  title="Cancel"
                  variant="outline"
                  onPress={handleIosCancel}
                  style={styles.modalButton}
                />
                <AppButton
                  title="Done"
                  onPress={handleIosConfirm}
                  style={styles.modalButton}
                />
              </View>
            </View>
          </View>
        </Modal>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  fieldGroup: {
    marginBottom: spacing.base,
  },
  label: {
    ...typography.label,
    color: colors.textPrimary,
    marginBottom: spacing.xs + 2,
  },
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    minHeight: 48,
    paddingLeft: spacing.base,
    paddingRight: spacing.sm,
  },
  triggerFocused: {
    ...inputStyles.focused,
    backgroundColor: colors.surface,
  },
  triggerError: {
    ...inputStyles.error,
  },
  triggerDisabled: {
    opacity: opacity.disabled,
  },
  triggerText: {
    ...typography.body,
    color: colors.textPrimary,
    flex: 1,
  },
  placeholderText: {
    color: colors.textDisabled,
  },
  changePill: {
    backgroundColor: colors.primarySoft,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: borderRadius.sm,
    marginLeft: spacing.sm,
  },
  changePillText: {
    ...typography.caption,
    color: colors.primaryDark,
    fontWeight: typography.fontWeight.semibold,
  },
  presetRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
    marginTop: spacing.sm,
  },
  presetPill: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: borderRadius.pill,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.divider,
  },
  presetPillActive: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primary,
  },
  presetText: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: typography.fontWeight.medium,
  },
  presetTextActive: {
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

  // iOS Modal Sheet
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: colors.overlay,
  },
  modalBackdrop: {
    flex: 1,
  },
  modalSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: borderRadius.xxl,
    borderTopRightRadius: borderRadius.xxl,
    paddingHorizontal: layout.screenPadding,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
    ...shadows.lg,
  },
  modalHeader: {
    marginBottom: spacing.sm,
  },
  modalTitle: {
    ...typography.h3,
    color: colors.textPrimary,
  },
  modalPreview: {
    ...typography.bodySmall,
    color: colors.primary,
    fontWeight: typography.fontWeight.semibold,
    marginTop: spacing.xxs,
  },
  iosPicker: {
    alignSelf: 'center',
    marginVertical: spacing.sm,
  },
  modalActions: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.sm,
  },
  modalButton: {
    flex: 1,
    minHeight: 48,
  },
});
