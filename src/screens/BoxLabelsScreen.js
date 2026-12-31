import React, { useMemo, useState } from 'react';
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
  Share,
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
import { usePacking } from '../context/PackingContext';
import {
  BOX_ROOMS,
  buildPrintableLabelText,
  generateBoxId,
  searchBoxes,
} from '../models/boxLabel';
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
} = theme;

const BARCODE_WIDTHS = [3, 1, 2, 4, 1, 2, 1, 3, 2, 1, 4, 1, 2, 3, 1, 2, 1, 3];

function FakeBarcode() {
  return (
    <View style={styles.barcodeRow} accessible={false}>
      {BARCODE_WIDTHS.map((w, idx) => (
        <View
          key={idx}
          style={[
            styles.barcodeBar,
            {
              width: w,
              marginRight: idx % 2 === 0 ? 2 : 3,
            },
          ]}
        />
      ))}
    </View>
  );
}

export default function BoxLabelsScreen() {
  const {
    boxes,
    boxStats,
    isLoading,
    storageError,
    clearStorageError,
    reloadPacking,
    addBox,
    updateBox,
    deleteBox,
    toggleBoxPacked,
  } = usePacking();

  const [searchQuery, setSearchQuery] = useState('');
  const [isRefreshing, setIsRefreshing] = useState(false);

  // Add / Edit Modal State
  const [formVisible, setFormVisible] = useState(false);
  const [editingBox, setEditingBox] = useState(null);
  const [originRoom, setOriginRoom] = useState('Kitchen');
  const [destinationRoom, setDestinationRoom] = useState('Kitchen');
  const [contents, setContents] = useState('');
  const [fragile, setFragile] = useState(false);
  const [packed, setPacked] = useState(false);
  const [formErrors, setFormErrors] = useState({});

  // Printable Label Preview State
  const [previewBox, setPreviewBox] = useState(null);
  const [isPrinting, setIsPrinting] = useState(false);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    try {
      await reloadPacking();
    } finally {
      setIsRefreshing(false);
    }
  };

  const filteredBoxes = useMemo(
    () => searchBoxes(boxes, searchQuery),
    [boxes, searchQuery]
  );

  const destinationCount = useMemo(
    () => new Set(boxes.map((b) => b.destinationRoom)).size,
    [boxes]
  );

  const openAddModal = () => {
    setEditingBox(null);
    setOriginRoom('Kitchen');
    setDestinationRoom('Kitchen');
    setContents('');
    setFragile(false);
    setPacked(false);
    setFormErrors({});
    setFormVisible(true);
  };

  const openEditModal = (box) => {
    setEditingBox(box);
    setOriginRoom(box.room);
    setDestinationRoom(box.destinationRoom);
    setContents(box.contents);
    setFragile(box.fragile);
    setPacked(Boolean(box.packed));
    setFormErrors({});
    setFormVisible(true);
  };

  const handleSaveBox = () => {
    const nextErrors = {};
    const destErr = validateRequired(destinationRoom, 'Destination room');
    if (destErr) nextErrors.destinationRoom = destErr;
    const contentsErr = validateRequired(contents, 'Box contents');
    if (contentsErr) nextErrors.contents = contentsErr;

    setFormErrors(nextErrors);
    if (Object.keys(nextErrors).length > 0) return;

    const payload = {
      room: originRoom,
      destinationRoom,
      contents,
      fragile,
      packed,
    };

    if (editingBox) {
      updateBox(editingBox.id, payload);
    } else {
      addBox(payload);
    }

    setFormVisible(false);
    setEditingBox(null);
  };

  const handleDeleteBox = (targetBox) => {
    Alert.alert(
      `Delete ${targetBox.id}?`,
      `Remove the box label for "${targetBox.destinationRoom}"?`,
      [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => deleteBox(targetBox.id),
        },
      ]
    );
  };

  const handlePrintOrShare = async (box) => {
    setIsPrinting(true);
    try {
      await Share.share({
        title: `MovingMate Label ${box.id}`,
        message: buildPrintableLabelText(box),
      });
    } catch {
      Alert.alert(
        'Print unavailable',
        'Could not open the print or share sheet on this device.'
      );
    } finally {
      setIsPrinting(false);
    }
  };

  const nextBoxId = editingBox ? editingBox.id : generateBoxId(boxes);

  const renderHeader = () => (
    <View style={styles.headerContainer}>
      {storageError ? (
        <View style={styles.warningBanner}>
          <Text style={styles.warningText}>{storageError}</Text>
          <View style={styles.warningActions}>
            <TouchableOpacity onPress={reloadPacking}>
              <Text style={styles.retryText}>Retry</Text>
            </TouchableOpacity>
            <TouchableOpacity onPress={clearStorageError}>
              <Text style={styles.dismissText}>Dismiss</Text>
            </TouchableOpacity>
          </View>
        </View>
      ) : null}

      {/* Box Completion Progress Card */}
      <DashboardCard
        variant="primaryTint"
        overline="BOX PACKING PROGRESS"
        title={`${boxStats.percent}% Boxes Packed`}
        subtitle={`${boxStats.packedBoxes} of ${boxStats.totalBoxes} packed · ${boxStats.fragileBoxes} fragile · ${destinationCount} rooms`}
        headerRight={
          <AppButton
            title="+ New Box"
            onPress={openAddModal}
            style={styles.newBoxBtn}
            textStyle={styles.newBoxBtnText}
          />
        }
        style={styles.summaryCard}
      >
        <ProgressBar
          progress={boxStats.progress}
          height={10}
          trackColor={colors.primaryMuted}
          style={styles.progressBar}
        />
      </DashboardCard>

      {/* Search Bar */}
      <AppInput
        value={searchQuery}
        onChangeText={setSearchQuery}
        placeholder="Search by box ID, room, destination, contents, or fragile..."
        rightLabel={searchQuery ? 'Clear' : undefined}
        onRightLabelPress={() => setSearchQuery('')}
        autoCapitalize="none"
        autoCorrect={false}
        containerStyle={styles.searchContainer}
        accessibilityLabel="Search boxes"
      />

      <Text style={styles.resultLabel}>
        {searchQuery.trim()
          ? `${filteredBoxes.length} matching ${
              filteredBoxes.length === 1 ? 'box' : 'boxes'
            }`
          : 'All Box Labels'}
      </Text>
    </View>
  );

  const renderBoxCard = ({ item }) => (
    <View style={[styles.boxCard, item.packed && styles.boxCardPacked]}>
      <View style={styles.boxTopRow}>
        <View style={styles.idRow}>
          <View style={styles.idBadge}>
            <Text style={styles.idText}>{item.id}</Text>
          </View>
          {item.fragile ? (
            <View style={styles.fragileBadge}>
              <Text style={styles.fragileBadgeText}>⚠ FRAGILE</Text>
            </View>
          ) : null}
        </View>

        <TouchableOpacity
          style={[
            styles.packedTogglePill,
            item.packed && styles.packedToggleActive,
          ]}
          onPress={() => toggleBoxPacked(item.id)}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: Boolean(item.packed) }}
          accessibilityLabel={`Mark ${item.id} as ${
            item.packed ? 'unpacked' : 'packed'
          }`}
        >
          <Text
            style={[
              styles.packedToggleText,
              item.packed && styles.packedToggleTextActive,
            ]}
          >
            {item.packed ? '✓ Packed' : 'Mark Packed'}
          </Text>
        </TouchableOpacity>
      </View>

      <View style={styles.routeBox}>
        <Text
          style={[styles.routeDest, item.packed && styles.routeDestPacked]}
        >
          To: {item.destinationRoom}
        </Text>
        <Text style={styles.routeOrigin}>From: {item.room}</Text>
      </View>

      <Text style={styles.contentsLabel}>CONTENTS</Text>
      <Text style={styles.contentsText} numberOfLines={3}>
        {item.contents}
      </Text>

      <View style={styles.cardActions}>
        <AppButton
          title="Print Label"
          variant="secondary"
          onPress={() => setPreviewBox(item)}
          style={styles.printBtn}
          textStyle={styles.printBtnText}
        />
        <TouchableOpacity
          style={styles.actionPill}
          onPress={() => openEditModal(item)}
          accessibilityRole="button"
        >
          <Text style={styles.editText}>Edit</Text>
        </TouchableOpacity>
        <TouchableOpacity
          style={[styles.actionPill, styles.deletePill]}
          onPress={() => handleDeleteBox(item)}
          accessibilityRole="button"
        >
          <Text style={styles.deleteText}>Delete</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  if (isLoading && boxes.length === 0) {
    return (
      <SafeAreaView style={styles.safeArea}>
        <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
        <View style={styles.loadingState}>
          <ActivityIndicator size="small" color={colors.primary} />
          <Text style={styles.loadingText}>Loading box labels...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
      <FlatList
        data={filteredBoxes}
        keyExtractor={(item) => item.id}
        renderItem={renderBoxCard}
        ListHeaderComponent={renderHeader}
        ListEmptyComponent={
          <View style={styles.emptyCard}>
            <Text style={styles.emptyTitle}>No boxes found</Text>
            <Text style={styles.emptySubtitle}>
              {searchQuery.trim()
                ? 'Try searching for a different box ID, room, or item.'
                : 'Tap + New Box to create your first printable moving label.'}
            </Text>
          </View>
        }
        ItemSeparatorComponent={() => <View style={styles.separator} />}
        contentContainerStyle={styles.listContent}
        keyboardShouldPersistTaps="handled"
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

      {/* Printable Box Label Preview Modal */}
      <Modal
        visible={Boolean(previewBox)}
        transparent
        animationType="fade"
        onRequestClose={() => setPreviewBox(null)}
      >
        <View style={styles.modalOverlay}>
          <TouchableOpacity
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={() => setPreviewBox(null)}
          />
          {previewBox ? (
            <View style={styles.previewSheet}>
              <Text style={styles.previewHeading}>Printable Label Preview</Text>

              <View style={styles.printableLabel}>
                <View style={styles.labelHeader}>
                  <Text style={styles.labelBrand}>MOVINGMATE</Text>
                  <Text style={styles.labelId}>{previewBox.id}</Text>
                </View>

                {previewBox.fragile ? (
                  <View style={styles.fragileStripe}>
                    <Text style={styles.fragileStripeText}>
                      ⚠ FRAGILE • HANDLE WITH CARE
                    </Text>
                  </View>
                ) : null}

                <View style={styles.labelRoute}>
                  <Text style={styles.labelSmallCap}>DELIVER TO</Text>
                  <Text style={styles.labelDest}>
                    {previewBox.destinationRoom}
                  </Text>
                  <Text style={styles.labelFrom}>
                    From: {previewBox.room}
                  </Text>
                </View>

                <View style={styles.labelContentsWrap}>
                  <Text style={styles.labelSmallCap}>CONTENTS</Text>
                  <Text style={styles.labelContents}>
                    {previewBox.contents}
                  </Text>
                </View>

                <View style={styles.labelFooter}>
                  <FakeBarcode />
                  <Text style={styles.cutHint}>
                    {previewBox.packed
                      ? 'Sealed & packed · Cut along dashed border'
                      : 'Cut along dashed border'}
                  </Text>
                </View>
              </View>

              <View style={styles.previewActions}>
                <AppButton
                  title="Close"
                  variant="outline"
                  onPress={() => setPreviewBox(null)}
                  style={styles.previewBtn}
                />
                <AppButton
                  title="Print / Share"
                  onPress={() => handlePrintOrShare(previewBox)}
                  loading={isPrinting}
                  style={styles.previewBtn}
                />
              </View>
            </View>
          ) : null}
        </View>
      </Modal>

      {/* Add / Edit Box Modal */}
      <Modal
        visible={formVisible}
        transparent
        animationType="slide"
        onRequestClose={() => setFormVisible(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalOverlay}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <TouchableOpacity
            style={styles.modalBackdrop}
            activeOpacity={1}
            onPress={() => setFormVisible(false)}
          />
          <View style={styles.formSheet}>
            <ScrollView
              showsVerticalScrollIndicator={false}
              keyboardShouldPersistTaps="handled"
            >
              <View style={styles.formHeaderRow}>
                <Text style={styles.modalTitle}>
                  {editingBox ? 'Edit Box Label' : 'New Box Label'}
                </Text>
                <View style={styles.idBadge}>
                  <Text style={styles.idText}>{nextBoxId}</Text>
                </View>
              </View>

              <Text style={styles.fieldLabel}>Origin Room</Text>
              <View style={styles.chipRow}>
                {BOX_ROOMS.map((roomOption) => {
                  const active = originRoom === roomOption;
                  return (
                    <TouchableOpacity
                      key={roomOption}
                      style={[styles.chip, active && styles.chipActive]}
                      onPress={() => setOriginRoom(roomOption)}
                    >
                      <Text
                        style={[
                          styles.chipText,
                          active && styles.chipTextActive,
                        ]}
                      >
                        {roomOption}
                      </Text>
                    </TouchableOpacity>
                  );
                })}
              </View>

              <AppInput
                label="Destination room *"
                value={destinationRoom}
                onChangeText={(text) => {
                  setDestinationRoom(text);
                  if (formErrors.destinationRoom) {
                    setFormErrors((prev) => ({
                      ...prev,
                      destinationRoom: undefined,
                    }));
                  }
                }}
                placeholder="e.g. Master Bedroom, Study, Kitchen"
                error={formErrors.destinationRoom}
              />

              <AppInput
                label="Contents *"
                value={contents}
                onChangeText={(text) => {
                  setContents(text);
                  if (formErrors.contents) {
                    setFormErrors((prev) => ({
                      ...prev,
                      contents: undefined,
                    }));
                  }
                }}
                placeholder="List items packed inside this box"
                multiline
                numberOfLines={3}
                inputStyle={styles.multilineInput}
                inputContainerStyle={styles.multilineContainer}
                error={formErrors.contents}
              />

              <View style={styles.toggleRow}>
                <TouchableOpacity
                  style={[
                    styles.togglePill,
                    fragile && styles.fragileToggleActive,
                  ]}
                  onPress={() => setFragile((prev) => !prev)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: fragile }}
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
                    packed && styles.packedFormToggleActive,
                  ]}
                  onPress={() => setPacked((prev) => !prev)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: packed }}
                >
                  <Text
                    style={[
                      styles.togglePillText,
                      packed && { color: colors.success },
                    ]}
                  >
                    {packed ? '✓ Packed' : 'Mark Packed'}
                  </Text>
                </TouchableOpacity>
              </View>

              <View style={styles.previewActions}>
                <AppButton
                  title="Cancel"
                  variant="outline"
                  onPress={() => setFormVisible(false)}
                  style={styles.previewBtn}
                />
                <AppButton
                  title={editingBox ? 'Save Changes' : 'Create Label'}
                  onPress={handleSaveBox}
                  style={styles.previewBtn}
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
  },
  warningText: {
    ...typography.caption,
    color: colors.warning,
    marginBottom: spacing.xs,
  },
  warningActions: {
    flexDirection: 'row',
    gap: spacing.base,
  },
  retryText: {
    ...typography.caption,
    color: colors.primaryDark,
    fontWeight: typography.fontWeight.bold,
  },
  dismissText: {
    ...typography.caption,
    color: colors.textMuted,
    fontWeight: typography.fontWeight.semibold,
  },
  summaryCard: {
    marginBottom: spacing.base,
  },
  progressBar: {
    marginTop: spacing.md,
  },
  newBoxBtn: {
    minHeight: 38,
    paddingVertical: spacing.xs + 2,
    paddingHorizontal: spacing.base,
    borderRadius: borderRadius.pill,
  },
  newBoxBtnText: {
    ...typography.caption,
    color: colors.textInverse,
    fontWeight: typography.fontWeight.bold,
  },
  searchContainer: {
    marginBottom: spacing.sm,
  },
  resultLabel: {
    ...typography.title,
    color: colors.textPrimary,
    marginBottom: spacing.xs,
  },

  // Box Card
  boxCard: {
    ...cardStyles.base,
    borderRadius: borderRadius.xl,
    padding: spacing.base,
  },
  boxCardPacked: {
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.divider,
  },
  boxTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.sm,
  },
  idRow: {
    flexDirection: 'row',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: spacing.xs + 2,
    flexShrink: 1,
  },
  idBadge: {
    ...badgeStyles.base,
    backgroundColor: colors.primaryDark,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
  },
  idText: {
    ...typography.caption,
    color: colors.textInverse,
    fontWeight: typography.fontWeight.bold,
    letterSpacing: 0.6,
  },
  fragileBadge: {
    ...badgeStyles.base,
    backgroundColor: colors.errorSoft,
    borderWidth: 1,
    borderColor: '#EBC2C2',
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs,
  },
  fragileBadgeText: {
    ...typography.caption,
    color: colors.error,
    fontWeight: typography.fontWeight.bold,
  },
  packedTogglePill: {
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs,
    borderRadius: borderRadius.pill,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
  },
  packedToggleActive: {
    backgroundColor: colors.successSoft,
    borderColor: colors.success,
  },
  packedToggleText: {
    ...typography.caption,
    color: colors.textSecondary,
    fontWeight: typography.fontWeight.semibold,
  },
  packedToggleTextActive: {
    color: colors.success,
    fontWeight: typography.fontWeight.bold,
  },
  routeBox: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: borderRadius.md,
    paddingVertical: spacing.sm,
    paddingHorizontal: spacing.md,
    marginBottom: spacing.sm,
  },
  routeDest: {
    ...typography.subtitle,
    color: colors.primaryDark,
    fontWeight: typography.fontWeight.bold,
  },
  routeDestPacked: {
    color: colors.textMuted,
  },
  routeOrigin: {
    ...typography.caption,
    color: colors.textSecondary,
    marginTop: 2,
  },
  contentsLabel: {
    ...typography.overline,
    color: colors.textMuted,
    marginBottom: 2,
  },
  contentsText: {
    ...typography.bodySmall,
    color: colors.textPrimary,
    lineHeight: 20,
    marginBottom: spacing.md,
  },
  cardActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  printBtn: {
    flex: 1,
    minHeight: 40,
    paddingVertical: spacing.xs + 2,
    borderRadius: borderRadius.md,
  },
  printBtnText: {
    ...typography.caption,
    color: colors.primaryDark,
    fontWeight: typography.fontWeight.bold,
  },
  actionPill: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.sm,
    borderRadius: borderRadius.md,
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
  previewSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: borderRadius.xxl,
    borderTopRightRadius: borderRadius.xxl,
    paddingHorizontal: layout.screenPadding,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
    ...shadows.lg,
  },
  previewHeading: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.base,
    textAlign: 'center',
  },
  printableLabel: {
    borderWidth: 2,
    borderStyle: 'dashed',
    borderColor: colors.textPrimary,
    borderRadius: borderRadius.lg,
    padding: spacing.base,
    backgroundColor: colors.white,
    marginBottom: spacing.lg,
  },
  labelHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    borderBottomWidth: 2,
    borderBottomColor: colors.primary,
    paddingBottom: spacing.sm,
  },
  labelBrand: {
    ...typography.overline,
    color: colors.primary,
    fontWeight: typography.fontWeight.bold,
  },
  labelId: {
    ...typography.h2,
    color: colors.textPrimary,
    letterSpacing: 1,
  },
  fragileStripe: {
    backgroundColor: colors.error,
    borderRadius: borderRadius.sm,
    paddingVertical: spacing.sm,
    marginTop: spacing.md,
    alignItems: 'center',
  },
  fragileStripeText: {
    ...typography.caption,
    color: colors.white,
    fontWeight: typography.fontWeight.bold,
    letterSpacing: 1.2,
  },
  labelRoute: {
    backgroundColor: colors.surfaceMuted,
    borderRadius: borderRadius.md,
    padding: spacing.md,
    marginTop: spacing.md,
  },
  labelSmallCap: {
    fontSize: 10,
    fontWeight: typography.fontWeight.bold,
    color: colors.textMuted,
    letterSpacing: 0.9,
    marginBottom: 2,
  },
  labelDest: {
    ...typography.h2,
    color: colors.primaryDark,
  },
  labelFrom: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    marginTop: 2,
  },
  labelContentsWrap: {
    marginTop: spacing.md,
  },
  labelContents: {
    ...typography.bodySmall,
    color: colors.textPrimary,
    borderWidth: 1,
    borderColor: colors.borderStrong,
    borderRadius: borderRadius.sm,
    padding: spacing.sm + 2,
    lineHeight: 20,
  },
  labelFooter: {
    marginTop: spacing.md,
    alignItems: 'center',
  },
  barcodeRow: {
    flexDirection: 'row',
    height: 28,
    alignItems: 'stretch',
    marginBottom: spacing.xs,
  },
  barcodeBar: {
    backgroundColor: colors.textPrimary,
    height: '100%',
  },
  cutHint: {
    ...typography.caption,
    color: colors.textMuted,
  },
  previewActions: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  previewBtn: {
    flex: 1,
    minHeight: 48,
  },

  // Form Sheet
  formSheet: {
    backgroundColor: colors.surface,
    borderTopLeftRadius: borderRadius.xxl,
    borderTopRightRadius: borderRadius.xxl,
    paddingHorizontal: layout.screenPadding,
    paddingTop: spacing.lg,
    paddingBottom: spacing.xl,
    maxHeight: '88%',
    ...shadows.lg,
  },
  formHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.base,
  },
  modalTitle: {
    ...typography.h3,
    color: colors.textPrimary,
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
  multilineContainer: {
    alignItems: 'flex-start',
    paddingVertical: spacing.xs,
  },
  multilineInput: {
    minHeight: 84,
    textAlignVertical: 'top',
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
  fragileToggleActive: {
    borderColor: colors.error,
    backgroundColor: colors.errorSoft,
  },
  packedFormToggleActive: {
    borderColor: colors.success,
    backgroundColor: colors.successSoft,
  },
  togglePillText: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    fontWeight: typography.fontWeight.semibold,
  },
});
