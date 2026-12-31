import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import AppButton from './AppButton';
import theme from '../theme/theme';

const { colors, spacing, borderRadius, typography, shadows } = theme;

export default function EmptyState({
  title = 'Nothing here yet',
  message = 'Try adjusting your search or filters, or add a new item to get started.',
  actionTitle,
  onActionPress,
  badgeText,
  style,
}) {
  return (
    <View style={[styles.container, style]}>
      {badgeText ? (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>{badgeText}</Text>
        </View>
      ) : null}
      <Text style={styles.title}>{title}</Text>
      <Text style={styles.message}>{message}</Text>
      {actionTitle && onActionPress ? (
        <AppButton
          title={actionTitle}
          variant="secondary"
          onPress={onActionPress}
          style={styles.button}
        />
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.xl,
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    marginTop: spacing.md,
    ...shadows.xs,
  },
  badge: {
    backgroundColor: colors.primarySoft,
    borderRadius: borderRadius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs,
    marginBottom: spacing.sm,
  },
  badgeText: {
    ...typography.caption,
    color: colors.primaryDark,
    fontWeight: typography.fontWeight.semibold,
  },
  title: {
    ...typography.subtitle,
    color: colors.textPrimary,
    fontWeight: typography.fontWeight.semibold,
    textAlign: 'center',
    marginBottom: spacing.xs,
  },
  message: {
    ...typography.bodySmall,
    color: colors.textSecondary,
    textAlign: 'center',
    lineHeight: 20,
    maxWidth: 320,
  },
  button: {
    marginTop: spacing.base,
    minHeight: 42,
    paddingHorizontal: spacing.lg,
  },
});
