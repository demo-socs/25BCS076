import React, { useEffect, useMemo, useState } from 'react';
import {
  Alert,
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
  clampDate,
  formatDisplayDate,
  isValidDate,
  normalizeStartOfDay,
} from '../components/AppDatePicker';
import DashboardCard from '../components/DashboardCard';
import ProgressBar from '../components/ProgressBar';
import { useAuth } from '../context/AuthContext';
import { useTasks } from '../context/TasksContext';
import { sortTasksByDueDate } from '../models/movingTask';
import { loadUserMoveDate, saveUserMoveDate } from '../services/taskStorage';
import theme from '../theme/theme';

const {
  colors,
  spacing,
  borderRadius,
  typography,
  shadows,
  layout,
  opacity,
} = theme;

const QUICK_ACTIONS = [
  {
    key: 'checklists',
    route: 'Timeline',
    title: 'Checklists',
    subtitle: 'Tasks & timeline',
    badge: 'Plan',
    color: colors.categories.packing,
    bg: colors.categories.packingSoft,
  },
  {
    key: 'boxes',
    route: 'Packing',
    title: 'Packing List',
    subtitle: 'Rooms & items',
    badge: 'Pack',
    color: colors.categories.essentials,
    bg: colors.categories.essentialsSoft,
  },
  {
    key: 'labels',
    route: 'BoxLabels',
    title: 'Box Labels',
    subtitle: 'Print & search',
    badge: 'Labels',
    color: colors.categories.utilities,
    bg: colors.categories.utilitiesSoft,
  },
  {
    key: 'profile',
    route: 'Profile',
    title: 'My Profile',
    subtitle: 'Account details',
    badge: 'Account',
    color: colors.primary,
    bg: colors.primarySoft,
  },
];

function getTimeGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

function getFirstName(fullName = '') {
  const trimmed = String(fullName).trim();
  if (!trimmed) return 'Mover';
  return trimmed.split(/\s+/)[0];
}

function createDefaultMoveDate() {
  const date = new Date();
  date.setHours(0, 0, 0, 0);
  date.setDate(date.getDate() + 28);
  return date;
}

function getDaysUntil(targetDate) {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(targetDate);
  target.setHours(0, 0, 0, 0);
  const msPerDay = 1000 * 60 * 60 * 24;
  return Math.round((target.getTime() - today.getTime()) / msPerDay);
}

function getMoveStage(daysLeft) {
  if (daysLeft < 0) return 'Settling In';
  if (daysLeft === 0) return 'Moving Day!';
  if (daysLeft <= 7) return 'Final Week';
  if (daysLeft <= 21) return 'Packing Phase';
  return 'Planning Phase';
}

