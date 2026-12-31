import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  FlatList,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  Share,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  useWindowDimensions,
} from 'react-native';
import { useFocusEffect } from '@react-navigation/native';
import AppButton from '../components/AppButton';
import AppInput from '../components/AppInput';
import DashboardCard from '../components/DashboardCard';
import EmptyState from '../components/EmptyState';
import ProgressBar from '../components/ProgressBar';
import { useAuth } from '../context/AuthContext';
import { usePacking } from '../context/PackingContext';
import { useTasks } from '../context/TasksContext';
import { ADDRESS_STATUS, getAddressStats } from '../models/addressChange';
import { getMovingDayStats } from '../models/movingDayTask';
import { UTILITY_STATUS, getUtilityStats } from '../models/utilityTransfer';
import { loadUserAddressData } from '../services/addressStorage';
import { loadUserMovingDayTasks } from '../services/movingDayStorage';
import { loadUserMoveDate } from '../services/taskStorage';
import { loadUserUtilities } from '../services/utilityStorage';
import theme from '../theme/theme';

const {
  colors,
  spacing,
  borderRadius,
  typography,
  cardStyles,
  badgeStyles,
  layout,
  opacity,
} = theme;

const FILTER_OPTIONS = [
  { key: 'all', label: 'All' },
  { key: 'deadlines', label: 'Upcoming Deadlines' },
  { key: 'completed', label: 'Completed' },
  { key: 'transfers', label: 'Pending Transfers' },
  { key: 'packing', label: 'Packing' },
];

function formatShortDate(iso) {
  if (!iso) return null;
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return null;
  return date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
}

