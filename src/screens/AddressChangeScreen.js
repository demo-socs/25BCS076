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
import AppDatePicker, {
  formatDisplayDate,
  isValidDate,
  normalizeStartOfDay,
} from '../components/AppDatePicker';
import AppInput from '../components/AppInput';
import DashboardCard from '../components/DashboardCard';
import ProgressBar from '../components/ProgressBar';
import { useAuth } from '../context/AuthContext';
import {
  ADDRESS_CATEGORIES,
  ADDRESS_CATEGORY_LIST,
  ADDRESS_STATUS,
  ADDRESS_STATUS_LIST,
  DEFAULT_ADDRESS_DETAILS,
  REMINDER_OPTIONS,
  createAddressChange,
  getAddressCategoryMeta,
  getAddressStats,
  getAddressStatusMeta,
  getNextStatus,
  getReminderMeta,
  updateAddressChange,
} from '../models/addressChange';
import {
  getAddressStorageKey,
  loadUserAddressData,
  saveUserAddressData,
} from '../services/addressStorage';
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

const FILTER_OPTIONS = [
  { key: 'all', label: 'All' },
  ...ADDRESS_CATEGORY_LIST.map((c) => ({ key: c.key, label: c.label })),
];

function getDeadlineBadge(deadlineIso, status) {
  const date = new Date(deadlineIso);
  if (Number.isNaN(date.getTime())) {
    return { label: 'No deadline', tone: 'normal' };
  }
  const formatted = date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
  });
  if (status === ADDRESS_STATUS.CONFIRMED) {
    return { label: `Done · ${formatted}`, tone: 'done' };
  }
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const due = new Date(date);
  due.setHours(0, 0, 0, 0);
  const diffDays = Math.round(
    (due.getTime() - today.getTime()) / (1000 * 60 * 60 * 24)
  );
  if (diffDays < 0) return { label: `Overdue · ${formatted}`, tone: 'overdue' };
  if (diffDays === 0) return { label: `Today · ${formatted}`, tone: 'today' };
  return { label: `By ${formatted}`, tone: 'normal' };
}

