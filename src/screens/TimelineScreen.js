import React, { useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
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
import DashboardCard from '../components/DashboardCard';
import ProgressBar from '../components/ProgressBar';
import TaskItem from '../components/TaskItem';
import { useTasks } from '../context/TasksContext';
import {
  TASK_CATEGORY_LIST,
  filterTasksByCategory,
  sortTasksByDueDate,
} from '../models/movingTask';
import theme from '../theme/theme';

const {
  colors,
  spacing,
  borderRadius,
  typography,
  layout,
  opacity,
} = theme;

const FILTER_OPTIONS = [
  { key: 'all', label: 'All Tasks' },
  ...TASK_CATEGORY_LIST.map((cat) => ({ key: cat.key, label: cat.label })),
];

export default function TimelineScreen({ navigation }) {
  const {
    tasks,
    stats,
    isLoading,
    storageError,
    clearStorageError,
    toggleComplete,
    deleteTask,
    reloadTasks,
  } = useTasks();

  const [selectedCategory, setSelectedCategory] = useState('all');
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await reloadTasks();
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleEditTask = (task) => {
    navigation?.navigate('AddTask', { task });
  };

  const handleDeleteTask = (task) => {
    Alert.alert(
      'Delete task?',
      `Remove "${task.title}" from your moving timeline?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => deleteTask(task.id),
        },
      ]
    );
  };

  const visibleTasks = useMemo(() => {
    const filtered = filterTasksByCategory(tasks, selectedCategory);
    return sortTasksByDueDate(filtered);
  }, [tasks, selectedCategory]);

  const renderHeader = () => (
    <View style={styles.headerContainer}>
      {storageError ? (
        <View style={styles.storageBanner} accessibilityLiveRegion="polite">
          <Text style={styles.storageBannerText}>{storageError}</Text>
          <View style={styles.storageBannerActions}>
            <TouchableOpacity
              onPress={reloadTasks}
              accessibilityRole="button"
              accessibilityLabel="Retry loading tasks"
            >
              <Text style={styles.storageActionText}>Retry</Text>
            </TouchableOpacity>
            <TouchableOpacity
              onPress={clearStorageError}
              accessibilityRole="button"
              accessibilityLabel="Dismiss storage warning"
            >
              <Text style={styles.storageDismissText}>Dismiss</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : null}

      {/* Progress Overview Card */}
      <DashboardCard
        variant="elevated"
        overline="TIMELINE PROGRESS"
        title={`${stats.percent}% Complete`}
        subtitle={`${stats.completed} of ${stats.total} relocation tasks finished · ${stats.pending} remaining`}
        headerRight={
          <View style={styles.progressBadge}>
            <Text style={styles.progressBadgeText}>
              {stats.completed}/{stats.total}
            </Text>
          </View>
        }
        style={styles.progressCard}
      >
        <ProgressBar
          progress={stats.progress}
          height={12}
          style={styles.progressBar}
        />

        <View style={styles.phaseRow}>
          {TASK_CATEGORY_LIST.map((cat) => {
            const catStats = stats.byCategory[cat.key] || {
              completed: 0,
              total: 0,
            };
            return (
              <View key={cat.key} style={styles.phaseItem}>
                <View
                  style={[styles.phaseDot, { backgroundColor: cat.color }]}
                />
                <Text style={styles.phaseLabel}>{cat.label}</Text>
                <Text style={styles.phaseCount}>
                  {catStats.completed}/{catStats.total}
                </Text>
              </View>
            );
          })}
        </View>
      </DashboardCard>

      {/* Category Filter Pills */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
      >
        {FILTER_OPTIONS.map((option) => {
          const isActive = selectedCategory === option.key;
          const count =
            option.key === 'all'
              ? stats.total
              : stats.byCategory[option.key]?.total || 0;

          return (
            <TouchableOpacity
              key={option.key}
              style={[
                styles.filterPill,
                isActive && styles.filterPillActive,
              ]}
              onPress={() => setSelectedCategory(option.key)}
              activeOpacity={opacity.pressed}
              accessibilityRole="button"
              accessibilityState={{ selected: isActive }}
              accessibilityLabel={`Filter by ${option.label}`}
            >
              <Text
                style={[
                  styles.filterText,
                  isActive && styles.filterTextActive,
                ]}
              >
                {option.label} ({count})
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <View style={styles.headingRow}>
        <Text style={styles.listHeading}>
          {selectedCategory === 'all'
            ? 'All Relocation Tasks'
            : `${
                FILTER_OPTIONS.find((f) => f.key === selectedCategory)?.label ||
                'Tasks'
              }`}
        </Text>
        <AppButton
          title="+ Add Task"
          onPress={() =>
            navigation?.navigate('AddTask', {
              defaultCategory: selectedCategory,
            })
          }
          style={styles.addTaskButton}
          textStyle={styles.addTaskButtonText}
          accessibilityLabel="Add a new moving task"
        />
      </View>
    </View>
  );

  const renderEmpty = () => (
    <View style={styles.emptyCard}>
      <Text style={styles.emptyTitle}>No tasks in this phase yet</Text>
      <Text style={styles.emptySubtitle}>
        Add a new relocation task or switch categories to view other milestones.
      </Text>
    </View>
  );

  if (isLoading && tasks.length === 0) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
        <View style={styles.loadingState}>
          <ActivityIndicator size="small" color={colors.primary} />
          <Text style={styles.loadingText}>Loading your timeline...</Text>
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
        renderItem={({ item }) => (
          <TaskItem
            task={item}
            onToggle={toggleComplete}
            onEdit={handleEditTask}
            onDelete={handleDeleteTask}
          />
        )}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={renderEmpty}
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={handleRefresh}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      />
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
    marginBottom: spacing.md,
  },
  storageBanner: {
    backgroundColor: colors.warningSoft,
    borderWidth: 1,
    borderColor: '#EAD2A6',
    borderRadius: borderRadius.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.base,
    marginBottom: spacing.md,
  },
  storageBannerText: {
    ...typography.bodySmall,
    color: colors.warning,
    fontWeight: typography.fontWeight.medium,
    marginBottom: spacing.xs,
  },
  storageBannerActions: {
    flexDirection: 'row',
    gap: spacing.base,
  },
  storageActionText: {
    ...typography.caption,
    color: colors.primaryDark,
    fontWeight: typography.fontWeight.bold,
  },
  storageDismissText: {
    ...typography.caption,
    color: colors.textMuted,
    fontWeight: typography.fontWeight.semibold,
  },
  progressCard: {
    marginBottom: spacing.base,
  },
  progressBadge: {
    backgroundColor: colors.primarySoft,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.pill,
  },
  progressBadgeText: {
    ...typography.caption,
    color: colors.primaryDark,
    fontWeight: typography.fontWeight.bold,
  },
  progressBar: {
    marginTop: spacing.md,
    marginBottom: spacing.base,
  },
  phaseRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  phaseItem: {
    flex: 1,
    backgroundColor: colors.surfaceMuted,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.sm,
    alignItems: 'center',
  },
  phaseDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginBottom: spacing.xs,
  },
  phaseLabel: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: typography.fontWeight.medium,
  },
  phaseCount: {
    ...typography.caption,
    color: colors.textPrimary,
    fontWeight: typography.fontWeight.bold,
    marginTop: 2,
  },
  filterRow: {
    gap: spacing.sm,
    paddingVertical: spacing.xs,
    marginBottom: spacing.base,
  },
  filterPill: {
    paddingHorizontal: spacing.base,
    paddingVertical: spacing.sm,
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
  headingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  listHeading: {
    ...typography.title,
    color: colors.textPrimary,
    flex: 1,
  },
  addTaskButton: {
    minHeight: 38,
    paddingVertical: spacing.xs + 2,
    paddingHorizontal: spacing.base,
    borderRadius: borderRadius.pill,
  },
  addTaskButtonText: {
    ...typography.caption,
    color: colors.textInverse,
    fontWeight: typography.fontWeight.bold,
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
});
