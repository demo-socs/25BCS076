import React, { useMemo, useState } from 'react';
import {
  Modal,
  Platform,
  StyleSheet,
  Text,
  TextInput,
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

const WEB_DATE_REGEX = /^\d{4}-\d{2}-\d{2}$/;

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

function toInputDateKey(date) {
  const safe = normalizeStartOfDay(date);
  const y = safe.getFullYear();
  const m = String(safe.getMonth() + 1).padStart(2, '0');
  const d = String(safe.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseInputDateKey(text) {
  const trimmed = String(text || '').trim();
  if (!WEB_DATE_REGEX.test(trimmed)) return null;
  const [y, m, d] = trimmed.split('-').map(Number);
  const parsed = new Date(y, m - 1, d, 9, 0, 0, 0);
  if (
    parsed.getFullYear() !== y ||
    parsed.getMonth() !== m - 1 ||
    parsed.getDate() !== d
  ) {
    return null;
  }
  return parsed;
}

/**
 * Cross-platform, Expo-compatible Date Picker built on
 * @react-native-community/datetimepicker with web modal fallback.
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
  const [webDateText, setWebDateText] = useState(() => toInputDateKey(safeValue));
  const [webError, setWebError] = useState(null);

  const openPicker = () => {
    if (disabled) return;
    setDraftDate(safeValue);
    setWebDateText(toInputDateKey(safeValue));
    setWebError(null);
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

  const handleWebConfirm = () => {
    const parsed = parseInputDateKey(webDateText);
    if (!parsed) {
      setWebError('Please enter a valid date in YYYY-MM-DD format.');
      return;
    }
    setIsOpen(false);
    commitDate(parsed);
  };

  const handleClose = () => {
    setIsOpen(false);
    setWebError(null);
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
          onRequestClose={handleClose}
        >
          <View style={styles.modalOverlay}>
            <TouchableOpacity
              style={styles.modalBackdrop}
              activeOpacity={1}
              onPress={handleClose}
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
                  onPress={handleClose}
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

      {/* Web Modal Fallback */}
      {Platform.OS === 'web' ? (
        <Modal
          visible={isOpen}
          transparent
          animationType="fade"
          onRequestClose={handleClose}
        >
          <View style={styles.modalOverlay}>
            <TouchableOpacity
              style={styles.modalBackdrop}
              activeOpacity={1}
              onPress={handleClose}
            />
            <View style={styles.modalSheet}>
              <Text style={styles.modalTitle}>
                {label ? label.replace(/\s*\*$/, '') : 'Select Date'}
              </Text>
              <Text style={styles.webHint}>Enter date as YYYY-MM-DD</Text>
              <TextInput
                style={[styles.webInput, webError && styles.triggerError]}
                value={webDateText}
                onChangeText={(text) => {
                  setWebDateText(text);
                  if (webError) setWebError(null);
                }}
                placeholder="YYYY-MM-DD"
                placeholderTextColor={colors.textDisabled}
                maxLength={10}
                autoFocus
              />
              {webError ? (
                <Text style={styles.errorText}>{webError}</Text>
              ) : null}
              <View style={styles.modalActions}>
                <AppButton
                  title="Cancel"
                  variant="outline"
                  onPress={handleClose}
                  style={styles.modalButton}
                />
                <AppButton
                  title="Done"
                  onPress={handleWebConfirm}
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

  // Modal Sheet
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
  webHint: {
    ...typography.caption,
    color: colors.textMuted,
    marginTop: spacing.xs,
    marginBottom: spacing.sm,
  },
  webInput: {
    ...inputStyles.base,
    backgroundColor: colors.background,
    marginBottom: spacing.xs,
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
