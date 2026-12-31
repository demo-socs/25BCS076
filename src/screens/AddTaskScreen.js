import React, { useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  Alert,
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
import AppButton from '../components/AppButton';
import AppDatePicker, {
  isValidDate,
  normalizeStartOfDay,
} from '../components/AppDatePicker';
import AppInput from '../components/AppInput';
import { useTasks } from '../context/TasksContext';
import {
  TASK_CATEGORIES,
  TASK_CATEGORY_LIST,
  TASK_PRIORITIES,
  TASK_PRIORITY_LIST,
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

function addDays(baseDate, days) {
  const date = normalizeStartOfDay(baseDate);
  date.setDate(date.getDate() + days);
  return date;
}

export default function AddTaskScreen({ navigation, route }) {
  const { addTask, updateTask, deleteTask } = useTasks();
  const descriptionRef = useRef(null);

  const editingTask = route?.params?.task || null;
  const isEditing = Boolean(editingTask);

  useLayoutEffect(() => {
    navigation?.setOptions?.({
      title: isEditing ? 'Edit Moving Task' : 'Add Moving Task',
    });
  }, [navigation, isEditing]);

  const today = useMemo(() => normalizeStartOfDay(new Date()), []);
  const maxDeadline = useMemo(() => addDays(today, 365 * 2), [today]);

  const datePresets = useMemo(
    () => [
      { label: 'Today', date: today },
      { label: '+3 days', date: addDays(today, 3) },
      { label: '+1 week', date: addDays(today, 7) },
      { label: '+2 weeks', date: addDays(today, 14) },
    ],
    [today]
  );

  const initialCategory =
    editingTask?.category ||
    (route?.params?.defaultCategory &&
    route.params.defaultCategory !== 'all'
      ? route.params.defaultCategory
      : TASK_CATEGORIES.PRE_MOVE);

  const initialDueDate = useMemo(() => {
    if (editingTask?.dueDate) {
      const parsed = new Date(editingTask.dueDate);
      if (isValidDate(parsed)) return normalizeStartOfDay(parsed);
    }
    return addDays(today, 7);
  }, [editingTask, today]);

  const [title, setTitle] = useState(editingTask?.title || '');
  const [description, setDescription] = useState(
    editingTask?.description || ''
  );
  const [category, setCategory] = useState(initialCategory);
  const [dueDate, setDueDate] = useState(initialDueDate);
  const [priority, setPriority] = useState(
    editingTask?.priority || TASK_PRIORITIES.MEDIUM
  );
  const [errors, setErrors] = useState({});
  const [formError, setFormError] = useState(null);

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

    if (!dueDate || !isValidDate(dueDate)) {
      nextErrors.dueDate = 'Please choose a valid due date.';
    } else if (
      !isEditing &&
      normalizeStartOfDay(dueDate).getTime() < today.getTime()
    ) {
      nextErrors.dueDate = 'Due date cannot be in the past.';
    }

    const priorityError = validateRequired(priority, 'Priority');
    if (priorityError) nextErrors.priority = priorityError;

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const navigateBack = () => {
    Keyboard.dismiss();
    if (navigation?.canGoBack?.()) {
      navigation.goBack();
    } else {
      navigation?.navigate('Timeline');
    }
  };

  const handleSave = () => {
    Keyboard.dismiss();
    setFormError(null);

    if (!validateForm()) {
      setFormError('Please fill in the highlighted required fields.');
      return;
    }

    const payload = {
      title: title.trim(),
      description: description.trim(),
      category,
      priority,
      dueDate: normalizeStartOfDay(dueDate),
    };

    if (isEditing) {
      updateTask(editingTask.id, payload);
    } else {
      addTask(payload);
    }

    navigateBack();
  };

  const handleDelete = () => {
    if (!editingTask) return;
    Alert.alert(
      'Delete task?',
      `Remove "${editingTask.title}" from your moving timeline?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => {
            deleteTask(editingTask.id);
            navigateBack();
          },
        },
      ]
    );
  };

  const minAllowedDate = isEditing
    ? initialDueDate.getTime() < today.getTime()
      ? initialDueDate
      : today
    : today;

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
            <Text style={styles.overline}>
              {isEditing ? 'EDIT TIMELINE TASK' : 'NEW TIMELINE TASK'}
            </Text>
            <Text style={styles.title}>
              {isEditing ? 'Update moving task' : 'Add a moving task'}
            </Text>
            <Text style={styles.subtitle}>
              {isEditing
                ? 'Adjust the details, deadline, or priority for this relocation milestone.'
                : 'Capture a relocation step with its phase, target date, and priority so nothing slips through the cracks.'}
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

            {/* Cross-Platform Date Picker */}
            <AppDatePicker
              label="Due date *"
              value={dueDate}
              onChange={(selected) => {
                setDueDate(selected);
                clearError('dueDate');
              }}
              minimumDate={minAllowedDate}
              maximumDate={maxDeadline}
              quickPresets={datePresets}
              error={errors.dueDate}
              accessibilityLabel="Select task due date"
            />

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
              title={isEditing ? 'Save Changes' : 'Save Task'}
              onPress={handleSave}
              accessibilityLabel={
                isEditing ? 'Save task changes' : 'Save moving task'
              }
            />
            <AppButton
              title="Cancel"
              variant="outline"
              onPress={navigateBack}
              accessibilityLabel="Cancel task form"
            />
            {isEditing ? (
              <AppButton
                title="Delete Task"
                variant="danger"
                onPress={handleDelete}
                accessibilityLabel="Delete this moving task"
              />
            ) : null}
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
