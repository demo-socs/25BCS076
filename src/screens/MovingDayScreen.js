import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  KeyboardAvoidingView,
  Modal,
  Platform,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import AppButton from '../components/AppButton';
import AppInput from '../components/AppInput';
import DashboardCard from '../components/DashboardCard';
import ProgressBar from '../components/ProgressBar';
import { useAuth } from '../context/AuthContext';
import {
  TASK_PRIORITIES,
  TASK_PRIORITY_LIST,
  getPriorityMeta,
} from '../models/movingTask';
import {
  MOVING_DAY_CATEGORIES,
  MOVING_DAY_CATEGORY_LIST,
  SUGGESTED_MEMBERS,
  createMovingDayTask,
  getMovingDayCategoryMeta,
  getMovingDayStats,
  toggleMovingDayTask,
  updateMovingDayTask,
} from '../models/movingDayTask';
import {
  getMovingDayStorageKey,
  loadUserMovingDayTasks,
  saveUserMovingDayTasks,
} from '../services/movingDayStorage';
import { validateRequired } from '../utils/validation';
import theme from '../theme/theme';

const {
  colors,
  spacing,
  borderRadius,
  typography,
  shadows,
  cardStyles,
  badgeStyles,
  layout,
  opacity,
} = theme;

const CATEGORY_FILTERS = [
  { key: 'all', label: 'All' },
  ...MOVING_DAY_CATEGORY_LIST.map((c) => ({ key: c.key, label: c.label })),
];

