import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { getRoomMeta } from '../models/packingItem';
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

export default function PackingItemCard({
  item,
  onTogglePacked,
  onToggleFragile,
  onEdit,
  onDelete,
}) {
  const roomMeta = getRoomMeta(item.room);
  const boxLabel = item.boxNumber ? `Box #${item.boxNumber}` : 'No box';

  return (
    <TouchableOpacity
      style={[styles.card, item.packed && styles.cardPacked]}
      onPress={() => onTogglePacked?.(item.id)}
      activeOpacity={opacity.pressed}
      accessibilityRole="checkbox"
      accessibilityState={{ checked: item.packed }}
      accessibilityLabel={`${item.name}, quantity ${item.quantity}, ${item.room}, ${boxLabel}`}
    >
      {/* Packed Status Checkbox */}
      <TouchableOpacity
        style={[styles.checkbox, item.packed && styles.checkboxPacked]}
        onPress={() => onTogglePacked?.(item.id)}
        hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        accessibilityRole="button"
        accessibilityLabel={item.packed ? 'Mark unpacked' : 'Mark packed'}
      >
        {item.packed ? <Text style={styles.checkmark}>✓</Text> : null}
      </TouchableOpacity>

      {/* Details */}
      <View style={styles.content}>
        <View style={styles.topRow}>
          <Text
            style={[styles.name, item.packed && styles.namePacked]}
            numberOfLines={2}
          >
            {item.name}
          </Text>
          <View style={styles.qtyBadge}>
            <Text style={styles.qtyText}>×{item.quantity}</Text>
          </View>
        </View>

        {/* Badges: Room, Box Number, Fragile */}
        <View style={styles.badgesRow}>
          <View style={[styles.badge, { backgroundColor: roomMeta.bg }]}>
            <Text style={[styles.badgeText, { color: roomMeta.color }]}>
              {item.room}
            </Text>
          </View>

          <View style={[styles.badge, styles.boxBadge]}>
            <Text style={styles.boxText}>{boxLabel}</Text>
          </View>

          <TouchableOpacity
            style={[
              styles.badge,
              item.fragile ? styles.fragileActive : styles.fragileInactive,
            ]}
            onPress={() => onToggleFragile?.(item.id)}
            hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
            accessibilityRole="button"
            accessibilityLabel={
              item.fragile ? 'Remove fragile mark' : 'Mark as fragile'
            }
          >
            <Text
              style={[
                styles.badgeText,
                item.fragile ? styles.fragileTextActive : styles.fragileTextMuted,
              ]}
            >
              {item.fragile ? '⚠ Fragile' : 'Sturdy'}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Footer: Packed Status + Delete */}
        <View style={styles.footerRow}>
          <View style={styles.statusRow}>
            <View
              style={[
                styles.statusDot,
                item.packed ? styles.dotPacked : styles.dotUnpacked,
              ]}
            />
            <Text
              style={[
                styles.statusText,
                item.packed && styles.statusTextPacked,
              ]}
            >
              {item.packed ? 'Packed' : 'To Pack'}
            </Text>
          </View>

          {(onEdit || onDelete) ? (
            <View style={styles.actionsRow}>
              {onEdit ? (
                <TouchableOpacity
                  style={styles.editPill}
                  onPress={() => onEdit(item)}
                  hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                  accessibilityRole="button"
                  accessibilityLabel={`Edit ${item.name}`}
                >
                  <Text style={styles.editText}>Edit</Text>
                </TouchableOpacity>
              ) : null}
              {onDelete ? (
                <TouchableOpacity
                  style={styles.deletePill}
                  onPress={() => onDelete(item)}
                  hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
                  accessibilityRole="button"
                  accessibilityLabel={`Delete ${item.name}`}
                >
                  <Text style={styles.deleteText}>Delete</Text>
                </TouchableOpacity>
              ) : null}
            </View>
          ) : null}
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
  cardPacked: {
    backgroundColor: colors.surfaceMuted,
    borderColor: colors.divider,
  },
  checkbox: {
    width: 24,
    height: 24,
    borderRadius: borderRadius.xs + 2,
    borderWidth: 2,
    borderColor: colors.borderStrong,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
    marginRight: spacing.md,
    marginTop: 2,
  },
  checkboxPacked: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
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
  topRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    justifyContent: 'space-between',
    gap: spacing.sm,
    marginBottom: spacing.xs + 2,
  },
  name: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
    fontWeight: typography.fontWeight.semibold,
    flex: 1,
  },
  namePacked: {
    color: colors.textMuted,
    textDecorationLine: 'line-through',
  },
  qtyBadge: {
    backgroundColor: colors.surfaceMuted,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.sm,
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
  },
  qtyText: {
    ...typography.caption,
    color: colors.textPrimary,
    fontWeight: typography.fontWeight.bold,
  },
  badgesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: spacing.xs + 2,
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
  boxBadge: {
    backgroundColor: colors.primarySoft,
  },
  boxText: {
    ...typography.caption,
    color: colors.primaryDark,
    fontWeight: typography.fontWeight.semibold,
  },
  fragileActive: {
    backgroundColor: colors.errorSoft,
    borderWidth: 1,
    borderColor: '#EBC2C2',
  },
  fragileInactive: {
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
  },
  fragileTextActive: {
    color: colors.error,
  },
  fragileTextMuted: {
    color: colors.textMuted,
  },
  footerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  statusRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  statusDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    marginRight: spacing.xs + 2,
  },
  dotPacked: {
    backgroundColor: colors.success,
  },
  dotUnpacked: {
    backgroundColor: colors.secondary,
  },
  statusText: {
    ...typography.caption,
    color: colors.secondaryDark,
    fontWeight: typography.fontWeight.medium,
  },
  statusTextPacked: {
    color: colors.success,
    fontWeight: typography.fontWeight.semibold,
  },
  actionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs + 2,
  },
  editPill: {
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3,
    borderRadius: borderRadius.pill,
    backgroundColor: colors.primarySoft,
  },
  editText: {
    ...typography.caption,
    color: colors.primaryDark,
    fontWeight: typography.fontWeight.semibold,
  },
  deletePill: {
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: 3,
    borderRadius: borderRadius.pill,
    backgroundColor: colors.errorSoft,
  },
  deleteText: {
    ...typography.caption,
    color: colors.error,
    fontWeight: typography.fontWeight.semibold,
  },
});