function getDaysDiff(iso) {
  if (!iso) return null;
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const target = new Date(iso);
  if (Number.isNaN(target.getTime())) return null;
  target.setHours(0, 0, 0, 0);
  return Math.round(
    (target.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
  );
}

export default function ReportsScreen({ navigation }) {
  const { user } = useAuth();
  const { tasks, stats: taskStats, reloadTasks } = useTasks();
  const {
    items: packingItems,
    boxes,
    itemStats,
    boxStats,
    overallStats: packingStats,
    reloadPacking,
  } = usePacking();
  const { width } = useWindowDimensions();
  const isCompact = width < 380;

  const [addressItems, setAddressItems] = useState([]);
  const [utilityItems, setUtilityItems] = useState([]);
  const [movingDayTasks, setMovingDayTasks] = useState([]);
  const [moveDate, setMoveDate] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState('all');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const hasLoadedOnceRef = useRef(false);

  const loadSecondaryData = useCallback(
    async (mode = 'initial') => {
      if (mode === 'initial') setIsLoading(true);

      const [addrRes, utilRes, mdayRes, dateRes] = await Promise.all([
        loadUserAddressData(user),
        loadUserUtilities(user),
        loadUserMovingDayTasks(user),
        loadUserMoveDate(user),
      ]);

      setAddressItems(addrRes.items || []);
      setUtilityItems(utilRes.items || []);
      setMovingDayTasks(mdayRes.tasks || []);
      setMoveDate(dateRes.date || null);
      setIsLoading(false);
    },
    [user]
  );

  useFocusEffect(
    useCallback(() => {
      const mode = hasLoadedOnceRef.current ? 'focus' : 'initial';
      hasLoadedOnceRef.current = true;
      loadSecondaryData(mode);
    }, [loadSecondaryData])
  );

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await Promise.all([
        reloadTasks(),
        reloadPacking(),
        loadSecondaryData('refresh'),
      ]);
    } finally {
      setIsRefreshing(false);
    }
  };

  const addressStats = useMemo(
    () => getAddressStats(addressItems),
    [addressItems]
  );
  const utilityStats = useMemo(
    () => getUtilityStats(utilityItems),
    [utilityItems]
  );
  const movingDayStats = useMemo(
    () => getMovingDayStats(movingDayTasks),
    [movingDayTasks]
  );

  const summary = useMemo(() => {
    const totalTasksCombined = taskStats.total + movingDayStats.total;
    const completedTasksCombined =
      taskStats.completed + movingDayStats.completed;

    const pendingTransfers =
      utilityItems.filter((u) => u.status !== UTILITY_STATUS.COMPLETED).length +
      addressItems.filter((a) => a.status !== ADDRESS_STATUS.CONFIRMED).length;

    const overallTotal =
      taskStats.total +
      movingDayStats.total +
      packingStats.total +
      addressStats.total +
      utilityStats.total;
    const overallDone =
      taskStats.completed +
      movingDayStats.completed +
      packingStats.completed +
      addressStats.confirmed +
      utilityStats.completed;
    const overallProgress = overallTotal > 0 ? overallDone / overallTotal : 0;

    const upcomingDeadlines =
      tasks.filter((t) => !t.completed && t.dueDate).length +
      utilityItems.filter((u) => u.status !== UTILITY_STATUS.COMPLETED).length +
      addressItems.filter((a) => a.status !== ADDRESS_STATUS.CONFIRMED).length;

    const moveDateIso =
      moveDate instanceof Date && !Number.isNaN(moveDate.getTime())
        ? moveDate.toISOString()
        : typeof moveDate === 'string'
          ? moveDate
          : null;
    const daysLeft = moveDateIso ? getDaysDiff(moveDateIso) : null;

    return {
      totalTasksCombined,
      completedTasksCombined,
      pendingTransfers,
      upcomingDeadlines,
      overallTotal,
      overallDone,
      overallProgress,
      overallPercent: Math.round(overallProgress * 100),
      daysLeft,
    };
  }, [
    tasks,
    taskStats,
    movingDayStats,
    packingStats,
    addressItems,
    addressStats,
    utilityItems,
    utilityStats,
    moveDate,
  ]);

  const moduleBreakdown = useMemo(
    () => [
      {
        key: 'timeline',
        label: 'Moving Timeline',
        route: 'Timeline',
        done: taskStats.completed,
        total: taskStats.total,
        progress: taskStats.progress,
        percent: taskStats.percent,
        color: colors.categories.packing,
      },
      {
        key: 'packing',
        label: 'Packing Items',
        route: 'Packing',
        done: itemStats.packedItems,
        total: itemStats.totalItems,
        progress: itemStats.progress,
        percent: itemStats.percent,
        color: colors.categories.essentials,
      },
      {
        key: 'boxes',
        label: 'Box Labels',
        route: 'BoxLabels',
        done: boxStats.packedBoxes,
        total: boxStats.totalBoxes,
        progress: boxStats.progress,
        percent: boxStats.percent,
        color: colors.categories.utilities,
      },
      {
        key: 'address',
        label: 'Address Changes',
        route: 'AddressChange',
        done: addressStats.confirmed,
        total: addressStats.total,
        progress: addressStats.progress,
        percent: addressStats.percent,
        color: colors.categories.documents,
      },
      {
        key: 'utilities',
        label: 'Utility Transfers',
        route: 'Utilities',
        done: utilityStats.completed,
        total: utilityStats.total,
        progress: utilityStats.progress,
        percent: utilityStats.percent,
        color: colors.info,
      },
      {
        key: 'movingDay',
        label: 'Moving Day',
        route: 'MovingDay',
        done: movingDayStats.completed,
        total: movingDayStats.total,
        progress: movingDayStats.progress,
        percent: movingDayStats.percent,
        color: colors.primary,
      },
    ],
    [
      taskStats,
      itemStats,
      boxStats,
      addressStats,
      utilityStats,
      movingDayStats,
    ]
  );

  // Unified searchable & filterable report entries
  const allEntries = useMemo(() => {
    const entries = [];

    tasks.forEach((task) => {
      const diff = getDaysDiff(task.dueDate);
      entries.push({
        id: `tl_${task.id}`,
        title: task.title,
        subtitle: task.description || 'Timeline milestone',
        moduleLabel: 'Timeline',
        route: 'Timeline',
        dateIso: task.dueDate,
        dateLabel: formatShortDate(task.dueDate),
        isCompleted: task.completed,
        isTransfer: false,
        isPacking: false,
        isDeadline: !task.completed && Boolean(task.dueDate),
        statusLabel: task.completed
          ? 'Completed'
          : diff !== null && diff < 0
            ? 'Overdue'
            : 'Pending',
        tone: task.completed
          ? 'success'
          : diff !== null && diff < 0
            ? 'error'
            : 'warning',
        sortKey: task.dueDate ? new Date(task.dueDate).getTime() : Number.MAX_SAFE_INTEGER,
      });
    });

    movingDayTasks.forEach((task) => {
      entries.push({
        id: `md_${task.id}`,
        title: task.title,
        subtitle: `Assigned: ${task.assignedTo || 'Unassigned'}${
          task.timeSlot ? ` · ${task.timeSlot}` : ''
        }`,
        moduleLabel: 'Moving Day',
        route: 'MovingDay',
        dateIso: moveDate ? moveDate.toISOString() : null,
        dateLabel: task.timeSlot || formatShortDate(moveDate?.toISOString()),
        isCompleted: task.completed,
        isTransfer: false,
        isPacking: false,
        isDeadline: !task.completed,
        statusLabel: task.completed ? 'Completed' : 'Pending',
        tone: task.completed ? 'success' : 'warning',
        sortKey: moveDate ? moveDate.getTime() : Number.MAX_SAFE_INTEGER - 1,
      });
    });

    utilityItems.forEach((u) => {
      const done = u.status === UTILITY_STATUS.COMPLETED;
      const diff = getDaysDiff(u.transferDate);
      entries.push({
        id: `ut_${u.id}`,
        title: `${u.providerName} (${u.type})`,
        subtitle: u.newAddress || u.notes || 'Utility service transfer',
        moduleLabel: 'Utilities',
        route: 'Utilities',
        dateIso: u.transferDate,
        dateLabel: formatShortDate(u.transferDate),
        isCompleted: done,
        isTransfer: !done,
        isPacking: false,
        isDeadline: !done,
        statusLabel: done
          ? 'Completed'
          : u.status === UTILITY_STATUS.SCHEDULED
            ? 'Scheduled'
            : diff !== null && diff < 0
              ? 'Overdue'
              : 'Pending',
        tone: done
          ? 'success'
          : u.status === UTILITY_STATUS.SCHEDULED
            ? 'info'
            : diff !== null && diff < 0
              ? 'error'
              : 'warning',
        sortKey: u.transferDate ? new Date(u.transferDate).getTime() : Number.MAX_SAFE_INTEGER,
      });
    });

    addressItems.forEach((a) => {
      const done = a.status === ADDRESS_STATUS.CONFIRMED;
      const diff = getDaysDiff(a.deadline);
      entries.push({
        id: `ad_${a.id}`,
        title: a.provider,
        subtitle: a.notes || `Address update · ${a.category}`,
        moduleLabel: 'Address',
        route: 'AddressChange',
        dateIso: a.deadline,
        dateLabel: formatShortDate(a.deadline),
        isCompleted: done,
        isTransfer: !done,
        isPacking: false,
        isDeadline: !done,
        statusLabel: done
          ? 'Confirmed'
          : a.status === ADDRESS_STATUS.SUBMITTED
            ? 'Submitted'
            : diff !== null && diff < 0
              ? 'Overdue'
              : 'Pending',
        tone: done
          ? 'success'
          : a.status === ADDRESS_STATUS.SUBMITTED
            ? 'info'
            : diff !== null && diff < 0
              ? 'error'
              : 'warning',
        sortKey: a.deadline ? new Date(a.deadline).getTime() : Number.MAX_SAFE_INTEGER,
      });
    });

    packingItems.forEach((item) => {
      entries.push({
        id: `pk_${item.id}`,
        title: item.name,
        subtitle: `${item.room}${
          item.boxNumber ? ` · Box #${item.boxNumber}` : ''
        } · Qty ${item.quantity}${item.fragile ? ' · Fragile' : ''}`,
        moduleLabel: 'Packing',
        route: 'Packing',
        dateIso: null,
        dateLabel: null,
        isCompleted: item.packed,
        isTransfer: false,
        isPacking: true,
        isDeadline: false,
        statusLabel: item.packed ? 'Packed' : 'To Pack',
        tone: item.packed ? 'success' : 'secondary',
        sortKey: Number.MAX_SAFE_INTEGER - 2,
      });
    });

    boxes.forEach((box) => {
      entries.push({
        id: `bx_${box.id}`,
        title: `${box.id} · ${box.destinationRoom}`,
        subtitle: box.contents || `From ${box.room}`,
        moduleLabel: 'Box Label',
        route: 'BoxLabels',
        dateIso: null,
        dateLabel: null,
        isCompleted: Boolean(box.packed),
        isTransfer: false,
        isPacking: true,
        isDeadline: false,
        statusLabel: box.packed ? 'Packed' : 'Open Box',
        tone: box.packed ? 'success' : 'secondary',
        sortKey: Number.MAX_SAFE_INTEGER - 3,
      });
    });

    return entries.sort((a, b) => a.sortKey - b.sortKey);
  }, [tasks, movingDayTasks, utilityItems, addressItems, packingItems, boxes, moveDate]);

  const filteredEntries = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return allEntries.filter((entry) => {
      if (activeFilter === 'deadlines' && !entry.isDeadline) return false;
      if (activeFilter === 'completed' && !entry.isCompleted) return false;
      if (activeFilter === 'transfers' && !entry.isTransfer) return false;
      if (activeFilter === 'packing' && !entry.isPacking) return false;

      if (!q) return true;
      return (
        entry.title.toLowerCase().includes(q) ||
        entry.subtitle.toLowerCase().includes(q) ||
        entry.moduleLabel.toLowerCase().includes(q) ||
        entry.statusLabel.toLowerCase().includes(q)
      );
    });
  }, [allEntries, activeFilter, searchQuery]);

  const handleShareReport = async () => {
    const lines = [
      'MovingMate — Relocation Summary Report',
      '======================================',
      `Overall Progress:   ${summary.overallPercent}% (${summary.overallDone}/${summary.overallTotal})`,
      `Completed Tasks:    ${summary.completedTasksCombined}/${summary.totalTasksCombined}`,
      `Packing Status:     ${packingStats.percent}% (${packingStats.completed}/${packingStats.total})`,
      `Pending Transfers:  ${summary.pendingTransfers}`,
      `Upcoming Deadlines: ${summary.upcomingDeadlines}`,
      '',
      'Module Breakdown:',
      ...moduleBreakdown.map(
        (m) => `- ${m.label}: ${m.done}/${m.total} (${m.percent}%)`
      ),
    ];

    try {
      await Share.share({
        title: 'MovingMate Relocation Report',
        message: lines.join('\n'),
      });
    } catch {
      Alert.alert(
        'Share unavailable',
        'Could not open the share sheet on this device.'
      );
    }
  };

  const getToneStyle = (tone) => {
    if (tone === 'success') {
      return { bg: colors.successSoft, color: colors.success };
    }
    if (tone === 'error') {
      return { bg: colors.errorSoft, color: colors.error };
    }
    if (tone === 'info') {
      return { bg: colors.infoSoft, color: colors.info };
    }
    if (tone === 'secondary') {
      return { bg: colors.secondarySoft, color: colors.secondaryDark };
    }
    return { bg: colors.warningSoft, color: colors.warning };
  };

  const renderHeader = () => (
    <View style={styles.headerContainer}>
      {/* Hero Relocation Summary */}
      <DashboardCard
        variant="hero"
        badgeText={
          summary.daysLeft === null
            ? 'Summary Report'
            : summary.daysLeft > 0
              ? `${summary.daysLeft}d to Moving Day`
              : summary.daysLeft === 0
                ? 'Moving Day!'
                : 'Settling In'
        }
        headerRight={
          <TouchableOpacity
            style={styles.exportBtn}
            onPress={handleShareReport}
            accessibilityRole="button"
          >
            <Text style={styles.exportBtnText}>Export</Text>
          </TouchableOpacity>
        }
        title={`${summary.overallPercent}% Relocation Complete`}
        subtitle={`${summary.overallDone} of ${summary.overallTotal} total milestones, items, boxes & transfers done`}
        style={styles.heroCard}
      >
        <ProgressBar
          progress={summary.overallProgress}
          height={12}
          trackColor="rgba(255, 255, 255, 0.25)"
          fillColor={colors.accentLight}
          style={styles.heroBar}
        />
      </DashboardCard>

      {/* Responsive 2x2 KPI Grid */}
      <View style={styles.kpiGrid}>
        <DashboardCard
          variant="base"
          overline="COMPLETED TASKS"
          title={`${summary.completedTasksCombined}/${summary.totalTasksCombined}`}
          subtitle="Timeline & move day"
          onPress={() => navigation?.navigate('Timeline')}
          style={[styles.kpiCard, isCompact && styles.kpiCardFull]}
        />
        <DashboardCard
          variant="base"
          overline="PACKING STATUS"
          title={`${packingStats.percent}%`}
          subtitle={`${packingStats.completed}/${packingStats.total} items & boxes`}
          onPress={() => navigation?.navigate('Packing')}
          style={[styles.kpiCard, isCompact && styles.kpiCardFull]}
        />
        <DashboardCard
          variant="base"
          overline="PENDING TRANSFERS"
          title={`${summary.pendingTransfers}`}
          subtitle="Utilities & address"
          onPress={() => navigation?.navigate('Utilities')}
          style={[styles.kpiCard, isCompact && styles.kpiCardFull]}
        />
        <DashboardCard
          variant="base"
          overline="UPCOMING DEADLINES"
          title={`${summary.upcomingDeadlines}`}
          subtitle="Open dated items"
          onPress={() => navigation?.navigate('Reminders')}
          style={[styles.kpiCard, isCompact && styles.kpiCardFull]}
        />
      </View>

      {/* Module Breakdown */}
      <DashboardCard
        variant="elevated"
        overline="BREAKDOWN BY MODULE"
        title="Progress Overview"
        subtitle="Tap any category to open and update it"
        style={styles.breakdownCard}
      >
        <View style={styles.breakdownList}>
          {moduleBreakdown.map((mod) => (
            <TouchableOpacity
              key={mod.key}
              style={styles.breakdownRow}
              onPress={() => navigation?.navigate(mod.route)}
              activeOpacity={opacity.pressed}
            >
              <View style={styles.breakdownMeta}>
                <Text style={styles.breakdownLabel}>{mod.label}</Text>
                <Text style={styles.breakdownCount}>
                  {mod.done}/{mod.total} ({mod.percent}%)
                </Text>
              </View>
              <ProgressBar
                progress={mod.progress}
                height={8}
                fillColor={mod.color}
              />
            </TouchableOpacity>
          ))}
        </View>
      </DashboardCard>

      {/* Search & Filters */}
      <Text style={styles.sectionTitle}>Detailed Activity & Deadlines</Text>
      <AppInput
        value={searchQuery}
        onChangeText={setSearchQuery}
        placeholder="Search tasks, providers, rooms, or status..."
        rightLabel={searchQuery ? 'Clear' : undefined}
        onRightLabelPress={() => setSearchQuery('')}
        autoCapitalize="none"
        autoCorrect={false}
        containerStyle={styles.searchContainer}
      />

      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
      >
        {FILTER_OPTIONS.map((opt) => {
          const active = activeFilter === opt.key;
          return (
            <TouchableOpacity
              key={opt.key}
              style={[styles.filterPill, active && styles.filterPillActive]}
              onPress={() => setActiveFilter(opt.key)}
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

      <Text style={styles.resultMeta}>
        Showing {filteredEntries.length}{' '}
        {filteredEntries.length === 1 ? 'entry' : 'entries'}
      </Text>
    </View>
  );

  const renderEntry = ({ item }) => {
    const toneStyle = getToneStyle(item.tone);
    return (
      <TouchableOpacity
        style={[styles.entryCard, item.isCompleted && styles.entryCardDone]}
        onPress={() => navigation?.navigate(item.route)}
        activeOpacity={opacity.pressed}
      >
        <View style={styles.entryTopRow}>
          <View style={styles.modulePill}>
            <Text style={styles.modulePillText}>{item.moduleLabel}</Text>
          </View>

          <View style={[styles.statusPill, { backgroundColor: toneStyle.bg }]}>
            <Text style={[styles.statusText, { color: toneStyle.color }]}>
              {item.statusLabel}
            </Text>
          </View>
        </View>

        <Text
          style={[
            styles.entryTitle,
            item.isCompleted && styles.entryTitleDone,
          ]}
        >
          {item.title}
        </Text>

        <View style={styles.entryFooter}>
          <Text style={styles.entrySubtitle} numberOfLines={1}>
            {item.subtitle}
          </Text>
          {item.dateLabel ? (
            <Text style={styles.entryDate}>{item.dateLabel}</Text>
          ) : null}
        </View>
      </TouchableOpacity>
    );
  };

  if (isLoading && allEntries.length === 0) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
        <View style={styles.loadingState}>
          <ActivityIndicator size="small" color={colors.primary} />
          <Text style={styles.loadingText}>Building relocation report...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
      <FlatList
        data={filteredEntries}
        keyExtractor={(item) => item.id}
        renderItem={renderEntry}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={
          <EmptyState
            badgeText="No Matches"
            title="No matching records found"
            message="Try another search keyword or switch filters to see all tasks, packing items, and transfers."
            actionTitle={
              searchQuery || activeFilter !== 'all'
                ? 'Clear Search & Filters'
                : undefined
            }
            onActionPress={() => {
              setSearchQuery('');
              setActiveFilter('all');
            }}
          />
        }
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        contentContainerStyle={styles.listContent}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        ListFooterComponent={
          <View style={styles.footerWrap}>
            <AppButton
              title="Share Relocation Summary"
              variant="outline"
              onPress={handleShareReport}
            />
          </View>
        }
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
    marginBottom: spacing.sm,
  },
  heroCard: {
    marginBottom: spacing.base,
  },
  exportBtn: {
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 1,
    borderRadius: borderRadius.pill,
  },
  exportBtnText: {
    ...typography.caption,
    color: colors.textInverse,
    fontWeight: typography.fontWeight.bold,
  },
  heroBar: {
    marginTop: spacing.md,
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    justifyContent: 'space-between',
    gap: spacing.md,
    marginBottom: spacing.base,
  },
  kpiCard: {
    width: '47.5%',
    flexGrow: 1,
    padding: spacing.base,
  },
  kpiCardFull: {
    width: '100%',
  },
  breakdownCard: {
    marginBottom: spacing.xl,
  },
  breakdownList: {
    marginTop: spacing.md,
    gap: spacing.md,
  },
  breakdownRow: {
    gap: spacing.xs + 2,
  },
  breakdownMeta: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
  },
  breakdownLabel: {
    ...typography.bodySmall,
    color: colors.textPrimary,
    fontWeight: typography.fontWeight.medium,
  },
  breakdownCount: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: typography.fontWeight.semibold,
  },
  sectionTitle: {
    ...typography.title,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  searchContainer: {
    marginBottom: spacing.sm,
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
  resultMeta: {
    ...typography.caption,
    color: colors.textMuted,
    marginBottom: spacing.xs,
  },
  entryCard: {
    ...cardStyles.base,
    borderRadius: borderRadius.lg,
    padding: spacing.base,
  },
  entryCardDone: {
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.divider,
  },
  entryTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.xs + 2,
  },
  modulePill: {
    ...badgeStyles.base,
    backgroundColor: colors.surfaceMuted,
    paddingVertical: 2,
    paddingHorizontal: spacing.sm + 2,
  },
  modulePillText: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: typography.fontWeight.semibold,
  },
  statusPill: {
    ...badgeStyles.base,
    paddingVertical: 2,
    paddingHorizontal: spacing.sm + 2,
  },
  statusText: {
    ...typography.caption,
    fontWeight: typography.fontWeight.bold,
  },
  entryTitle: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
    fontWeight: typography.fontWeight.semibold,
    marginBottom: 2,
  },
  entryTitleDone: {
    color: colors.textMuted,
    textDecorationLine: 'line-through',
  },
  entryFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
  },
  entrySubtitle: {
    ...typography.caption,
    color: colors.textSecondary,
    flex: 1,
  },
  entryDate: {
    ...typography.caption,
    color: colors.primaryDark,
    fontWeight: typography.fontWeight.semibold,
  },
  separator: {
    height: spacing.md,
  },
  footerWrap: {
    marginTop: spacing.xl,
  },
});
