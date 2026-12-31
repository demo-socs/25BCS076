import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  RefreshControl,
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Switch,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import AppButton from '../components/AppButton';
import DashboardCard from '../components/DashboardCard';
import { useAuth } from '../context/AuthContext';
import { useTasks } from '../context/TasksContext';
import { loadUserAddressData } from '../services/addressStorage';
import { loadUserMovingDayTasks } from '../services/movingDayStorage';
import { loadUserMoveDate } from '../services/taskStorage';
import { loadUserUtilities } from '../services/utilityStorage';
import {
  DEFAULT_REMINDER_PREFS,
  REMINDER_CATEGORIES,
  REMINDER_CATEGORY_META,
  buildUpcomingReminders,
  cancelAllUserReminders,
  getNotificationPermissionStatus,
  loadReminderPrefs,
  loadScheduledMap,
  requestNotificationPermissions,
  saveReminderPrefs,
  sendTestNotification,
  syncScheduledReminders,
} from '../services/notificationService';
import theme from '../theme/theme';

const {
  colors,
  spacing,
  borderRadius,
  typography,
  cardStyles,
  badgeStyles,
  layout,
} = theme;

const CATEGORY_LIST = Object.values(REMINDER_CATEGORY_META);

function formatTriggerTime(iso) {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

export default function RemindersScreen() {
  const { user } = useAuth();
  const { tasks } = useTasks();

  const [permission, setPermission] = useState({
    supported: true,
    granted: false,
    status: 'undetermined',
    message: 'Checking notification permissions...',
  });
  const [prefs, setPrefs] = useState(DEFAULT_REMINDER_PREFS);
  const [scheduledMap, setScheduledMap] = useState({});
  const [addressItems, setAddressItems] = useState([]);
  const [utilityItems, setUtilityItems] = useState([]);
  const [movingDayTasks, setMovingDayTasks] = useState([]);
  const [moveDate, setMoveDate] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [feedback, setFeedback] = useState(null);

  const loadAll = useCallback(
    async (mode = 'initial') => {
      if (mode === 'refresh') setIsRefreshing(true);
      else if (mode === 'initial') setIsLoading(true);

      const [
        permStatus,
        savedPrefs,
        savedMap,
        addrRes,
        utilRes,
        mdayRes,
        moveDateRes,
      ] = await Promise.all([
        getNotificationPermissionStatus(),
        loadReminderPrefs(user),
        loadScheduledMap(user),
        loadUserAddressData(user),
        loadUserUtilities(user),
        loadUserMovingDayTasks(user),
        loadUserMoveDate(user),
      ]);

      setPermission(permStatus);
      setPrefs(savedPrefs);
      setScheduledMap(savedMap);
      setAddressItems(addrRes.items || []);
      setUtilityItems(utilRes.items || []);
      setMovingDayTasks(mdayRes.tasks || []);
      setMoveDate(moveDateRes.date || null);
      setIsLoading(false);
      setIsRefreshing(false);
    },
    [user]
  );

  const hasLoadedOnceRef = useRef(false);

  useFocusEffect(
    useCallback(() => {
      const mode = hasLoadedOnceRef.current ? 'focus' : 'initial';
      hasLoadedOnceRef.current = true;
      loadAll(mode);
    }, [loadAll])
  );

  const reminders = useMemo(
    () =>
      buildUpcomingReminders({
        tasks,
        addressItems,
        utilityItems,
        movingDayTasks,
        moveDate,
        prefs,
      }),
    [tasks, addressItems, utilityItems, movingDayTasks, moveDate, prefs]
  );

  const futureCount = useMemo(
    () => reminders.filter((r) => r.isFuture).length,
    [reminders]
  );
  const scheduledCount = Object.keys(scheduledMap).length;

  const handleRequestPermission = async () => {
    setFeedback(null);
    const result = await requestNotificationPermissions();
    setPermission(result);
    setFeedback({
      type: result.granted ? 'success' : 'warning',
      text: result.message,
    });
  };

  const handleToggleCategory = async (categoryKey) => {
    const nextPrefs = {
      ...prefs,
      categories: {
        ...prefs.categories,
        [categoryKey]: !prefs.categories[categoryKey],
      },
    };
    setPrefs(nextPrefs);
    await saveReminderPrefs(user, nextPrefs);
  };

  const handleSyncReminders = async () => {
    setIsSyncing(true);
    setFeedback(null);
    try {
      const result = await syncScheduledReminders(user, reminders);
      setPermission(result.permission);
      setScheduledMap(result.scheduledMap || {});

      if (result.ok) {
        const nextPrefs = {
          ...prefs,
          lastSyncedAt: new Date().toISOString(),
        };
        setPrefs(nextPrefs);
        await saveReminderPrefs(user, nextPrefs);
        setFeedback({
          type: 'success',
          text: `Scheduled ${result.scheduledCount} upcoming ${
            result.scheduledCount === 1 ? 'reminder' : 'reminders'
          }${
            result.skippedCount > 0
              ? ` (${result.skippedCount} past due skipped)`
              : ''
          }.`,
        });
      } else {
        setFeedback({
          type: 'warning',
          text: result.error || 'Unable to schedule notifications.',
        });
      }
    } finally {
      setIsSyncing(false);
    }
  };

  const handleSendTest = async () => {
    setFeedback(null);
    const res = await sendTestNotification();
    if (res.ok) {
      setFeedback({
        type: 'success',
        text: 'Test notification scheduled — it will appear in 2 seconds.',
      });
    } else {
      setFeedback({
        type: 'warning',
        text: res.error,
      });
    }
  };

  const handleClearScheduled = () => {
    Alert.alert(
      'Clear scheduled notifications?',
      'This cancels all pending local alerts on this device without deleting any tasks.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Clear All',
          style: 'destructive',
          onPress: async () => {
            await cancelAllUserReminders(user);
            setScheduledMap({});
            setFeedback({
              type: 'info',
              text: 'All scheduled local notifications were cleared.',
            });
          },
        },
      ]
    );
  };

  const renderHeader = () => (
    <View style={styles.headerContainer}>
      {feedback ? (
        <View
          style={[
            styles.feedbackBanner,
            feedback.type === 'success' && styles.feedbackSuccess,
            feedback.type === 'warning' && styles.feedbackWarning,
            feedback.type === 'info' && styles.feedbackInfo,
          ]}
        >
          <Text
            style={[
              styles.feedbackText,
              feedback.type === 'success' && { color: colors.success },
              feedback.type === 'warning' && { color: colors.warning },
              feedback.type === 'info' && { color: colors.info },
            ]}
          >
            {feedback.text}
          </Text>
          <TouchableOpacity onPress={() => setFeedback(null)}>
            <Text style={styles.dismissText}>Dismiss</Text>
          </TouchableOpacity>
        </View>
      ) : null}

      {/* Permission Card */}
      <DashboardCard
        variant={permission.granted ? 'primaryTint' : 'warmTint'}
        overline="NOTIFICATION PERMISSIONS"
        title={
          permission.granted
            ? 'Alerts Enabled'
            : 'Enable Moving Reminders'
        }
        subtitle={permission.message}
        headerRight={
          <View
            style={[
              styles.permBadge,
              permission.granted
                ? styles.permBadgeGranted
                : styles.permBadgePending,
            ]}
          >
            <Text
              style={[
                styles.permBadgeText,
                { color: permission.granted ? colors.success : colors.warning },
              ]}
            >
              {permission.granted ? 'Active' : 'Off'}
            </Text>
          </View>
        }
        style={styles.cardSpacing}
      >
        {!permission.granted ? (
          <AppButton
            title="Allow Notifications"
            onPress={handleRequestPermission}
            style={styles.cardActionBtn}
          />
        ) : (
          <View style={styles.actionPair}>
            <AppButton
              title="Sync All"
              onPress={handleSyncReminders}
              loading={isSyncing}
              style={styles.halfBtn}
            />
            <AppButton
              title="Test Alert"
              variant="outline"
              onPress={handleSendTest}
              style={styles.halfBtn}
            />
          </View>
        )}
      </DashboardCard>

      {/* Category Toggles */}
      <DashboardCard
        variant="base"
        overline="REMINDER CATEGORIES"
        title="What to notify me about"
        subtitle={`${scheduledCount} scheduled · ${futureCount} upcoming alerts ready`}
        style={styles.cardSpacing}
      >
        <View style={styles.togglesList}>
          {CATEGORY_LIST.map((cat, idx) => (
            <View
              key={cat.key}
              style={[
                styles.toggleRow,
                idx < CATEGORY_LIST.length - 1 && styles.toggleDivider,
              ]}
            >
              <View style={styles.toggleLabelWrap}>
                <View
                  style={[styles.catDot, { backgroundColor: cat.color }]}
                />
                <Text style={styles.toggleLabel}>{cat.label}</Text>
              </View>
              <Switch
                value={Boolean(prefs.categories?.[cat.key])}
                onValueChange={() => handleToggleCategory(cat.key)}
                trackColor={{
                  false: colors.borderStrong,
                  true: colors.primaryLight,
                }}
                thumbColor={
                  prefs.categories?.[cat.key] ? colors.primary : colors.surface
                }
              />
            </View>
          ))}
        </View>

        <View style={styles.syncMetaRow}>
          <Text style={styles.lastSyncText}>
            {prefs.lastSyncedAt
              ? `Last synced: ${formatTriggerTime(prefs.lastSyncedAt)}`
              : 'Not synced yet — tap Sync All to schedule.'}
          </Text>
          {scheduledCount > 0 ? (
            <TouchableOpacity onPress={handleClearScheduled}>
              <Text style={styles.clearLink}>Clear all</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </DashboardCard>

      <View style={styles.headingRow}>
        <Text style={styles.listHeading}>Upcoming Alerts ({reminders.length})</Text>
        <AppButton
          title="Schedule"
          onPress={handleSyncReminders}
          loading={isSyncing}
          style={styles.smallBtn}
          textStyle={styles.smallBtnText}
        />
      </View>
    </View>
  );

  const renderReminderItem = ({ item }) => {
    const meta =
      REMINDER_CATEGORY_META[item.category] ||
      REMINDER_CATEGORY_META[REMINDER_CATEGORIES.TIMELINE];
    const isScheduled = Boolean(scheduledMap[item.key]);

    return (
      <View
        style={[
          styles.reminderCard,
          !item.isFuture && styles.reminderCardPast,
        ]}
      >
        <View style={styles.cardTopRow}>
          <View
            style={[
              styles.badge,
              { backgroundColor: meta.backgroundColor },
            ]}
          >
            <Text style={[styles.badgeText, { color: meta.color }]}>
              {meta.label}
            </Text>
          </View>

          <View
            style={[
              styles.statePill,
              isScheduled
                ? styles.stateScheduled
                : item.isFuture
                  ? styles.statePending
                  : styles.statePast,
            ]}
          >
            <Text
              style={[
                styles.stateText,
                isScheduled
                  ? { color: colors.success }
                  : item.isFuture
                    ? { color: colors.info }
                    : { color: colors.textMuted },
              ]}
            >
              {isScheduled
                ? 'Scheduled'
                : item.isFuture
                  ? 'Ready'
                  : 'Past due'}
            </Text>
          </View>
        </View>

        <Text style={styles.reminderTitle}>{item.title}</Text>
        <Text style={styles.reminderBody} numberOfLines={2}>
          {item.body}
        </Text>
        <Text style={styles.triggerText}>
          Alert time: {formatTriggerTime(item.triggerDate)}
        </Text>
      </View>
    );
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
        <View style={styles.loadingState}>
          <ActivityIndicator size="small" color={colors.primary} />
          <Text style={styles.loadingText}>Loading reminders...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
      <FlatList
        data={reminders}
        keyExtractor={(item) => item.key}
        renderItem={renderReminderItem}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No reminders right now</Text>
            <Text style={styles.emptySubtitle}>
              Turn on a category above or add tasks, utilities, or address
              updates to generate alerts.
            </Text>
          </View>
        }
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => loadAll('refresh')}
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
    marginBottom: spacing.sm,
  },
  feedbackBanner: {
    borderRadius: borderRadius.md,
    borderWidth: 1,
    padding: spacing.md,
    marginBottom: spacing.md,
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  feedbackSuccess: {
    backgroundColor: colors.successSoft,
    borderColor: '#BFE3CD',
  },
  feedbackWarning: {
    backgroundColor: colors.warningSoft,
    borderColor: '#EAD2A6',
  },
  feedbackInfo: {
    backgroundColor: colors.infoSoft,
    borderColor: '#C6DAEC',
  },
  feedbackText: {
    ...typography.caption,
    fontWeight: typography.fontWeight.medium,
    flex: 1,
  },
  dismissText: {
    ...typography.caption,
    color: colors.primaryDark,
    fontWeight: typography.fontWeight.bold,
  },
  cardSpacing: {
    marginBottom: spacing.base,
  },
  permBadge: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.pill,
  },
  permBadgeGranted: {
    backgroundColor: colors.successSoft,
  },
  permBadgePending: {
    backgroundColor: colors.warningSoft,
  },
  permBadgeText: {
    ...typography.caption,
    fontWeight: typography.fontWeight.bold,
  },
  cardActionBtn: {
    marginTop: spacing.base,
    minHeight: 46,
  },
  actionPair: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.base,
  },
  halfBtn: {
    flex: 1,
    minHeight: 46,
  },
  togglesList: {
    marginTop: spacing.sm,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: spacing.sm,
  },
  toggleDivider: {
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  toggleLabelWrap: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  catDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: spacing.sm + 2,
  },
  toggleLabel: {
    ...typography.bodySmall,
    color: colors.textPrimary,
    fontWeight: typography.fontWeight.medium,
  },
  syncMetaRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.md,
    paddingTop: spacing.sm,
    borderTopWidth: 1,
    borderTopColor: colors.divider,
  },
  lastSyncText: {
    ...typography.caption,
    color: colors.textMuted,
    flex: 1,
  },
  clearLink: {
    ...typography.caption,
    color: colors.error,
    fontWeight: typography.fontWeight.semibold,
    marginLeft: spacing.sm,
  },
  headingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  listHeading: {
    ...typography.title,
    color: colors.textPrimary,
    flex: 1,
  },
  smallBtn: {
    minHeight: 36,
    paddingVertical: spacing.xs + 2,
    paddingHorizontal: spacing.base,
    borderRadius: borderRadius.pill,
  },
  smallBtnText: {
    ...typography.caption,
    color: colors.textInverse,
    fontWeight: typography.fontWeight.bold,
  },
  reminderCard: {
    ...cardStyles.base,
    borderRadius: borderRadius.xl,
    padding: spacing.base,
  },
  reminderCardPast: {
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.divider,
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs + 2,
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
  statePill: {
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 2,
    borderRadius: borderRadius.pill,
  },
  stateScheduled: {
    backgroundColor: colors.successSoft,
  },
  statePending: {
    backgroundColor: colors.infoSoft,
  },
  statePast: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
  },
  stateText: {
    ...typography.caption,
    fontWeight: typography.fontWeight.semibold,
  },
  reminderTitle: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
    fontWeight: typography.fontWeight.semibold,
    marginBottom: 2,
  },
  reminderBody: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    lineHeight: 19,
    marginBottom: spacing.xs + 2,
  },
  triggerText: {
    ...typography.caption,
    color: colors.primaryDark,
    fontWeight: typography.fontWeight.medium,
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
