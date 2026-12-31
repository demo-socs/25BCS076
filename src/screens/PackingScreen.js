import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  RefreshControl,
  SafeAreaView,
  ScrollView,
  SectionList,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import AppButton from '../components/AppButton';
import AppInput from '../components/AppInput';
import DashboardCard from '../components/DashboardCard';
import PackingItemCard from '../components/PackingItemCard';
import ProgressBar from '../components/ProgressBar';
import { useAuth } from '../context/AuthContext';
import {
  PACKING_ROOMS,
  createPackingItem,
  getPackingStats,
  groupItemsByBox,
  groupItemsByRoom,
  toggleFragileStatus,
  togglePackedStatus,
} from '../models/packingItem';
import {
  getPackingStorageKey,
  loadUserPackingItems,
  saveUserPackingItems,
} from '../services/packingStorage';
import { validateRequired } from '../utils/validation';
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

const FILTER_OPTIONS = [
  { key: 'all', label: 'All' },
  { key: 'unpacked', label: 'To Pack' },
  { key: 'packed', label: 'Packed' },
  { key: 'fragile', label: 'Fragile' },
];

export default function PackingScreen({ navigation }) {
  const { user } = useAuth();
  const storageKey = getPackingStorageKey(user);
  const hydratedKeyRef = useRef(null);

  const [items, setItems] = useState([]);
  const [groupMode, setGroupMode] = useState('room'); // 'room' | 'box'
  const [filterMode, setFilterMode] = useState('all');
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [storageError, setStorageError] = useState(null);

  // Add Item Modal State
  const [modalVisible, setModalVisible] = useState(false);
  const [itemName, setItemName] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [room, setRoom] = useState('Kitchen');
  const [boxNumber, setBoxNumber] = useState('');
  const [fragile, setFragile] = useState(false);
  const [packed, setPacked] = useState(false);
  const [formErrors, setFormErrors] = useState({});

  const loadItems = useCallback(
    async (mode = 'initial') => {
      if (mode === 'refresh') {
        setIsRefreshing(true);
      } else {
        setIsLoading(true);
      }

      const result = await loadUserPackingItems(user);
      hydratedKeyRef.current = storageKey;
      setItems(result.items);
      setStorageError(result.ok ? null : result.error);
      setIsLoading(false);
      setIsRefreshing(false);
    },
    [user, storageKey]
  );

  useEffect(() => {
    loadItems('initial');
  }, [loadItems]);

  useEffect(() => {
    if (hydratedKeyRef.current !== storageKey) return;
    saveUserPackingItems(user, items).then((res) => {
      if (!res.ok) setStorageError(res.error);
    });
  }, [items, user, storageKey]);

  const handleTogglePacked = useCallback((id) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? togglePackedStatus(item) : item))
    );
  }, []);

  const handleToggleFragile = useCallback((id) => {
    setItems((prev) =>
      prev.map((item) => (item.id === id ? toggleFragileStatus(item) : item))
    );
  }, []);

  const handleDeleteItem = useCallback((targetItem) => {
    Alert.alert(
      'Remove item?',
      `Remove "${targetItem.name}" from your packing list?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Remove',
          style: 'destructive',
          onPress: () =>
            setItems((prev) => prev.filter((item) => item.id !== targetItem.id)),
        },
      ]
    );
  }, []);

  const resetModalForm = () => {
    setItemName('');
    setQuantity('1');
    setRoom('Kitchen');
    setBoxNumber('');
    setFragile(false);
    setPacked(false);
    setFormErrors({});
  };

  const handleAddItem = () => {
    const nextErrors = {};
    const nameErr = validateRequired(itemName, 'Item name');
    if (nameErr) nextErrors.name = nameErr;

    const parsedQty = parseInt(quantity, 10);
    if (!Number.isFinite(parsedQty) || parsedQty < 1) {
      nextErrors.quantity = 'Enter a quantity of 1 or more.';
    }

    setFormErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const newItem = createPackingItem({
      name: itemName,
      quantity: parsedQty,
      room,
      boxNumber,
      fragile,
      packed,
    });

    setItems((prev) => [newItem, ...prev]);
    setModalVisible(false);
    resetModalForm();
  };

  const stats = useMemo(() => getPackingStats(items), [items]);

  const filteredItems = useMemo(() => {
    if (filterMode === 'packed') return items.filter((i) => i.packed);
    if (filterMode === 'unpacked') return items.filter((i) => !i.packed);
    if (filterMode === 'fragile') return items.filter((i) => i.fragile);
    return items;
  }, [items, filterMode]);

  const sections = useMemo(
    () =>
      groupMode === 'room'
        ? groupItemsByRoom(filteredItems)
        : groupItemsByBox(filteredItems),
    [filteredItems, groupMode]
  );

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

      {/* Summary Card */}
      <DashboardCard
        variant="elevated"
        overline="PACKING INVENTORY"
        title={`${stats.percent}% Packed`}
        subtitle={`${stats.packedItems} of ${stats.totalItems} items packed · ${stats.totalQuantity} total units`}
        headerRight={
          <TouchableOpacity
            style={styles.summaryBadge}
            onPress={() => navigation?.navigate('BoxLabels')}
            activeOpacity={opacity.pressed}
            accessibilityRole="button"
            accessibilityLabel="Open printable box labels"
          >
            <Text style={styles.summaryBadgeText}>
              {stats.boxesCount} {stats.boxesCount === 1 ? 'Box' : 'Boxes'} →
            </Text>
          </TouchableOpacity>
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
            <Text style={styles.miniStatValue}>{stats.unpackedItems}</Text>
            <Text style={styles.miniStatLabel}>To Pack</Text>
          </View>
          <View style={styles.miniStat}>
            <Text style={[styles.miniStatValue, { color: colors.success }]}>
              {stats.packedItems}
            </Text>
            <Text style={styles.miniStatLabel}>Packed</Text>
          </View>
          <View style={styles.miniStat}>
            <Text style={[styles.miniStatValue, { color: colors.error }]}>
              {stats.fragileItems}
            </Text>
            <Text style={styles.miniStatLabel}>Fragile</Text>
          </View>
        </View>
      </DashboardCard>

      {/* Group Switcher + Add Button */}
      <View style={styles.toolbarRow}>
        <View style={styles.segmented}>
          {[
            { key: 'room', label: 'By Room' },
            { key: 'box', label: 'By Box' },
          ].map((mode) => {
            const active = groupMode === mode.key;
            return (
              <TouchableOpacity
                key={mode.key}
                style={[styles.segmentBtn, active && styles.segmentBtnActive]}
                onPress={() => setGroupMode(mode.key)}
                activeOpacity={opacity.pressed}
              >
                <Text
                  style={[
                    styles.segmentText,
                    active && styles.segmentTextActive,
                  ]}
                >
                  {mode.label}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>

        <AppButton
          title="+ Add Item"
          onPress={() => {
            resetModalForm();
            setModalVisible(true);
          }}
          style={styles.addBtn}
          textStyle={styles.addBtnText}
        />
      </View>

      {/* Filter Pills */}
      <ScrollView
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filterRow}
      >
        {FILTER_OPTIONS.map((option) => {
          const active = filterMode === option.key;
          return (
            <TouchableOpacity
              key={option.key}
              style={[styles.filterPill, active && styles.filterPillActive]}
              onPress={() => setFilterMode(option.key)}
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
    </View>
  );

  const renderSectionHeader = ({ section }) => (
    <View style={styles.sectionHeader}>
      <View style={styles.sectionTitleRow}>
        <View
          style={[
            styles.sectionDot,
            { backgroundColor: section.color },
          ]}
        />
        <Text style={styles.sectionTitle}>{section.title}</Text>
      </View>
      <View
        style={[
          styles.sectionCountBadge,
          { backgroundColor: section.backgroundColor },
        ]}
      >
        <Text style={[styles.sectionCountText, { color: section.color }]}>
          {section.packedCount}/{section.totalCount} packed
        </Text>
      </View>
    </View>
  );

  if (isLoading) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
        <View style={styles.loadingState}>
          <ActivityIndicator size="small" color={colors.primary} />
          <Text style={styles.loadingText}>Loading packing inventory...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
      <SectionList
        sections={sections}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <PackingItemCard
            item={item}
            onTogglePacked={handleTogglePacked}
            onToggleFragile={handleToggleFragile}
            onDelete={handleDeleteItem}
          />
        )}
        renderSectionHeader={renderSectionHeader}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No matching items</Text>
            <Text style={styles.emptySubtitle}>
              Tap + Add Item to log boxes and belongings, or change your filter.
            </Text>
          </View>
        }
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        stickySectionHeadersEnabled={false}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        refreshControl={
          <RefreshControl
            refreshing={isRefreshing}
            onRefresh={() => loadItems('refresh')}
            tintColor={colors.primary}
            colors={[colors.primary]}
          />
        }
      />

      {/* Quick Add Item Modal */}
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
              <Text style={styles.modalTitle}>Add Packing Item</Text>
              <Text style={styles.modalSubtitle}>
                Track room, box number, fragile handling, and packed status.
              </Text>

              <AppInput
                label="Item name *"
                value={itemName}
                onChangeText={(text) => {
                  setItemName(text);
                  if (formErrors.name) {
                    setFormErrors((prev) => ({ ...prev, name: undefined }));
                  }
                }}
                placeholder="e.g. Ceramic tea cups"
                error={formErrors.name}
              />

              <View style={styles.inlineInputs}>
                <AppInput
                  label="Quantity *"
                  value={quantity}
                  onChangeText={(text) => {
                    setQuantity(text.replace(/[^\d]/g, ''));
                    if (formErrors.quantity) {
                      setFormErrors((prev) => ({
                        ...prev,
                        quantity: undefined,
                      }));
                    }
                  }}
                  keyboardType="number-pad"
                  placeholder="1"
                  containerStyle={styles.halfInput}
                  error={formErrors.quantity}
                />
                <AppInput
                  label="Box number"
                  value={boxNumber}
                  onChangeText={setBoxNumber}
                  placeholder="e.g. 9"
                  containerStyle={styles.halfInput}
                />
              </View>

              <Text style={styles.fieldLabel}>Room</Text>
              <View style={styles.chipRow}>
                {PACKING_ROOMS.map((r) => {
                  const active = room === r.key;
                  return (
                    <TouchableOpacity
                      key={r.key}
                      style={[
                        styles.chip,
                        active && {
                          backgroundColor: r.bg,
                          borderColor: r.color,
                        },
                      ]}
                      onPress={() => setRoom(r.key)}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          active && {
                            color: r.color,
                            fontWeight: typography.fontWeight.bold,
                          },
                        ]}
                      >
                        {r.label}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <View style={styles.toggleRow}>
                <TouchableOpacity
                  style={[
                    styles.togglePill,
                    fragile && styles.toggleFragileActive,
                  ]}
                  onPress={() => setFragile((prev) => !prev)}
                >
                  <Text
                    style={[
                      styles.togglePillText,
                      fragile && { color: colors.error },
                    ]}
                  >
                    {fragile ? '⚠ Fragile' : 'Mark Fragile'}
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.togglePill,
                    packed && styles.togglePackedActive,
                  ]}
                  onPress={() => setPacked((prev) => !prev)}
                >
                  <Text
                    style={[
                      styles.togglePillText,
                      packed && { color: colors.success },
                    ]}
                  >
                    {packed ? '✓ Already Packed' : 'Mark Packed'}
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={styles.modalActions}>
                <AppButton
                  title="Cancel"
                  variant="outline"
                  onPress={() => setModalVisible(false)}
                  style={styles.modalBtn}
                />
                <AppButton
                  title="Save Item"
                  onPress={handleAddItem}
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
    marginBottom: spacing.xs,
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
  summaryBadge: {
    backgroundColor: colors.secondarySoft,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.pill,
  },
  summaryBadgeText: {
    ...typography.caption,
    color: colors.secondaryDark,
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
    color: colors.textPrimary,
  },
  miniStatLabel: {
    ...typography.caption,
    color: colors.textMuted,
  },
  toolbarRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  segmented: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceMuted,
    borderRadius: borderRadius.pill,
    padding: 3,
    borderWidth: 1,
    borderColor: colors.border,
  },
  segmentBtn: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: borderRadius.pill,
  },
  segmentBtnActive: {
    backgroundColor: colors.surface,
    ...shadows.xs,
  },
  segmentText: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: typography.fontWeight.semibold,
  },
  segmentTextActive: {
    color: colors.primaryDark,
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
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingTop: spacing.base,
    paddingBottom: spacing.sm,
  },
  sectionTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  sectionDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    marginRight: spacing.sm,
  },
  sectionTitle: {
    ...typography.title,
    color: colors.textPrimary,
  },
  sectionCountBadge: {
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3,
    borderRadius: borderRadius.pill,
  },
  sectionCountText: {
    ...typography.caption,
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
    maxHeight: '85%',
    ...shadows.lg,
  },
  modalTitle: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.xxs,
  },
  modalSubtitle: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    marginBottom: spacing.base,
  },
  inlineInputs: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  halfInput: {
    flex: 1,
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
  toggleRow: {
    flexDirection: 'row',
    gap: spacing.md,
    marginBottom: spacing.lg,
  },
  togglePill: {
    flex: 1,
    paddingVertical: spacing.sm + 2,
    borderRadius: borderRadius.md,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: colors.background,
    alignItems: 'center',
  },
  toggleFragileActive: {
    backgroundColor: colors.errorSoft,
    borderColor: colors.error,
  },
  togglePackedActive: {
    backgroundColor: colors.successSoft,
    borderColor: colors.success,
  },
  togglePillText: {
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
