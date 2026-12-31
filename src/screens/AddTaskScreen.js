import React, { useRef, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import AppButton from '../components/AppButton';
import AppInput from '../components/AppInput';
import { useAuth } from '../context/AuthContext';
import {
  TASK_CATEGORIES,
  TASK_CATEGORY_LIST,
  TASK_PRIORITIES,
  TASK_PRIORITY_LIST,
  createMovingTask,
  createSampleTasks,
} from '../models/movingTask';
import { validateRequired } from '../utils/validation';
import theme from '../theme/theme';

const {
  colors,
  spacing,
  borderRadius,
  typography,
  shadows,
  cardStyles,
  inputStyles,
  layout,
  opacity,
} = theme;

const DATE_INPUT_REGEX = /^\d{4}-\d{2}-\d{2}$/;

function formatDateKey(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getPresetDate(offsetDays) {
  const date = new Date();
  date.setHours(9, 0, 0, 0);
  date.setDate(date.getDate() + offsetDays);
  return formatDateKey(date);
}

function parseDueDate(dateString) {
  const trimmed = String(dateString || '').trim();
  if (!DATE_INPUT_REGEX.test(trimmed)) return null;
  const [year, month, day] = trimmed.split('-').map(Number);
  const parsed = new Date(year, month - 1, day, 9, 0, 0, 0);
  if (
    parsed.getFullYear() !== year ||
    parsed.getMonth() !== month - 1 ||
    parsed.getDate() !== day
  ) {
    return null;
  }
  return parsed;
}

const DATE_PRESETS = [
  { label: 'Today', offset: 0 },
  { label: '+3 days', offset: 3 },
  { label: '+1 week', offset: 7 },
  { label: '+2 weeks', offset: 14 },
];

export default function AddTaskScreen({ navigation, route }) {
  const { user } = useAuth();
  const userKey = user?.id || user?.email || 'guest';
  const tasksStorageKey = `@movingmate/tasks/${userKey}`;

  const descriptionRef = useRef(null);
  const dueDateRef = useRef(null);

  const initialCategory =
    route?.params?.defaultCategory &&
    route.params.defaultCategory !== 'all'
      ? route.params.defaultCategory
      : TASK_CATEGORIES.PRE_MOVE;

  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(initialCategory);
  const [dueDate, setDueDate] = useState(() => getPresetDate(7));
  const [priority, setPriority] = useState(TASK_PRIORITIES.MEDIUM);
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);
  const [isSaving, setIsSaving] = useState(false);

  const clearError = (field) => {
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    if (formError) setFormError(null);
  };

  const validateForm = () => {
    const nextErrors = {};

    const titleError = validateRequired(title, 'Task title');
    if (titleError) nextErrors.title = titleError;

    const categoryError = validateRequired(category, 'Category');
    if (categoryError) nextErrors.category = categoryError;

    const dueDateRequired = validateRequired(dueDate, 'Due date');
    if (dueDateRequired) {
      nextErrors.dueDate = dueDateRequired;
    } else if (!parseDueDate(dueDate)) {
      nextErrors.dueDate = 'Use a valid date in YYYY-MM-DD format.';
    }

    const priorityError = validateRequired(priority, 'Priority');
    if (priorityError) nextErrors.priority = priorityError;

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const handleSave = async () => {
    Keyboard.dismiss();
    setFormError(null);

    if (!validateForm()) {
      setFormError('Please fill in the highlighted required fields.');
      return;
    }

    setIsSaving(true);
    try {
      const parsedDue = parseDueDate(dueDate);
      const newTask = createMovingTask({
        title,
        description,
        category,
        priority,
        dueDate: parsedDue,
        completed: false,
      });

      const savedRaw = await AsyncStorage.getItem(tasksStorageKey);
      let existingTasks = [];
      if (savedRaw) {
        const parsed = JSON.parse(savedRaw);
        existingTasks = Array.isArray(parsed) ? parsed : [];
      } else {
        existingTasks = createSampleTasks();
      }

      const nextTasks = [...existingTasks, newTask];
      await AsyncStorage.setItem(tasksStorageKey, JSON.stringify(nextTasks));

      if (route?.params?.onTaskAdded) {
        route.params.onTaskAdded(newTask);
      }

      if (navigation?.canGoBack?.()) {
        navigation.goBack();
      } else {
        navigation?.navigate('Timeline');
      }
    } catch {
      setFormError('Unable to save this task right now. Please try again.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleCancel = () => {
    Keyboard.dismiss();
    if (navigation?.canGoBack?.()) {
      navigation.goBack();
    } else {
      navigation?.navigate('Timeline');
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 64 : 20}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.headerSection}>
            <Text style={styles.overline}>NEW TIMELINE TASK</Text>
            <Text style={styles.title}>Add a moving task</Text>
            <Text style={styles.subtitle}>
              Capture a relocation step with its phase, target date, and
              priority so nothing slips through the cracks.
            </Text>
          </View>

          <View style={styles.formCard}>
            {formError ? (
              <View style={styles.errorBanner} accessibilityLiveRegion="polite">
                <Text style={styles.errorBannerText}>{formError}</Text>
              </View>
            ) : null}

            {/* Title */}
            <AppInput
              label="Task title *"
              value={title}
              onChangeText={(text) => {
                setTitle(text);
                clearError('title');
              }}
              placeholder="e.g. Confirm elevator booking with building"
              returnKeyType="next"
              onSubmitEditing={() => descriptionRef.current?.focus()}
              error={errors.title}
            />

            {/* Description */}
            <AppInput
              ref={descriptionRef}
              label="Description"
              value={description}
              onChangeText={setDescription}
              placeholder="Add helpful notes, phone numbers, or room details (optional)"
              multiline
              numberOfLines={3}
              inputStyle={inputStyles.multiline}
              inputContainerStyle={styles.multilineContainer}
            />

            {/* Category Selector */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Category *</Text>
              <View style={styles.chipRow}>
                {TASK_CATEGORY_LIST.map((item) => {
                  const isActive = category === item.key;
                  return (
                    <TouchableOpacity
                      key={item.key}
                      style={[
                        styles.chip,
                        isActive && {
                          backgroundColor: item.backgroundColor,
                          borderColor: item.color,
                        },
                      ]}
                      onPress={() => {
                        setCategory(item.key);
                        clearError('category');
                      }}
                      activeOpacity={opacity.pressed}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isActive }}
                    >
                      <View
                        style={[
                          styles.chipDot,
                          { backgroundColor: item.color },
                        ]}
                      />
                      <Text
                        style={[
                          styles.chipText,
                          isActive && {
                            color: item.color,
                            fontWeight: typography.fontWeight.bold,
                          },
                        ]}
                      >
                        {item.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              {errors.category ? (
                <Text style={styles.inlineError}>{errors.category}</Text>
              ) : null}
            </View>

            {/* Due Date */}
            <View style={styles.fieldGroup}>
              <AppInput
                ref={dueDateRef}
                label="Due date (YYYY-MM-DD) *"
                value={dueDate}
                onChangeText={(text) => {
                  setDueDate(text);
                  clearError('dueDate');
                }}
                placeholder="YYYY-MM-DD"
                keyboardType="numbers-and-punctuation"
                autoCorrect={false}
                maxLength={10}
                returnKeyType="done"
                containerStyle={styles.dueInputContainer}
                error={errors.dueDate}
              />
              <View style={styles.presetRow}>
                {DATE_PRESETS.map((preset) => {
                  const presetValue = getPresetDate(preset.offset);
                  const isSelected = dueDate === presetValue;
                  return (
                    <TouchableOpacity
                      key={preset.label}
                      style={[
                        styles.presetPill,
                        isSelected && styles.presetPillActive,
                      ]}
                      onPress={() => {
                        setDueDate(presetValue);
                        clearError('dueDate');
                      }}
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
            </View>

            {/* Priority Selector */}
            <View style={styles.fieldGroup}>
              <Text style={styles.fieldLabel}>Priority *</Text>
              <View style={styles.priorityRow}>
                {TASK_PRIORITY_LIST.map((item) => {
                  const isActive = priority === item.key;
                  return (
                    <TouchableOpacity
                      key={item.key}
                      style={[
                        styles.priorityPill,
                        isActive && {
                          backgroundColor: item.backgroundColor,
                          borderColor: item.color,
                        },
                      ]}
                      onPress={() => {
                        setPriority(item.key);
                        clearError('priority');
                      }}
                      activeOpacity={opacity.pressed}
                      accessibilityRole="button"
                      accessibilityState={{ selected: isActive }}
                    >
                      <Text
                        style={[
                          styles.priorityText,
                          isActive && {
                            color: item.color,
                            fontWeight: typography.fontWeight.bold,
                          },
                        ]}
                      >
                        {item.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>
              {errors.priority ? (
                <Text style={styles.inlineError}>{errors.priority}</Text>
              ) : null}
            </View>
          </View>

          {/* Actions */}
          <View style={styles.actions}>
            <AppButton
              title="Save Task"
              onPress={handleSave}
              loading={isSaving}
              accessibilityLabel="Save moving task"
            />
            <AppButton
              title="Cancel"
              variant="outline"
              onPress={handleCancel}
              disabled={isSaving}
              accessibilityLabel="Cancel adding task"
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: layout.screenPadding,
    paddingTop: spacing.base,
    paddingBottom: spacing.xxl,
    maxWidth: layout.maxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },
  headerSection: {
    marginBottom: spacing.lg,
  },
  overline: {
    ...typography.overline,
    color: colors.secondaryDark,
    marginBottom: spacing.xxs,
  },
  title: {
    ...typography.h2,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  subtitle: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    lineHeight: 20,
  },
  formCard: {
    ...cardStyles.base,
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
    marginBottom: spacing.lg,
    ...shadows.sm,
  },
  errorBanner: {
    backgroundColor: colors.errorSoft,
    borderWidth: 1,
    borderColor: '#EBC2C2',
    borderRadius: borderRadius.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.base,
    marginBottom: spacing.base,
  },
  errorBannerText: {
    ...typography.bodySmall,
    color: colors.error,
    fontWeight: typography.fontWeight.medium,
  },
  multilineContainer: {
    alignItems: 'flex-start',
    paddingVertical: spacing.xs,
  },
  fieldGroup: {
    marginBottom: spacing.base,
  },
  fieldLabel: {
    ...typography.label,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  chipRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.pill,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  chipDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: spacing.xs + 2,
  },
  chipText: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: typography.fontWeight.semibold,
  },
  dueInputContainer: {
    marginBottom: spacing.sm,
  },
  presetRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.sm,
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
  priorityRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  priorityPill: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.sm + 2,
    borderRadius: borderRadius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  priorityText: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    fontWeight: typography.fontWeight.semibold,
  },
  inlineError: {
    ...typography.caption,
    color: colors.error,
    marginTop: spacing.xs + 2,
  },
  actions: {
    gap: spacing.md,
  },
});
