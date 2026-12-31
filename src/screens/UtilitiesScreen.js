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
  isValidDate,
  normalizeStartOfDay,
} from '../components/AppDatePicker';
import AppInput from '../components/AppInput';
import DashboardCard from '../components/DashboardCard';
import ProgressBar from '../components/ProgressBar';
import { useAuth } from '../context/AuthContext';
import {
  UTILITY_STATUS,
  UTILITY_STATUS_LIST,
  UTILITY_TYPES,
  UTILITY_TYPE_LIST,
  createUtilityTransfer,
  getNextUtilityStatus,
  getUtilityStats,
  getUtilityStatusMeta,
  getUtilityTypeMeta,
  toggleUtilityCompleted,
  updateUtilityTransfer,
} from '../models/utilityTransfer';
import { loadUserAddressData } from '../services/addressStorage';
import {
  getUtilitiesStorageKey,
  loadUserUtilities,
  saveUserUtilities,
} from '../services/utilityStorage';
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
  ...UTILITY_TYPE_LIST.map((u) => ({ key: u.key, label: u.label })),
];

function formatTransferDate(dateIso, status) {
  const date = new Date(dateIso);
  if (Number.isNaN(date.getTime())) return { label: 'No date', tone: 'normal' };
  const formatted = date.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
  if (status === UTILITY_STATUS.COMPLETED) {
    return { label: `Transferred · ${formatted}`, tone: 'done' };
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
  return { label: `Transfer: ${formatted}`, tone: 'normal' };
}

export default function UtilitiesScreen() {
  const { user } = useAuth();
  const storageKey = getUtilitiesStorageKey(user);
  const hydratedKeyRef = useRef(null);

  const today = useMemo(() => normalizeStartOfDay(new Date()), []);
  const maxDate = useMemo(() => {
    const d = new Date(today);
    d.setFullYear(d.getFullYear() + 2);
    return d;
  }, [today]);

  const [items, setItems] = useState([]);
  const [savedAddresses, setSavedAddresses] = useState({
    oldAddress: '',
    newAddress: '',
  });
  const [selectedType, setSelectedType] = useState('all');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [storageError, setStorageError] = useState(null);

  // Add / Edit Utility Modal State
  const [modalVisible, setModalVisible] = useState(false);
  const [editingItem, setEditingItem] = useState(null);
  const [type, setType] = useState(UTILITY_TYPES.ELECTRICITY);
  const [providerName, setProviderName] = useState('');
  const [accountNumber, setAccountNumber] = useState('');
  const [contactPhone, setContactPhone] = useState('');
  const [oldAddress, setOldAddress] = useState('');
  const [newAddress, setNewAddress] = useState('');
  const [transferDate, setTransferDate] = useState(today);
  const [status, setStatus] = useState(UTILITY_STATUS.NOT_STARTED);
  const [notes, setNotes] = useState('');
  const [formErrors, setFormErrors] = useState({});

  const loadData = useCallback(
    async (mode = 'initial') => {
      if (mode === 'refresh') {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }

      const [utilResult, addrResult] = await Promise.all([
        loadUserUtilities(user),
        loadUserAddressData(user),
      ]);

      hydratedKeyRef.current = storageKey;
      setItems(utilResult.items);
      setStorageError(utilResult.ok ? null : utilResult.error);
      if (addrResult?.details) {
        setSavedAddresses({
          oldAddress: addrResult.details.oldAddress || '',
          newAddress: addrResult.details.newAddress || '',
        });
      }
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
    saveUserUtilities(user, items).then((res) => {
      if (!res.ok) setStorageError(res.error);
    });
  }, [items, user, storageKey]);

  const stats = useMemo(() => getUtilityStats(items), [items]);

  const filteredItems = useMemo(() => {
    const base =
      selectedType === 'all'
        ? items
        : items.filter((item) => item.type === selectedType);
    return [...base].sort(
      (a, b) =>
        new Date(a.transferDate).getTime() - new Date(b.transferDate).getTime()
    );
  }, [items, selectedType]);

  const openAddModal = () => {
    setEditingItem(null);
    setType(
      selectedType !== 'all' ? selectedType : UTILITY_TYPES.ELECTRICITY
    );
    setProviderName('');
    setAccountNumber('');
    setContactPhone('');
    setOldAddress(savedAddresses.oldAddress);
    setNewAddress(savedAddresses.newAddress);
    const defaultDate = new Date(today);
    defaultDate.setDate(defaultDate.getDate() + 14);
    setTransferDate(defaultDate);
    setStatus(UTILITY_STATUS.NOT_STARTED);
    setNotes('');
    setFormErrors({});
    setModalVisible(true);
  };

  const openEditModal = (item) => {
    setEditingItem(item);
    setType(item.type);
    setProviderName(item.providerName);
    setAccountNumber(item.accountNumber || '');
    setContactPhone(item.contactPhone || '');
    setOldAddress(item.oldAddress || '');
    setNewAddress(item.newAddress || '');
    const parsed = new Date(item.transferDate);
    setTransferDate(isValidDate(parsed) ? parsed : today);
    setStatus(item.status);
    setNotes(item.notes || '');
    setFormErrors({});
    setModalVisible(true);
  };

  const handleSave = () => {
    const nextErrors = {};
    const providerErr = validateRequired(providerName, 'Provider name');
    if (providerErr) nextErrors.providerName = providerErr;
    if (!transferDate || !isValidDate(transferDate)) {
      nextErrors.transferDate = 'Please select a valid transfer date.';
    }

    setFormErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const payload = {
      type,
      providerName: providerName.trim(),
      accountNumber: accountNumber.trim(),
      contactPhone: contactPhone.trim(),
      oldAddress: oldAddress.trim(),
      newAddress: newAddress.trim(),
      transferDate: normalizeStartOfDay(transferDate).toISOString(),
      status,
      notes: notes.trim(),
    };

    if (editingItem) {
      setItems((prev) =>
        prev.map((item) =>
          item.id === editingItem.id
            ? updateUtilityTransfer(item, payload)
            : item
        )
      );
    } else {
      const created = createUtilityTransfer(payload);
      setItems((prev) => [created, ...prev]);
    }

    setModalVisible(false);
    setEditingItem(null);
  };

  const handleToggleCompleted = (id) => {
    setItems((prev) =>
      prev.map((item) =>
        item.id === id ? toggleUtilityCompleted(item) : item
      )
    );
  };

  const handleCycleStatus = (item) => {
    const next = getNextUtilityStatus(item.status);
    setItems((prev) =>
      prev.map((entry) =>
        entry.id === item.id
          ? updateUtilityTransfer(entry, { status: next })
          : entry
      )
    );
  };

  const handleDelete = (targetItem) => {
    Alert.alert(
      'Delete utility transfer?',
      `Remove "${targetItem.providerName}" from your utility tracker?`,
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

      {/* Completion Tracking Summary Card */}
      <DashboardCard
        variant="elevated"
        overline="UTILITY TRANSFER PROGRESS"
        title={`${stats.percent}% Transferred`}
        subtitle={`${stats.completed} of ${stats.total} utility services completed`}
        headerRight={
          <View style={styles.countBadge}>
            <Text style={styles.countBadgeText}>
              {stats.completed}/{stats.total}
            </Text>
          </View>
        }
        style={styles.summaryCard}
      >
        <ProgressBar
          progress={stats.progress}
          height={12}
          style={styles.progressBar}
        />

        <View style={styles.miniStatsRow}>
          <View style={styles.miniStat}>
            <Text style={[styles.miniStatValue, { color: colors.warning }]}>
              {stats.pending}
            </Text>
            <Text style={styles.miniStatLabel}>Pending</Text>
          </View>
          <View style={styles.miniStat}>
            <Text style={[styles.miniStatValue, { color: colors.info }]}>
              {stats.scheduled}
            </Text>
            <Text style={styles.miniStatLabel}>Scheduled</Text>
          </View>
          <View style={styles.miniStat}>
            <Text style={[styles.miniStatValue, { color: colors.success }]}>
              {stats.completed}
            </Text>
            <Text style={styles.miniStatLabel}>Completed</Text>
          </View>
        </View>
      </DashboardCard>

      {/* Utility Type Filter Pills */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
      >
        {FILTER_OPTIONS.map((opt) => {
          const active = selectedType === opt.key;
          return (
            <TouchableOpacity
              key={opt.key}
              style={[styles.filterPill, active && styles.filterPillActive]}
              onPress={() => setSelectedType(opt.key)}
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

      <View style={styles.headingRow}>
        <Text style={styles.listHeading}>Utility Services</Text>
        <AppButton
          title="+ Add Utility"
          onPress={openAddModal}
          style={styles.addBtn}
          textStyle={styles.addBtnText}
        />
      </View>
    </View>
  );

  const renderItem = ({ item }) => {
    const typeMeta = getUtilityTypeMeta(item.type);
    const statusMeta = getUtilityStatusMeta(item.status);
    const dateInfo = formatTransferDate(item.transferDate, item.status);

    return (
      <View
        style={[
          styles.utilityCard,
          item.completed && styles.utilityCardCompleted,
        ]}
      >
        <View style={styles.cardTopRow}>
          <View style={styles.leftBadges}>
            <TouchableOpacity
              style={[
                styles.checkbox,
                item.completed && styles.checkboxChecked,
              ]}
              onPress={() => handleToggleCompleted(item.id)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              accessibilityRole="checkbox"
              accessibilityState={{ checked: item.completed }}
            >
              {item.completed ? <Text style={styles.checkmark}>✓</Text> : null}
            </TouchableOpacity>

            <View
              style={[
                styles.badge,
                { backgroundColor: typeMeta.backgroundColor },
              ]}
            >
              <Text style={[styles.badgeText, { color: typeMeta.color }]}>
                {typeMeta.label}
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={[
              styles.statusPill,
              { backgroundColor: statusMeta.backgroundColor },
            ]}
            onPress={() => handleCycleStatus(item)}
            accessibilityRole="button"
            accessibilityLabel={`Status ${statusMeta.label}. Tap to cycle.`}
          >
            <Text style={[styles.statusText, { color: statusMeta.color }]}>
              {statusMeta.label} ↻
            </Text>
          </TouchableOpacity>
        </View>

        <Text
          style={[
            styles.providerName,
            item.completed && styles.providerNameDone,
          ]}
        >
          {item.providerName}
        </Text>

        {(item.accountNumber || item.contactPhone) && (
          <Text style={styles.providerMeta}>
            {[
              item.accountNumber ? `Acct: ${item.accountNumber}` : null,
              item.contactPhone ? item.contactPhone : null,
            ]
              .filter(Boolean)
              .join('  ·  ')}
          </Text>
        )}

        {(item.oldAddress || item.newAddress) && (
          <View style={styles.addressBlock}>
            <Text style={styles.addressLine} numberOfLines={1}>
              <Text style={styles.addressTag}>From: </Text>
              {item.oldAddress || 'Not set'}
            </Text>
            <Text style={styles.addressLine} numberOfLines={1}>
              <Text style={styles.addressTag}>To: </Text>
              {item.newAddress || 'Not set'}
            </Text>
          </View>
        )}

        {item.notes ? (
          <Text style={styles.notesText} numberOfLines={2}>
            {item.notes}
          </Text>
        ) : null}

        <View style={styles.footerRow}>
          <Text
            style={[
              styles.dateText,
              dateInfo.tone === 'overdue' && styles.dateOverdue,
              dateInfo.tone === 'today' && styles.dateToday,
              dateInfo.tone === 'done' && styles.dateDone,
            ]}
          >
            {dateInfo.label}
          </Text>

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
    );
  };

  if (isLoading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
        <View style={styles.loadingState}>
          <ActivityIndicator size="small" color={colors.primary} />
          <Text style={styles.loadingText}>Loading utility transfers...</Text>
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
            <Text style={styles.emptyTitle}>No utilities in this filter</Text>
            <Text style={styles.emptySubtitle}>
              Tap + Add Utility to track electricity, water, gas, internet, or
              other home services.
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

      {/* Add / Edit Utility Modal */}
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
                {editingItem ? 'Edit Utility Transfer' : 'Add Utility Transfer'}
              </Text>

              <Text style={styles.fieldLabel}>Utility Type</Text>
              <View style={styles.chipRow}>
                {UTILITY_TYPE_LIST.map((opt) => {
                  const active = type === opt.key;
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
                      onPress={() => setType(opt.key)}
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

              <AppInput
                label="Provider name *"
                value={providerName}
                onChangeText={(text) => {
                  setProviderName(text);
                  if (formErrors.providerName) {
                    setFormErrors((prev) => ({
                      ...prev,
                      providerName: undefined,
                    }));
                  }
                }}
                placeholder="e.g. Metro Grid Power, FiberWave"
                error={formErrors.providerName}
              />

              <View style={styles.inlineRow}>
                <AppInput
                  label="Account #"
                  value={accountNumber}
                  onChangeText={setAccountNumber}
                  placeholder="Optional"
                  containerStyle={styles.halfInput}
                />
                <AppInput
                  label="Phone"
                  value={contactPhone}
                  onChangeText={setContactPhone}
                  placeholder="Optional"
                  keyboardType="phone-pad"
                  containerStyle={styles.halfInput}
                />
              </View>

              <AppInput
                label="Old address"
                value={oldAddress}
                onChangeText={setOldAddress}
                placeholder="Service disconnect address"
              />

              <AppInput
                label="New address"
                value={newAddress}
                onChangeText={setNewAddress}
                placeholder="Service activation address"
              />

              <AppDatePicker
                label="Transfer date *"
                value={transferDate}
                onChange={(selected) => {
                  setTransferDate(selected);
                  if (formErrors.transferDate) {
                    setFormErrors((prev) => ({
                      ...prev,
                      transferDate: undefined,
                    }));
                  }
                }}
                maximumDate={maxDate}
                error={formErrors.transferDate}
              />

              <Text style={styles.fieldLabel}>Transfer Status</Text>
              <View style={styles.statusRow}>
                {UTILITY_STATUS_LIST.map((opt) => {
                  const active = status === opt.key;
                  return (
                    <TouchableOpacity
                      key={opt.key}
                      style={[
                        styles.statusOption,
                        active && {
                          backgroundColor: opt.backgroundColor,
                          borderColor: opt.color,
                        },
                      ]}
                      onPress={() => setStatus(opt.key)}
                    >
                      <Text
                        style={[
                          styles.statusOptionText,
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

              <AppInput
                label="Notes (optional)"
                value={notes}
                onChangeText={setNotes}
                placeholder="Appointment window, meter photo reminder, etc."
                multiline
                numberOfLines={2}
                inputStyle={styles.multilineInput}
                inputContainerStyle={styles.multilineContainer}
              />

              <View style={styles.modalActions}>
                <AppButton
                  title="Cancel"
                  variant="outline"
                  onPress={() => setModalVisible(false)}
                  style={styles.modalBtn}
                />
                <AppButton
                  title={editingItem ? 'Save Changes' : 'Save Utility'}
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
  summaryCard: {
    marginBottom: spacing.base,
  },
  countBadge: {
    backgroundColor: colors.primarySoft,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.pill,
  },
  countBadgeText: {
    ...typography.caption,
    color: colors.primaryDark,
    fontWeight: typography.fontWeight.bold,
  },
  progressBar: {
    marginTop: spacing.md,
    marginBottom: spacing.base,
  },
  miniStatsRow: {
    flexDirection: 'row',
    gap: spacing.sm,
  },
  miniStat: {
    flex: 1,
    backgroundColor: colors.surfaceMuted,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.sm,
    alignItems: 'center',
  },
  miniStatValue: {
    ...typography.title,
  },
  miniStatLabel: {
    ...typography.caption,
    color: colors.textMuted,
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

  // Utility Card
  utilityCard: {
    ...cardStyles.base,
    borderRadius: borderRadius.xl,
    padding: spacing.base,
  },
  utilityCardCompleted: {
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
  leftBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: borderRadius.round,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: colors.success,
    borderColor: colors.success,
  },
  checkmark: {
    color: colors.textInverse,
    fontSize: 12,
    fontWeight: typography.fontWeight.bold,
    lineHeight: 14,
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
    marginBottom: 2,
  },
  providerNameDone: {
    color: colors.textMuted,
    textDecorationLine: 'line-through',
  },
  providerMeta: {
    ...typography.caption,
    color: colors.textSecondary,
    marginBottom: spacing.sm,
  },
  addressBlock: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.sm,
    gap: 2,
  },
  addressLine: {
    ...typography.caption,
    color: colors.textPrimary,
  },
  addressTag: {
    fontWeight: typography.fontWeight.bold,
    color: colors.textSecondary,
  },
  notesText: {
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
  dateText: {
    ...typography.caption,
    color: colors.textMuted,
    fontWeight: typography.fontWeight.semibold,
  },
  dateOverdue: {
    color: colors.error,
  },
  dateToday: {
    color: colors.secondaryDark,
  },
  dateDone: {
    color: colors.success,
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
  inlineRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  halfInput: {
    flex: 1,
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
  multilineContainer: {
    alignItems: 'flex-start',
    paddingVertical: spacing.xs,
  },
  multilineInput: {
    minHeight: 68,
    textAlignVertical: 'top',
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