export default function DashboardScreen({ navigation }) {
  const { user, logout } = useAuth();
  const { tasks, stats, toggleComplete } = useTasks();

  const today = useMemo(() => normalizeStartOfDay(new Date()), []);
  const maxMoveDate = useMemo(() => {
    const d = new Date(today);
    d.setFullYear(d.getFullYear() + 3);
    return d;
  }, [today]);

  const [moveDate, setMoveDate] = useState(createDefaultMoveDate);

  useEffect(() => {
    let isMounted = true;

    async function loadMoveDate() {
      const result = await loadUserMoveDate(user);
      if (isMounted && result.date) {
        setMoveDate(result.date);
      }
    }

    loadMoveDate();
    return () => {
      isMounted = false;
    };
  }, [user]);

  const daysRemaining = useMemo(() => getDaysUntil(moveDate), [moveDate]);
  const moveStage = useMemo(() => getMoveStage(daysRemaining), [daysRemaining]);

  const previewTasks = useMemo(
    () => sortTasksByDueDate(tasks).slice(0, 5),
    [tasks]
  );

  const handleMoveDateChange = async (selectedDate) => {
    if (!isValidDate(selectedDate)) return;
    const safeDate = clampDate(selectedDate, today, maxMoveDate);
    setMoveDate(safeDate);
    await saveUserMoveDate(user, safeDate);
  };

  const handleQuickAction = (action) => {
    const availableRoutes = navigation?.getState?.()?.routeNames || [];
    if (availableRoutes.includes(action.route)) {
      navigation.navigate(action.route);
    } else if (action.route === 'Profile') {
      navigation?.navigate('Profile');
    } else {
      Alert.alert(
        action.title,
        `${action.title} is ready to be connected as your next MovingMate module.`
      );
    }
  };

  const confirmLogout = () => {
    Alert.alert(
      'Log out of MovingMate?',
      'Your moving date and checklist progress will stay saved on this device.',
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Log out',
          style: 'destructive',
          onPress: () => logout(),
        },
      ]
    );
  };

  const firstName = getFirstName(user?.name);
  const greeting = getTimeGreeting();

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Personalised Greeting Header */}
        <View style={styles.header}>
          <View style={styles.headerCopy}>
            <Text style={styles.overline}>MOVINGMATE DASHBOARD</Text>
            <Text style={styles.greeting}>
              {greeting}, {firstName}
            </Text>
            <Text style={styles.headerSub}>
              Let&apos;s keep your move calm and on track today.
            </Text>
          </View>
          <TouchableOpacity
            style={styles.avatarButton}
            onPress={() => navigation?.navigate('Profile')}
            activeOpacity={opacity.pressed}
            accessibilityRole="button"
            accessibilityLabel="Open account profile"
          >
            <Text style={styles.avatarText}>
              {firstName.charAt(0).toUpperCase()}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Moving Date Countdown Card */}
        <DashboardCard
          variant="hero"
          badgeText={moveStage}
          headerRight={
            <AppDatePicker
              label="Moving Date"
              value={moveDate}
              onChange={handleMoveDateChange}
              minimumDate={today}
              maximumDate={maxMoveDate}
              containerStyle={styles.heroDatePicker}
              renderTrigger={({ onPress }) => (
                <TouchableOpacity
                  style={styles.adjustToggle}
                  onPress={onPress}
                  hitSlop={layout.hitSlop}
                  accessibilityRole="button"
                  accessibilityLabel="Change moving date"
                >
                  <Text style={styles.adjustToggleText}>Change date</Text>
                </TouchableOpacity>
              )}
            />
          }
          style={styles.heroCard}
        >
          <View style={styles.countdownRow}>
            <Text style={styles.countdownNumber}>
              {daysRemaining > 0
                ? daysRemaining
                : daysRemaining === 0
                  ? '0'
                  : Math.abs(daysRemaining)}
            </Text>
            <View style={styles.countdownCopy}>
              <Text style={styles.countdownLabel}>
                {daysRemaining > 1
                  ? 'days until moving day'
                  : daysRemaining === 1
                    ? 'day until moving day'
                    : daysRemaining === 0
                      ? 'Today is moving day!'
                      : 'days since your move'}
              </Text>
              <Text style={styles.moveDateText}>
                Target: {formatDisplayDate(moveDate)}
              </Text>
            </View>
          </View>
        </DashboardCard>

        {/* Relocation Progress Card */}
        <DashboardCard
          variant="elevated"
          overline="RELOCATION PROGRESS"
          title={`${stats.percent}% Ready to Move`}
          subtitle={`${stats.completed} of ${stats.total} moving tasks completed`}
          headerRight={
            <View style={styles.percentPill}>
              <Text style={styles.percentPillText}>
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

          <View style={styles.milestoneList}>
            {previewTasks.map((item) => (
              <TouchableOpacity
                key={item.id}
                style={styles.milestoneRow}
                onPress={() => toggleComplete(item.id)}
                activeOpacity={opacity.pressed}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: item.completed }}
                accessibilityLabel={item.title}
              >
                <View
                  style={[
                    styles.checkbox,
                    item.completed && styles.checkboxChecked,
                  ]}
                >
                  {item.completed ? (
                    <Text style={styles.checkmark}>✓</Text>
                  ) : null}
                </View>
                <Text
                  style={[
                    styles.milestoneText,
                    item.completed && styles.milestoneTextDone,
                  ]}
                  numberOfLines={1}
                >
                  {item.title}
                </Text>
              </TouchableOpacity>
            ))}
          </View>
        </DashboardCard>

        {/* Quick Actions Grid */}
        <Text style={styles.sectionTitle}>Quick Actions</Text>
        <View style={styles.quickGrid}>
          {QUICK_ACTIONS.map((action) => (
            <DashboardCard
              key={action.key}
              variant="base"
              badgeText={action.badge}
              badgeColor={action.color}
              badgeBackgroundColor={action.bg}
              title={action.title}
              subtitle={action.subtitle}
              onPress={() => handleQuickAction(action)}
              style={styles.quickCard}
            />
          ))}
        </View>

        {/* Address Change Reminders Banner */}
        <DashboardCard
          variant="primaryTint"
          badgeText="Reminders"
          title="Address Change Tracker"
          subtitle="Postal forwarding, banks, workplaces & subscriptions"
          headerRight={<Text style={styles.bannerArrow}>→</Text>}
          onPress={() => navigation?.navigate('AddressChange')}
          style={styles.moduleBanner}
        />

        {/* Utility Transfers Banner */}
        <DashboardCard
          variant="base"
          badgeText="Utilities"
          title="Utility Transfers"
          subtitle="Electricity, water, gas, internet & other home services"
          headerRight={<Text style={styles.bannerArrow}>→</Text>}
          onPress={() => navigation?.navigate('Utilities')}
          style={styles.moduleBanner}
        />

        {/* Moving-Day Checklist Banner */}
        <DashboardCard
          variant="elevated"
          badgeText="Move Day"
          title="Moving-Day Checklist"
          subtitle="Loading, transport, movers, keys, cleaning & inspection"
          headerRight={<Text style={styles.bannerArrow}>→</Text>}
          onPress={() => navigation?.navigate('MovingDay')}
          style={styles.moduleBanner}
        />

        {/* Family & Helper Sharing Banner */}
        <DashboardCard
          variant="primaryTint"
          badgeText="Team"
          title="Family & Helper Sharing"
          subtitle="Add helpers, assign tasks & track shared responsibilities"
          headerRight={<Text style={styles.bannerArrow}>→</Text>}
          onPress={() => navigation?.navigate('Household')}
          style={styles.moduleBanner}
        />

        {/* Reminders & Notifications Banner */}
        <DashboardCard
          variant="base"
          badgeText="Alerts"
          title="Reminders & Notifications"
          subtitle="Manage local alerts for deadlines, address, utilities & move day"
          headerRight={<Text style={styles.bannerArrow}>→</Text>}
          onPress={() => navigation?.navigate('Reminders')}
          style={styles.moduleBanner}
        />

        {/* Reports Summary Banner */}
        <DashboardCard
          variant="elevated"
          badgeText="Report"
          title="Relocation Summary Report"
          subtitle="Overall progress, packing status, pending transfers & search"
          headerRight={<Text style={styles.bannerArrow}>→</Text>}
          onPress={() => navigation?.navigate('Reports')}
          style={styles.addressBanner}
        />

        {/* Logout Confirmation Card */}
        <DashboardCard
          variant="warmTint"
          overline="ACCOUNT"
          title="Need to step away?"
          subtitle="You can safely log out and pick up your relocation plan anytime."
          style={styles.logoutCard}
        >
          <AppButton
            title="Log out"
            variant="outline"
            onPress={confirmLogout}
            style={styles.logoutButton}
            accessibilityLabel="Log out with confirmation"
          />
        </DashboardCard>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  scrollContent: {
    paddingHorizontal: layout.screenPadding,
    paddingTop: spacing.base,
    paddingBottom: spacing.xxl,
    maxWidth: layout.maxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },

  // Greeting Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  headerCopy: {
    flex: 1,
    paddingRight: spacing.md,
  },
  overline: {
    ...typography.overline,
    color: colors.secondaryDark,
    marginBottom: spacing.xxs,
  },
  greeting: {
    ...typography.h2,
    color: colors.textPrimary,
    marginBottom: 2,
  },
  headerSub: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  avatarButton: {
    width: 46,
    height: 46,
    borderRadius: borderRadius.round,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.xs,
  },
  avatarText: {
    ...typography.title,
    color: colors.textInverse,
  },

  // Hero Countdown Card
  heroCard: {
    marginBottom: spacing.lg,
  },
  heroDatePicker: {
    marginBottom: 0,
  },
  adjustToggle: {
    backgroundColor: 'rgba(255, 255, 255, 0.16)',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 1,
    borderRadius: borderRadius.pill,
  },
  adjustToggleText: {
    ...typography.caption,
    color: colors.textInverse,
    fontWeight: typography.fontWeight.semibold,
  },
  countdownRow: {
    flexDirection: 'row',
    alignItems: 'center',
    marginTop: spacing.xs,
  },
  countdownNumber: {
    fontSize: 52,
    lineHeight: 56,
    fontWeight: typography.fontWeight.bold,
    color: colors.textInverse,
    marginRight: spacing.base,
  },
  countdownCopy: {
    flex: 1,
  },
  countdownLabel: {
    ...typography.subtitle,
    color: colors.textInverse,
    fontWeight: typography.fontWeight.semibold,
    marginBottom: spacing.xxs,
  },
  moveDateText: {
    ...typography.bodySmall,
    color: 'rgba(255, 255, 255, 0.85)',
  },

  // Progress Card
  progressCard: {
    marginBottom: spacing.xl,
  },
  percentPill: {
    backgroundColor: colors.primarySoft,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.pill,
  },
  percentPillText: {
    ...typography.caption,
    color: colors.primaryDark,
    fontWeight: typography.fontWeight.bold,
  },
  progressBar: {
    marginTop: spacing.md,
    marginBottom: spacing.base,
  },
  milestoneList: {
    gap: spacing.sm,
  },
  milestoneRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.xs + 2,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: borderRadius.xs + 2,
    borderWidth: 1.5,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
  },
  checkboxChecked: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  checkmark: {
    color: colors.textInverse,
    fontSize: 13,
    fontWeight: typography.fontWeight.bold,
    lineHeight: 15,
  },
  milestoneText: {
    ...typography.bodySmall,
    color: colors.textPrimary,
    flex: 1,
  },
  milestoneTextDone: {
    color: colors.textMuted,
    textDecorationLine: 'line-through',
  },

  // Quick Actions
  sectionTitle: {
    ...typography.title,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  quickGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: spacing.md,
    marginBottom: spacing.md,
  },
  quickCard: {
    width: '47.5%',
    flexGrow: 1,
    padding: spacing.base,
  },
  moduleBanner: {
    marginBottom: spacing.md,
  },
  addressBanner: {
    marginBottom: spacing.xl,
  },
  bannerArrow: {
    ...typography.title,
    color: colors.primaryDark,
  },

  // Logout Section
  logoutCard: {
    marginBottom: spacing.sm,
  },
  logoutButton: {
    marginTop: spacing.base,
    borderColor: colors.secondaryDark,
  },
});