export default function AddressChangeScreen() {
  const { user } = useAuth();
  const storageKey = getAddressStorageKey(user);
  const hydratedKeyRef = useRef(null);

  const today = useMemo(() => normalizeStartOfDay(new Date()), []);
  const maxDate = useMemo(() => {
    const d = new Date(today);
    d.setFullYear(d.getFullYear() + 2);
    return d;
  }, [today]);

  const [details, setDetails] = useState(DEFAULT_ADDRESS_DETAILS);
  const [items, setItems] = useState([]);
  const [selectedCategory, setSelectedCategory] = useState('all');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [storageError, setStorageError] = useState(null);

  // Address Details Modal
  const [detailsModalVisible, setDetailsModalVisible] = useState(false);
  const [draftOldAddress, setDraftOldAddress] = useState('');
  const [draftNewAddress, setDraftNewAddress] = useState('');
  const [draftEffectiveDate, setDraftEffectiveDate] = useState(today);

  // Add / Edit Provider Modal
  const [itemModalVisible, setItemModalVisible] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [provider, setProvider] = useState('');
  const [category, setCategory] = useState(ADDRESS_CATEGORIES.POSTAL);
  const [status, setStatus] = useState(ADDRESS_STATUS.NOT_STARTED);
  const [deadline, setDeadline] = useState(today);
  const [reminder, setReminder] = useState('3d');
  const [notes, setNotes] = useState('');
  const [formErrors, setFormErrors] = useState({});

  const loadData = useCallback(
    async (mode = 'initial') => {
      if (mode === 'refresh') {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }

      const result = await loadUserAddressData(user);
      hydratedKeyRef.current = storageKey;
      setDetails(result.details);
      setItems(result.items);
      setStorageError(result.ok ? null : result.error);
      setIsLoading(false);
      setIsRefreshing(false);
    },
    [user, storageKey]
  );

  useEffect(() => {
    loadData('initial');
  }, [loadData]);

  useEffect(() => {
    if (hydratedKeyRef.current !== storageKey) return;
    saveUserAddressData(user, { details, items }).then((res) => {
      if (!res.ok) setStorageError(res.error);
    });
  }, [details, items, user, storageKey]);

  const stats = useMemo(() => getAddressStats(items), [items]);

  const filteredItems = useMemo(() => {
    const base =
      selectedCategory === 'all'
        ? items
        : items.filter((item) => item.category === selectedCategory);
    return [...base].sort(
      (a, b) => new Date(a.deadline).getTime() - new Date(b.deadline).getTime()
    );
  }, [items, selectedCategory]);

  const openDetailsModal = () => {
    setDraftOldAddress(details.oldAddress || '');
    setDraftNewAddress(details.newAddress || '');
    const parsed = new Date(details.effectiveDate);
    setDraftEffectiveDate(isValidDate(parsed) ? parsed : today);
    setDetailsModalVisible(true);
  };

  const handleSaveDetails = () => {
    setDetails({
      oldAddress: draftOldAddress.trim(),
      newAddress: draftNewAddress.trim(),
      effectiveDate: normalizeStartOfDay(draftEffectiveDate).toISOString(),
    });
    setDetailsModalVisible(false);
  };

  const openAddModal = () => {
    setEditingItem(null);
    setProvider('');
    setCategory(
      selectedCategory !== 'all' ? selectedCategory : ADDRESS_CATEGORIES.POSTAL
    );
    setStatus(ADDRESS_STATUS.NOT_STARTED);
    const defaultDue = new Date(today);
    defaultDue.setDate(defaultDue.getDate() + 14);
    setDeadline(defaultDue);
    setReminder('3d');
    setNotes('');
    setFormErrors({});
    setItemModalVisible(true);
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    setProvider(item.provider);
    setCategory(item.category);
    setStatus(item.status);
    const parsed = new Date(item.deadline);
    setDeadline(isValidDate(parsed) ? parsed : today);
    setReminder(item.reminder || 'none');
    setNotes(item.notes || '');
    setFormErrors({});
    setItemModalVisible(true);
  };

  const handleSaveItem = () => {
    const nextErrors = {};
    const providerErr = validateRequired(provider, 'Service / provider name');
    if (providerErr) nextErrors.provider = providerErr;
    if (!deadline || !isValidDate(deadline)) {
      nextErrors.deadline = 'Please select a valid deadline date.';
    }

    setFormErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const payload = {
      provider: provider.trim(),
      category,
      status,
      deadline: normalizeStartOfDay(deadline).toISOString(),
      reminder,
      notes: notes.trim(),
    };

    if (editingItem) {
      setItems((prev) =>
        prev.map((item) =>
          item.id === editingItem.id ? updateAddressChange(item, payload) : item
        )
      );
    } else {
      const created = createAddressChange(payload);
      setItems((prev) => [created, ...prev]);
    }

    setItemModalVisible(false);
    setEditingItem(null);
  };

  const handleCycleStatus = (item) => {
    const nextStatus = getNextStatus(item.status);
    setItems((prev) =>
      prev.map((entry) =>
        entry.id === item.id
          ? updateAddressChange(entry, { status: nextStatus })
          : entry
      )
    );
  };

  const handleDeleteItem = (targetItem) => {
    Alert.alert(
      'Delete reminder?',
      `Remove "${targetItem.provider}" from your address change list?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () =>
            setItems((prev) => prev.filter((item) => item.id !== targetItem.id)),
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

      {/* Address Details Card */}
      <DashboardCard
        variant="primaryTint"
        overline="SAVED ADDRESS DETAILS"
        title={details.newAddress || 'Add your new home address'}
        subtitle={
          details.oldAddress
            ? `From: ${details.oldAddress}`
            : 'Keep old and new addresses handy while notifying providers.'
        }
        headerRight={
          <TouchableOpacity
            style={styles.editAddressBtn}
            onPress={openDetailsModal}
            accessibilityRole="button"
          >
            <Text style={styles.editAddressText}>
              {details.newAddress ? 'Edit' : 'Add'}
            </Text>
          </TouchableOpacity>
        }
        style={styles.detailsCard}
      >
        <Text style={styles.effectiveText}>
          Effective date: {formatDisplayDate(details.effectiveDate)}
        </Text>
      </DashboardCard>

      {/* Progress Summary Card */}
      <DashboardCard
        variant="elevated"
        overline="UPDATE PROGRESS"
        title={`${stats.percent}% Confirmed`}
        subtitle={`${stats.confirmed} confirmed · ${stats.submitted} submitted · ${stats.pending} pending`}
        headerRight={
          <View style={styles.reminderCountBadge}>
            <Text style={styles.reminderCountText}>
              {stats.remindersOn} reminders
            </Text>
          </View>
        }
        style={styles.summaryCard}
      >
        <ProgressBar
          progress={stats.progress}
          height={10}
          style={styles.progressBar}
        />
      </DashboardCard>

      {/* Category Filter Pills */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
      >
        {FILTER_OPTIONS.map((option) => {
          const active = selectedCategory === option.key;
          return (
            <TouchableOpacity
              key={option.key}
              style={[styles.filterPill, active && styles.filterPillActive]}
              onPress={() => setSelectedCategory(option.key)}
              activeOpacity={opacity.pressed}
            >
              <Text
                style={[styles.filterText, active && styles.filterTextActive]}
              >
                {option.label}
              </Text>
            </TouchableOpacity>
          );
        })}
      </ScrollView>

      <View style={styles.headingRow}>
        <Text style={styles.listHeading}>Services & Providers</Text>
        <AppButton
          title="+ Add Service"
          onPress={openAddModal}
          style={styles.addBtn}
          textStyle={styles.addBtnText}
        />
      </View>
    </View>
  );

  const renderItem = ({ item }) => {
    const catMeta = getAddressCategoryMeta(item.category);
    const statusMeta = getAddressStatusMeta(item.status);
    const reminderMeta = getReminderMeta(item.reminder);
    const deadlineInfo = getDeadlineBadge(item.deadline, item.status);

    return (
      <View
        style={[
          styles.providerCard,
          item.status === ADDRESS_STATUS.CONFIRMED && styles.cardConfirmed,
        ]}
      >
        <View style={styles.cardTopRow}>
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

          <TouchableOpacity
            style={[
              styles.statusPill,
              { backgroundColor: statusMeta.backgroundColor },
            ]}
            onPress={() => handleCycleStatus(item)}
            accessibilityRole="button"
            accessibilityLabel={`Status ${statusMeta.label}. Tap to update.`}
          >
            <Text style={[styles.statusText, { color: statusMeta.color }]}>
              {statusMeta.label} ↻
            </Text>
          </TouchableOpacity>
        </View>

        <Text style={styles.providerName}>{item.provider}</Text>

        {item.notes ? (
          <Text style={styles.notesText} numberOfLines={2}>
            {item.notes}
          </Text>
        ) : null}

        <View style={styles.metaFooter}>
          <View style={styles.infoChips}>
            <Text
              style={[
                styles.deadlineText,
                deadlineInfo.tone === 'overdue' && styles.deadlineOverdue,
                deadlineInfo.tone === 'today' && styles.deadlineToday,
                deadlineInfo.tone === 'done' && styles.deadlineDone,
              ]}
            >
              {deadlineInfo.label}
            </Text>
            <View style={styles.reminderChip}>
              <Text style={styles.reminderChipText}>
                {item.reminder === 'none'
                  ? 'Reminder off'
                  : `Remind: ${reminderMeta.shortLabel}`}
              </Text>
            </View>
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
              onPress={() => handleDeleteItem(item)}
            >
              <Text style={styles.deleteText}>Delete</Text>
            </TouchableOpacity>
          </View>
        </View>
      </View>
    );
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
        <View style={styles.loadingState}>
          <ActivityIndicator size="small" color={colors.primary} />
          <Text style={styles.loadingText}>Loading address reminders...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
      <FlatList
        data={filteredItems}
        keyExtractor={(item) => item.id}
        renderItem={renderItem}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No services in this category</Text>
            <Text style={styles.emptySubtitle}>
              Tap + Add Service to track postal, bank, workplace, or subscription
              address updates.
            </Text>
          </View>
        }
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => loadData('refresh')}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      />

      {/* Edit Address Details Modal */}
      <Modal
        visible={detailsModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setDetailsModalVisible(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <TouchableOpacity
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={() => setDetailsModalVisible(false)}
          />
          <View style={styles.modalSheet}>
            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              <Text style={styles.modalTitle}>Address Details</Text>
              <Text style={styles.modalSubtitle}>
                Save both addresses to reference quickly while submitting changes.
              </Text>

              <AppInput
                label="Old address"
                value={draftOldAddress}
                onChangeText={setDraftOldAddress}
                placeholder="Previous street, city, postal code"
                multiline
                numberOfLines={2}
                inputStyle={styles.multilineInput}
                inputContainerStyle={styles.multilineContainer}
              />

              <AppInput
                label="New address"
                value={draftNewAddress}
                onChangeText={setDraftNewAddress}
                placeholder="New street, apartment, city, postal code"
                multiline
                numberOfLines={2}
                inputStyle={styles.multilineInput}
                inputContainerStyle={styles.multilineContainer}
              />

              <AppDatePicker
                label="Effective date"
                value={draftEffectiveDate}
                onChange={setDraftEffectiveDate}
                maximumDate={maxDate}
              />

              <View style={styles.modalActions}>
                <AppButton
                  title="Cancel"
                  variant="outline"
                  onPress={() => setDetailsModalVisible(false)}
                  style={styles.modalBtn}
                />
                <AppButton
                  title="Save Details"
                  onPress={handleSaveDetails}
                  style={styles.modalBtn}
                />
              </View>
            </ScrollView>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* Add / Edit Provider Modal */}
      <Modal
        visible={itemModalVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setItemModalVisible(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <TouchableOpacity
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={() => setItemModalVisible(false)}
          />
          <View style={styles.modalSheet}>
            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              <Text style={styles.modalTitle}>
                {editingItem ? 'Edit Service Reminder' : 'Add Service Reminder'}
              </Text>

              <AppInput
                label="Service / provider name *"
                value={provider}
                onChangeText={(text) => {
                  setProvider(text);
                  if (formErrors.provider) {
                    setFormErrors((prev) => ({
                      ...prev,
                      provider: undefined,
                    }));
                  }
                }}
                placeholder="e.g. City Bank, Postal Forwarding, Gym"
                error={formErrors.provider}
              />

              <Text style={styles.fieldLabel}>Category</Text>
              <View style={styles.chipRow}>
                {ADDRESS_CATEGORY_LIST.map((item) => {
                  const active = category === item.key;
                  return (
                    <TouchableOpacity
                      key={item.key}
                      style={[
                        styles.chip,
                        active && {
                          backgroundColor: item.backgroundColor,
                          borderColor: item.color,
                        },
                      ]}
                      onPress={() => setCategory(item.key)}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          active && {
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

              <Text style={styles.fieldLabel}>Change Status</Text>
              <View style={styles.statusRow}>
                {ADDRESS_STATUS_LIST.map((item) => {
                  const active = status === item.key;
                  return (
                    <TouchableOpacity
                      key={item.key}
                      style={[
                        styles.statusOption,
                        active && {
                          backgroundColor: item.backgroundColor,
                          borderColor: item.color,
                        },
                      ]}
                      onPress={() => setStatus(item.key)}
                    >
                      <Text
                        style={[
                          styles.statusOptionText,
                          active && {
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

              <AppDatePicker
                label="Deadline *"
                value={deadline}
                onChange={(selected) => {
                  setDeadline(selected);
                  if (formErrors.deadline) {
                    setFormErrors((prev) => ({
                      ...prev,
                      deadline: undefined,
                    }));
                  }
                }}
                maximumDate={maxDate}
                error={formErrors.deadline}
              />

              <Text style={styles.fieldLabel}>Reminder Option</Text>
              <View style={styles.chipRow}>
                {REMINDER_OPTIONS.map((opt) => {
                  const active = reminder === opt.key;
                  return (
                    <TouchableOpacity
                      key={opt.key}
                      style={[styles.chip, active && styles.chipActive]}
                      onPress={() => setReminder(opt.key)}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          active && styles.chipTextActive,
                        ]}
                      >
                        {opt.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <AppInput
                label="Notes / reference (optional)"
                value={notes}
                onChangeText={setNotes}
                placeholder="Confirmation number, contact email, or steps"
                multiline
                numberOfLines={2}
                inputStyle={styles.multilineInput}
                inputContainerStyle={styles.multilineContainer}
              />

              <View style={styles.modalActions}>
                <AppButton
                  title="Cancel"
                  variant="outline"
                  onPress={() => setItemModalVisible(false)}
                  style={styles.modalBtn}
                />
                <AppButton
                  title={editingItem ? 'Save Changes' : 'Save Reminder'}
                  onPress={handleSaveItem}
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
  detailsCard: {
    marginBottom: spacing.base,
  },
  editAddressBtn: {
    backgroundColor: colors.surface,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 1,
    borderRadius: borderRadius.pill,
    borderWidth: 1,
    borderColor: colors.primaryMuted,
  },
  editAddressText: {
    ...typography.caption,
    color: colors.primaryDark,
    fontWeight: typography.fontWeight.bold,
  },
  effectiveText: {
    ...typography.caption,
    color: colors.primaryDark,
    fontWeight: typography.fontWeight.semibold,
    marginTop: spacing.sm,
  },
  summaryCard: {
    marginBottom: spacing.base,
  },
  reminderCountBadge: {
    backgroundColor: colors.secondarySoft,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.pill,
  },
  reminderCountText: {
    ...typography.caption,
    color: colors.secondaryDark,
    fontWeight: typography.fontWeight.bold,
  },
  progressBar: {
    marginTop: spacing.md,
  },
  filterRow: {
    gap: spacing.sm,
    paddingVertical: spacing.xs,
    marginBottom: spacing.base,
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

  // Provider Card
  providerCard: {
    ...cardStyles.base,
    borderRadius: borderRadius.xl,
    padding: spacing.base,
  },
  cardConfirmed: {
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.divider,
  },
  cardTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.sm,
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
  statusPill: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.pill,
  },
  statusText: {
    ...typography.caption,
    fontWeight: typography.fontWeight.bold,
  },
  providerName: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
    fontWeight: typography.fontWeight.semibold,
    marginBottom: spacing.xs,
  },
  notesText: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    lineHeight: 19,
    marginBottom: spacing.sm,
  },
  metaFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  infoChips: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.sm,
  },
  deadlineText: {
    ...typography.caption,
    color: colors.textMuted,
    fontWeight: typography.fontWeight.semibold,
  },
  deadlineOverdue: {
    color: colors.error,
  },
  deadlineToday: {
    color: colors.secondaryDark,
  },
  deadlineDone: {
    color: colors.success,
  },
  reminderChip: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: borderRadius.pill,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 2,
  },
  reminderChipText: {
    ...typography.caption,
    color: colors.textSecondary,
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

  // Modals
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
    maxHeight: '88%',
    ...shadows.lg,
  },
  modalTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },
  modalSubtitle: {
    ...typography.bodySmall,
    color: colors.textSecondary,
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
  chipActive: {
    backgroundColor: colors.primarySoft,
    borderColor: colors.primary,
  },
  chipText: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: typography.fontWeight.semibold,
  },
  chipTextActive: {
    color: colors.primaryDark,
    fontWeight: typography.fontWeight.bold,
  },
  statusRow: {
    flexDirection: 'row',
    gap: spacing.sm,
    marginBottom: spacing.base,
  },
  statusOption: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.background,
  },
  statusOptionText: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: typography.fontWeight.semibold,
  },
  modalActions: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.xs,
  },
  modalBtn: {
    flex: 1,
    minHeight: 48,
  },
});