export default function MovingDayScreen() {
  const { user } = useAuth();
  const storageKey = getMovingDayStorageKey(user);
  const hydratedKeyRef = useRef(null);

  const [tasks, setTasks] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [highOnly, setHighOnly] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [storageError, setStorageError] = useState(null);

  // Add / Edit Modal State
  const [modalVisible, setModalVisible] = useState(false);
  const [editingTask, setEditingTask] = useState(null);
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState(MOVING_DAY_CATEGORIES.LOADING);
  const [priority, setPriority] = useState(TASK_PRIORITIES.HIGH);
  const [assignedTo, setAssignedTo] = useState('Me');
  const [timeSlot, setTimeSlot] = useState('');
  const [completed, setCompleted] = useState(false);
  const [formErrors, setFormErrors] = useState({});

  const loadTasks = useCallback(
    async (mode = 'initial') => {
      if (mode === 'refresh') {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }

      const result = await loadUserMovingDayTasks(user);
      hydratedKeyRef.current = storageKey;
      setTasks(result.tasks);
      setStorageError(result.ok ? null : result.error);
      setIsLoading(false);
      setIsRefreshing(false);
    },
    [user, storageKey]
  );

  useEffect(() => {
    loadTasks('initial');
  }, [loadTasks]);

  useEffect(() => {
    if (hydratedKeyRef.current !== storageKey) return;
    saveUserMovingDayTasks(user, tasks).then((res) => {
      if (!res.ok) setStorageError(res.error);
    });
  }, [tasks, user, storageKey]);

  const stats = useMemo(() => getMovingDayStats(tasks), [tasks]);

  const visibleTasks = useMemo(() => {
    let list =
      selectedCategory === 'all'
        ? tasks
        : tasks.filter((t) => t.category === selectedCategory);
    if (highOnly) {
      list = list.filter((t) => t.priority === TASK_PRIORITIES.HIGH);
    }
    return list;
  }, [tasks, selectedCategory, highOnly]);

  const openAddModal = () => {
    setEditingTask(null);
    setTitle('');
    setDescription('');
    setCategory(
      selectedCategory !== 'all'
        ? selectedCategory
        : MOVING_DAY_CATEGORIES.LOADING
    );
    setPriority(TASK_PRIORITIES.HIGH);
    setAssignedTo('Me');
    setTimeSlot('');
    setCompleted(false);
    setFormErrors({});
    setModalVisible(true);
  };

  const openEditModal = (task) => {
    setEditingTask(task);
    setTitle(task.title);
    setDescription(task.description || '');
    setCategory(task.category);
    setPriority(task.priority);
    setAssignedTo(task.assignedTo || '');
    setTimeSlot(task.timeSlot || '');
    setCompleted(task.completed);
    setFormErrors({});
    setModalVisible(true);
  };

  const handleSave = () => {
    const nextErrors = {};
    const titleErr = validateRequired(title, 'Task title');
    if (titleErr) nextErrors.title = titleErr;
    setFormErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const payload = {
      title: title.trim(),
      description: description.trim(),
      category,
      priority,
      assignedTo: assignedTo.trim() || 'Unassigned',
      timeSlot: timeSlot.trim(),
      completed,
    };

    if (editingTask) {
      setTasks((prev) =>
        prev.map((item) =>
          item.id === editingTask.id
            ? updateMovingDayTask(item, payload)
            : item
        )
      );
    } else {
      setTasks((prev) => [createMovingDayTask(payload), ...prev]);
    }

    setModalVisible(false);
    setEditingTask(null);
  };

  const handleToggle = (id) => {
    setTasks((prev) =>
      prev.map((item) => (item.id === id ? toggleMovingDayTask(item) : item))
    );
  };

  const handleDelete = (targetTask) => {
    Alert.alert(
      'Delete task?',
      `Remove "${targetTask.title}" from your moving-day checklist?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () =>
            setTasks((prev) => prev.filter((item) => item.id !== targetTask.id)),
        },
      ]
    );
  };

  const renderHeader = () => (
    <View style={styles.headerContainer}>
      {storageError ? (
        <View style={styles.warningBanner}>
          <Text style={styles.warningText}>{storageError}</Text>
          <TouchableOpacity onPress={() => setStorageError(null)}>
            <Text style={styles.dismissText}>Dismiss</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {/* Hero Moving-Day Progress Card */}
      <DashboardCard
        variant="hero"
        badgeText={
          stats.highPriorityPending > 0
            ? `${stats.highPriorityPending} High Priority Left`
            : 'All High Priority Done'
        }
        title={`${stats.percent}% Moving-Day Ready`}
        subtitle={`${stats.completed} of ${stats.total} tasks completed · ${stats.pending} remaining`}
        style={styles.heroCard}
      >
        <ProgressBar
          progress={stats.progress}
          height={12}
          trackColor="rgba(255, 255, 255, 0.25)"
          fillColor={colors.accentLight}
          style={styles.progressBar}
        />
      </DashboardCard>

      {/* Category Filter Pills */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
      >
        {CATEGORY_FILTERS.map((opt) => {
          const active = selectedCategory === opt.key;
          return (
            <TouchableOpacity
              key={opt.key}
              style={[styles.filterPill, active && styles.filterPillActive]}
              onPress={() => setSelectedCategory(opt.key)}
              activeOpacity={opacity.pressed}
            >
              <Text
                style={[styles.filterText, active && styles.filterTextActive]}
              >
                {opt.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      {/* Toolbar: Priority Toggle + Add Button */}
      <View style={styles.toolbarRow}>
        <TouchableOpacity
          style={[styles.priorityFilterBtn, highOnly && styles.priorityFilterActive]}
          onPress={() => setHighOnly((prev) => !prev)}
          accessibilityRole="button"
        >
          <Text
            style={[
              styles.priorityFilterText,
              highOnly && { color: colors.error },
            ]}
          >
            {highOnly ? 'Showing High Priority' : 'High Priority Only'}
          </Text>
        </TouchableOpacity>

        <AppButton
          title="+ Add Task"
          onPress={openAddModal}
          style={styles.addBtn}
          textStyle={styles.addBtnText}
        />
      </View>
    </View>
  );

  const renderItem = ({ item }) => {
    const catMeta = getMovingDayCategoryMeta(item.category);
    const priMeta = getPriorityMeta(item.priority);

    return (
      <TouchableOpacity
        style={[styles.taskCard, item.completed && styles.taskCardDone]}
        onPress={() => handleToggle(item.id)}
        activeOpacity={opacity.pressed}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: item.completed }}
      >
        <TouchableOpacity
          style={[styles.checkbox, item.completed && styles.checkboxChecked]}
          onPress={() => handleToggle(item.id)}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          {item.completed ? <Text style={styles.checkmark}>✓</Text> : null}
        </TouchableOpacity>

        <View style={styles.content}>
          <View style={styles.topRow}>
            <View style={styles.badges}>
              <View
                style={[
                  styles.badge,
                  { backgroundColor: catMeta.backgroundColor },
                ]}
              >
                <Text style={[styles.badgeText, { color: catMeta.color }]}>
                  {catMeta.label}
                </Text>
              </View>
              <View
                style={[
                  styles.badge,
                  { backgroundColor: priMeta.backgroundColor },
                ]}
              >
                <Text style={[styles.badgeText, { color: priMeta.color }]}>
                  {priMeta.label}
                </Text>
              </View>
            </View>
            {item.timeSlot ? (
              <Text style={styles.timeText}>{item.timeSlot}</Text>
            ) : null}
          </View>

          <Text
            style={[styles.taskTitle, item.completed && styles.taskTitleDone]}
          >
            {item.title}
          </Text>

          {item.description ? (
            <Text style={styles.taskDesc} numberOfLines={2}>
              {item.description}
            </Text>
          ) : null}

          <View style={styles.footerRow}>
            <View style={styles.memberChip}>
              <Text style={styles.memberText}>
                Assigned: {item.assignedTo || 'Unassigned'}
              </Text>
            </View>

            <View style={styles.actionsRow}>
              <TouchableOpacity
                style={styles.actionPill}
                onPress={() => openEditModal(item)}
              >
                <Text style={styles.editText}>Edit</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.actionPill, styles.deletePill]}
                onPress={() => handleDelete(item)}
              >
                <Text style={styles.deleteText}>Delete</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </TouchableOpacity>
    );
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
        <View style={styles.loadingState}>
          <ActivityIndicator size="small" color={colors.primary} />
          <Text style={styles.loadingText}>Loading moving-day plan...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
      <FlatList
        data={visibleTasks}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No matching tasks</Text>
            <Text style={styles.emptySubtitle}>
              Try switching categories or tap + Add Task to schedule another
              moving-day step.
            </Text>
          </View>
        }
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => loadTasks('refresh')}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      />

      {/* Add / Edit Modal */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setModalVisible(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <TouchableOpacity
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={() => setModalVisible(false)}
          />
          <View style={styles.modalSheet}>
            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              <Text style={styles.modalTitle}>
                {editingTask ? 'Edit Moving-Day Task' : 'Add Moving-Day Task'}
              </Text>

              <AppInput
                label="Task title *"
                value={title}
                onChangeText={(text) => {
                  setTitle(text);
                  if (formErrors.title) {
                    setFormErrors((prev) => ({ ...prev, title: undefined }));
                  }
                }}
                placeholder="e.g. Hand over old apartment keys"
                error={formErrors.title}
              />

              <AppInput
                label="Description (optional)"
                value={description}
                onChangeText={setDescription}
                placeholder="Add helpful notes or contacts"
                multiline
                numberOfLines={2}
                inputStyle={styles.multilineInput}
                inputContainerStyle={styles.multilineContainer}
              />

              <Text style={styles.fieldLabel}>Category</Text>
              <View style={styles.chipRow}>
                {MOVING_DAY_CATEGORY_LIST.map((opt) => {
                  const active = category === opt.key;
                  return (
                    <TouchableOpacity
                      key={opt.key}
                      style={[
                        styles.chip,
                        active && {
                          backgroundColor: opt.backgroundColor,
                          borderColor: opt.color,
                        },
                      ]}
                      onPress={() => setCategory(opt.key)}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          active && {
                            color: opt.color,
                            fontWeight: typography.fontWeight.bold,
                          },
                        ]}
                      >
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <Text style={styles.fieldLabel}>Priority</Text>
              <View style={styles.priorityRow}>
                {TASK_PRIORITY_LIST.map((opt) => {
                  const active = priority === opt.key;
                  return (
                    <TouchableOpacity
                      key={opt.key}
                      style={[
                        styles.priorityPill,
                        active && {
                          backgroundColor: opt.backgroundColor,
                          borderColor: opt.color,
                        },
                      ]}
                      onPress={() => setPriority(opt.key)}
                    >
                      <Text
                        style={[
                          styles.priorityText,
                          active && {
                            color: opt.color,
                            fontWeight: typography.fontWeight.bold,
                          },
                        ]}
                      >
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={styles.inlineRow}>
                <AppInput
                  label="Assigned member"
                  value={assignedTo}
                  onChangeText={setAssignedTo}
                  placeholder="Name or crew"
                  containerStyle={styles.halfInput}
                />
                <AppInput
                  label="Time slot"
                  value={timeSlot}
                  onChangeText={setTimeSlot}
                  placeholder="e.g. 09:30 AM"
                  containerStyle={styles.halfInput}
                />
              </View>

              <View style={styles.chipRow}>
                {SUGGESTED_MEMBERS.map((member) => {
                  const active = assignedTo === member;
                  return (
                    <TouchableOpacity
                      key={member}
                      style={[styles.memberPreset, active && styles.memberPresetActive]}
                      onPress={() => setAssignedTo(member)}
                    >
                      <Text
                        style={[
                          styles.memberPresetText,
                          active && { color: colors.primaryDark },
                        ]}
                      >
                        {member}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <TouchableOpacity
                style={[
                  styles.completedToggle,
                  completed && styles.completedToggleActive,
                ]}
                onPress={() => setCompleted((prev) => !prev)}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: completed }}
              >
                <Text
                  style={[
                    styles.completedToggleText,
                    completed && { color: colors.success },
                  ]}
                >
                  {completed ? '✓ Marked Complete' : 'Mark as Complete'}
                </Text>
              </TouchableOpacity>

              <View style={styles.modalActions}>
                <AppButton
                  title="Cancel"
                  variant="outline"
                  onPress={() => setModalVisible(false)}
                  style={styles.modalBtn}
                />
                <AppButton
                  title={editingTask ? 'Save Changes' : 'Save Task'}
                  onPress={handleSave}
                  style={styles.modalBtn}
                />
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  loadingState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  loadingText: {
    ...typography.bodySmall,
    color: colors.textMuted,
  },
  listContent: {
    paddingHorizontal: layout.screenPadding,
    paddingTop: spacing.sm,
    paddingBottom: spacing.xxl,
    maxWidth: layout.maxContentWidth,
    width: '100%',
    alignSelf: 'center',
    flexGrow: 1,
  },
  headerContainer: {
    marginBottom: spacing.sm,
  },
  warningBanner: {
    backgroundColor: colors.warningSoft,
    borderWidth: 1,
    borderColor: '#EAD2A6',
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginBottom: spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  warningText: {
    ...typography.caption,
    color: colors.warning,
    flex: 1,
  },
  dismissText: {
    ...typography.caption,
    color: colors.primaryDark,
    fontWeight: typography.fontWeight.bold,
  },
  heroCard: {
    marginBottom: spacing.base,
  },
  progressBar: {
    marginTop: spacing.md,
  },
  filterRow: {
    gap: spacing.sm,
    paddingVertical: spacing.xs,
    marginBottom: spacing.sm,
  },
  filterPill: {
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.xs + 3,
    borderRadius: borderRadius.pill,
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  filterPillActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  filterText: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: typography.fontWeight.semibold,
  },
  filterTextActive: {
    color: colors.textInverse,
  },
  toolbarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  priorityFilterBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.pill,
    borderWidth: 1,
    borderColor: colors.border,
    backgroundColor: colors.surface,
  },
  priorityFilterActive: {
    borderColor: colors.error,
    backgroundColor: colors.errorSoft,
  },
  priorityFilterText: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: typography.fontWeight.semibold,
  },
  addBtn: {
    minHeight: 38,
    paddingVertical: spacing.xs + 2,
    paddingHorizontal: spacing.base,
    borderRadius: borderRadius.pill,
  },
  addBtnText: {
    ...typography.caption,
    color: colors.textInverse,
    fontWeight: typography.fontWeight.bold,
  },

  // Task Card
  taskCard: {
    ...cardStyles.base,
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderRadius: borderRadius.xl,
    padding: spacing.base,
  },
  taskCardDone: {
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.divider,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: borderRadius.round,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
    marginTop: 2,
  },
  checkboxChecked: {
    backgroundColor: colors.success,
    borderColor: colors.success,
  },
  checkmark: {
    color: colors.textInverse,
    fontSize: 13,
    fontWeight: typography.fontWeight.bold,
    lineHeight: 15,
  },
  content: {
    flex: 1,
  },
  topRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xs + 2,
  },
  badges: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs + 2,
    flexShrink: 1,
  },
  badge: {
    ...badgeStyles.base,
    paddingVertical: 3,
    paddingHorizontal: spacing.sm + 2,
  },
  badgeText: {
    ...typography.caption,
    fontWeight: typography.fontWeight.semibold,
  },
  timeText: {
    ...typography.caption,
    color: colors.textMuted,
    fontWeight: typography.fontWeight.semibold,
  },
  taskTitle: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
    fontWeight: typography.fontWeight.semibold,
    marginBottom: spacing.xs,
  },
  taskTitleDone: {
    color: colors.textMuted,
    textDecorationLine: 'line-through',
  },
  taskDesc: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    lineHeight: 19,
    marginBottom: spacing.sm,
  },
  footerRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  memberChip: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: borderRadius.pill,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3,
  },
  memberText: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: typography.fontWeight.medium,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: spacing.xs + 2,
  },
  actionPill: {
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 4,
    borderRadius: borderRadius.pill,
    backgroundColor: colors.primarySoft,
  },
  deletePill: {
    backgroundColor: colors.errorSoft,
  },
  editText: {
    ...typography.caption,
    color: colors.primaryDark,
    fontWeight: typography.fontWeight.semibold,
  },
  deleteText: {
    ...typography.caption,
    color: colors.error,
    fontWeight: typography.fontWeight.semibold,
  },
  separator: {
    height: spacing.md,
  },
  emptyCard: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.xl,
    padding: spacing.xl,
    alignItems: 'center',
    marginTop: spacing.md,
  },
  emptyTitle: {
    ...typography.subtitle,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  emptySubtitle: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    textAlign: 'center',
  },

  // Modal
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
    maxHeight: '90%',
    ...shadows.lg,
  },
  modalTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.base,
  },
  multilineContainer: {
    alignItems: 'flex-start',
    paddingVertical: spacing.xs,
  },
  multilineInput: {
    minHeight: 68,
    textAlignVertical: 'top',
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
    marginBottom: spacing.base,
  },
  chip: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: borderRadius.pill,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  chipText: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: typography.fontWeight.semibold,
  },
  priorityRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.base,
  },
  priorityPill: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  priorityText: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: typography.fontWeight.semibold,
  },
  inlineRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  halfInput: {
    flex: 1,
  },
  memberPreset: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 1,
    borderRadius: borderRadius.pill,
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.divider,
  },
  memberPresetActive: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primary,
  },
  memberPresetText: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: typography.fontWeight.medium,
  },
  completedToggle: {
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.background,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.md,
    alignItems: 'center',
    marginBottom: spacing.lg,
  },
  completedToggleActive: {
    borderColor: colors.success,
    backgroundColor: colors.successSoft,
  },
  completedToggleText: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    fontWeight: typography.fontWeight.semibold,
  },
  modalActions: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  modalBtn: {
    flex: 1,
    minHeight: 48,
  },
});
