import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { getCategoryMeta, getPriorityMeta } from '../models/movingTask';
import theme from '../theme/theme';

const {
  colors,
  spacing,
  borderRadius,
  typography,
  cardStyles,
  badgeStyles,
  opacity,
} = theme;

function formatDueDateInfo(dueDateIso, completed) {
  const date = new Date(dueDateIso);
  if (Number.isNaN(date.getTime())) {
    return { label: 'No date', tone: 'muted' };
  }

  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const dueDay = new Date(date);
  dueDay.setHours(0, 0, 0, 0);
  const diffDays = Math.round(
    (dueDay.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
  );

  const formatted = date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });

  if (completed) {
    return { label: `Done · ${formatted}`, tone: 'done' };
  }
  if (diffDays < 0) {
    return { label: `Overdue · ${formatted}`, tone: 'overdue' };
  }
  if (diffDays === 0) {
    return { label: `Due Today · ${formatted}`, tone: 'today' };
  }
  if (diffDays === 1) {
    return { label: `Tomorrow · ${formatted}`, tone: 'soon' };
  }
  return { label: `Due ${formatted}`, tone: 'normal' };
}

export default function TaskItem({
  task,
  onToggle,
  onPress,
  onEdit,
  onDelete,
}) {
  const categoryMeta = getCategoryMeta(task.category);
  const priorityMeta = getPriorityMeta(task.priority);
  const dueInfo = formatDueDateInfo(task.dueDate, task.completed);

  return (
    <TouchableOpacity
      style={[styles.card, task.completed && styles.cardCompleted]}
      onPress={() => (onPress ? onPress(task) : onToggle?.(task.id))}
      activeOpacity={opacity.pressed}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: task.completed }}
      accessibilityLabel={`${task.title}, ${categoryMeta.label}, ${dueInfo.label}`}
    >
      {/* Completion Indicator */}
      <TouchableOpacity
        style={[
          styles.checkbox,
          task.completed && styles.checkboxChecked,
        ]}
        onPress={() => onToggle?.(task.id)}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        accessibilityRole="button"
        accessibilityLabel={
          task.completed ? 'Mark task incomplete' : 'Mark task complete'
        }
      >
        {task.completed ? <Text style={styles.checkmark}>✓</Text> : null}
      </TouchableOpacity>

      {/* Task Content */}
      <View style={styles.content}>
        <View style={styles.metaRow}>
          <View style={styles.badgeGroup}>
            <View
              style={[
                styles.categoryBadge,
                { backgroundColor: categoryMeta.backgroundColor },
              ]}
            >
              <Text style={[styles.categoryText, { color: categoryMeta.color }]}>
                {categoryMeta.label}
              </Text>
            </View>

            <View
              style={[
                styles.categoryBadge,
                { backgroundColor: priorityMeta.backgroundColor },
              ]}
            >
              <Text style={[styles.categoryText, { color: priorityMeta.color }]}>
                {priorityMeta.label}
              </Text>
            </View>
          </View>

          <Text
            style={[
              styles.dueText,
              dueInfo.tone === 'overdue' && styles.dueOverdue,
              dueInfo.tone === 'today' && styles.dueToday,
              dueInfo.tone === 'done' && styles.dueDone,
            ]}
          >
            {dueInfo.label}
          </Text>
        </View>

        <Text
          style={[styles.title, task.completed && styles.titleCompleted]}
          numberOfLines={2}
        >
          {task.title}
        </Text>

        {task.description ? (
          <Text
            style={[
              styles.description,
              task.completed && styles.descriptionCompleted,
            ]}
            numberOfLines={2}
          >
            {task.description}
          </Text>
        ) : null}

        <View style={styles.footerRow}>
          <View style={styles.statusRow}>
            <View
              style={[
                styles.statusDot,
                task.completed ? styles.statusDotDone : styles.statusDotPending,
              ]}
            />
            <Text
              style={[
                styles.statusLabel,
                task.completed && styles.statusLabelDone,
              ]}
            >
              {task.completed ? 'Completed' : 'Pending'}
            </Text>
          </View>

          {(onEdit || onDelete) && (
            <View style={styles.actionRow}>
              {onEdit ? (
                <TouchableOpacity
                  style={styles.actionPill}
                  onPress={() => onEdit(task)}
                  hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                  accessibilityRole="button"
                  accessibilityLabel={`Edit ${task.title}`}
                >
                  <Text style={styles.editText}>Edit</Text>
                </TouchableOpacity>
              ) : null}
              {onDelete ? (
                <TouchableOpacity
                  style={[styles.actionPill, styles.deletePill]}
                  onPress={() => onDelete(task)}
                  hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                  accessibilityRole="button"
                  accessibilityLabel={`Delete ${task.title}`}
                >
                  <Text style={styles.deleteText}>Delete</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          )}
        </View>
      </View>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  card: {
    ...cardStyles.base,
    flexDirection: 'row',
    alignItems: 'flex-start',
    borderRadius: borderRadius.lg,
    padding: spacing.base,
  },
  cardCompleted: {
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
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs + 2,
    gap: spacing.sm,
  },
  badgeGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.xs + 2,
    flexShrink: 1,
  },
  categoryBadge: {
    ...badgeStyles.base,
    paddingVertical: 3,
    paddingHorizontal: spacing.sm + 2,
  },
  categoryText: {
    ...typography.caption,
    fontWeight: typography.fontWeight.semibold,
  },
  dueText: {
    ...typography.caption,
    color: colors.textMuted,
    fontWeight: typography.fontWeight.medium,
  },
  dueOverdue: {
    color: colors.error,
    fontWeight: typography.fontWeight.semibold,
  },
  dueToday: {
    color: colors.secondaryDark,
    fontWeight: typography.fontWeight.semibold,
  },
  dueDone: {
    color: colors.success,
  },
  title: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
    fontWeight: typography.fontWeight.semibold,
    marginBottom: spacing.xs,
  },
  titleCompleted: {
    color: colors.textMuted,
    textDecorationLine: 'line-through',
  },
  description: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    lineHeight: 19,
    marginBottom: spacing.sm,
  },
  descriptionCompleted: {
    color: colors.textDisabled,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  actionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  actionPill: {
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3,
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
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: spacing.xs + 2,
  },
  statusDotPending: {
    backgroundColor: colors.accent,
  },
  statusDotDone: {
    backgroundColor: colors.success,
  },
  statusLabel: {
    ...typography.caption,
    color: colors.textMuted,
  },
  statusLabelDone: {
    color: colors.success,
    fontWeight: typography.fontWeight.semibold,
  },
});
