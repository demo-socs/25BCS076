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
import AsyncStorage from '@react-native-async-storage/async-storage';
import AppButton from '../components/AppButton';
import DashboardCard from '../components/DashboardCard';
import ProgressBar from '../components/ProgressBar';
import { useAuth } from '../context/AuthContext';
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

const DEFAULT_MILESTONES = [
  { id: 'm1', label: 'Confirm moving date & budget', done: true },
  { id: 'm2', label: 'Declutter & sort each room', done: true },
  { id: 'm3', label: 'Pack fragile kitchen items', done: false },
  { id: 'm4', label: 'Schedule utilities & internet transfer', done: false },
  { id: 'm5', label: 'Pack first-night essentials box', done: false },
];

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
    route: 'Boxes',
    title: 'Box Labels',
    subtitle: 'Track inventory',
    badge: 'Pack',
    color: colors.categories.essentials,
    bg: colors.categories.essentialsSoft,
  },
  {
    key: 'utilities',
    route: 'Utilities',
    title: 'Utilities',
    subtitle: 'Address & bills',
    badge: 'Switch',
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

function formatMoveDate(date) {
  return date.toLocaleDateString(undefined, {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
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
  const userKey = user?.id || user?.email || 'guest';
  const moveDateStorageKey = `@movingmate/moveDate/${userKey}`;
  const milestonesStorageKey = `@movingmate/milestones/${userKey}`;

  const [moveDate, setMoveDate] = useState(createDefaultMoveDate);
  const [milestones, setMilestones] = useState(DEFAULT_MILESTONES);
  const [showDateAdjuster, setShowDateAdjuster] = useState(false);

  useEffect(() => {
    let isMounted = true;

    async function loadDashboardState() {
      try {
        const [savedDate, savedMilestones] = await Promise.all([
          AsyncStorage.getItem(moveDateStorageKey),
          AsyncStorage.getItem(milestonesStorageKey),
        ]);

        if (!isMounted) return;

        if (savedDate) {
          const parsed = new Date(savedDate);
          if (!Number.isNaN(parsed.getTime())) {
            setMoveDate(parsed);
          }
        }
        if (savedMilestones) {
          const parsed = JSON.parse(savedMilestones);
          if (Array.isArray(parsed) && parsed.length > 0) {
            setMilestones(parsed);
          }
        }
      } catch {
        // Keep safe defaults if local storage read fails
      }
    }

    loadDashboardState();
    return () => {
      isMounted = false;
    };
  }, [moveDateStorageKey, milestonesStorageKey]);

  const daysRemaining = useMemo(() => getDaysUntil(moveDate), [moveDate]);
  const moveStage = useMemo(() => getMoveStage(daysRemaining), [daysRemaining]);

  const completedCount = useMemo(
    () => milestones.filter((item) => item.done).length,
    [milestones]
  );
  const progressRatio =
    milestones.length > 0 ? completedCount / milestones.length : 0;
  const progressPercent = Math.round(progressRatio * 100);

  const adjustMoveDate = async (deltaDays) => {
    const nextDate = new Date(moveDate);
    nextDate.setDate(nextDate.getDate() + deltaDays);
    setMoveDate(nextDate);
    try {
      await AsyncStorage.setItem(moveDateStorageKey, nextDate.toISOString());
    } catch {
      // Ignore write failure for non-critical preference
    }
  };

  const toggleMilestone = async (id) => {
    const nextMilestones = milestones.map((item) =>
      item.id === id ? { ...item, done: !item.done } : item
    );
    setMilestones(nextMilestones);
    try {
      await AsyncStorage.setItem(
        milestonesStorageKey,
        JSON.stringify(nextMilestones)
      );
    } catch {
      // Ignore write failure for non-critical preference
    }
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
            <TouchableOpacity
              style={styles.adjustToggle}
              onPress={() => setShowDateAdjuster((prev) => !prev)}
              hitSlop={layout.hitSlop}
              accessibilityRole="button"
              accessibilityLabel="Adjust moving date"
            >
              <Text style={styles.adjustToggleText}>
                {showDateAdjuster ? 'Done' : 'Adjust date'}
              </Text>
            </TouchableOpacity>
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
                Target: {formatMoveDate(moveDate)}
              </Text>
            </View>
          </View>

          {showDateAdjuster && (
            <View style={styles.dateAdjustRow}>
              {[
                { label: '-7d', delta: -7 },
                { label: '-1d', delta: -1 },
                { label: '+1d', delta: 1 },
                { label: '+7d', delta: 7 },
              ].map((step) => (
                <TouchableOpacity
                  key={step.label}
                  style={styles.dateStepButton}
                  onPress={() => adjustMoveDate(step.delta)}
                  activeOpacity={opacity.pressed}
                  accessibilityRole="button"
                  accessibilityLabel={`Shift move date by ${step.label}`}
                >
                  <Text style={styles.dateStepText}>{step.label}</Text>
                </TouchableOpacity>
              ))}
            </View>
          )}
        </DashboardCard>

        {/* Relocation Progress Card */}
        <DashboardCard
          variant="elevated"
          overline="RELOCATION PROGRESS"
          title={`${progressPercent}% Ready to Move`}
          subtitle={`${completedCount} of ${milestones.length} key milestones completed`}
          headerRight={
            <View style={styles.percentPill}>
              <Text style={styles.percentPillText}>
                {completedCount}/{milestones.length}
              </Text>
            </View>
          }
          style={styles.progressCard}
        >
          <ProgressBar
            progress={progressRatio}
            height={12}
            style={styles.progressBar}
          />

          <View style={styles.milestoneList}>
            {milestones.map((item) => (
              <TouchableOpacity
                key={item.id}
                style={styles.milestoneRow}
                onPress={() => toggleMilestone(item.id)}
                activeOpacity={opacity.pressed}
                accessibilityRole="checkbox"
                accessibilityState={{ checked: item.done }}
                accessibilityLabel={item.label}
              >
                <View
                  style={[
                    styles.checkbox,
                    item.done && styles.checkboxChecked,
                  ]}
                >
                  {item.done ? <Text style={styles.checkmark}>✓</Text> : null}
                </View>
                <Text
                  style={[
                    styles.milestoneText,
                    item.done && styles.milestoneTextDone,
                  ]}
                >
                  {item.label}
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
  dateAdjustRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginTop: spacing.base,
    gap: spacing.sm,
  },
  dateStepButton: {
    flex: 1,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    borderRadius: borderRadius.md,
    paddingVertical: spacing.sm,
    alignItems: 'center',
  },
  dateStepText: {
    ...typography.caption,
    color: colors.textInverse,
    fontWeight: typography.fontWeight.bold,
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
    marginBottom: spacing.xl,
  },
  quickCard: {
    width: '47.5%',
    flexGrow: 1,
    padding: spacing.base,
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
