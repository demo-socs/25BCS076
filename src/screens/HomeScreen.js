import React from 'react';
import {
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import AppButton from '../components/AppButton';
import { useAuth } from '../context/AuthContext';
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

const QUICK_MODULES = [
  {
    key: 'checklists',
    title: 'Moving Checklists',
    subtitle: 'Track packing & utility tasks week by week.',
    tag: 'Packing',
    accent: colors.categories.packing,
    bg: colors.categories.packingSoft,
  },
  {
    key: 'boxes',
    title: 'Box Inventory',
    subtitle: 'Label rooms and mark fragile essentials.',
    tag: 'Essentials',
    accent: colors.categories.essentials,
    bg: colors.categories.essentialsSoft,
  },
  {
    key: 'utilities',
    title: 'Utilities & Address',
    subtitle: 'Switch internet, power, and mail smoothly.',
    tag: 'Utilities',
    accent: colors.categories.utilities,
    bg: colors.categories.utilitiesSoft,
  },
  {
    key: 'documents',
    title: 'Lease & Documents',
    subtitle: 'Keep contracts and receipts together.',
    tag: 'Documents',
    accent: colors.categories.documents,
    bg: colors.categories.documentsSoft,
  },
];

export default function HomeScreen({ navigation }) {
  const { user, logout } = useAuth();
  const displayName = user?.name || 'Mover';

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        {/* Greeting Header */}
        <View style={styles.header}>
          <View style={styles.headerText}>
            <Text style={styles.overline}>MOVINGMATE DASHBOARD</Text>
            <Text style={styles.title}>Hello, {displayName}</Text>
          </View>
          <TouchableOpacity
            style={styles.avatarButton}
            onPress={() => navigation?.navigate('Profile')}
            activeOpacity={opacity.pressed}
            accessibilityRole="button"
            accessibilityLabel="Open profile"
          >
            <Text style={styles.avatarText}>
              {displayName.charAt(0).toUpperCase()}
            </Text>
          </TouchableOpacity>
        </View>

        {/* Hero Summary Card */}
        <View style={styles.heroCard}>
          <View style={styles.heroBadge}>
            <Text style={styles.heroBadgeText}>Move Ready</Text>
          </View>
          <Text style={styles.heroTitle}>Your calm relocation hub</Text>
          <Text style={styles.heroSubtitle}>
            Everything is organized in one place. Review your next tasks or
            update your account details anytime.
          </Text>
          <AppButton
            title="View Profile"
            variant="secondary"
            onPress={() => navigation?.navigate('Profile')}
            style={styles.heroButton}
          />
        </View>

        {/* Quick Modules Grid */}
        <Text style={styles.sectionTitle}>Relocation Workspace</Text>
        <View style={styles.moduleList}>
          {QUICK_MODULES.map((item) => (
            <View key={item.key} style={styles.moduleCard}>
              <View style={[styles.moduleTag, { backgroundColor: item.bg }]}>
                <Text style={[styles.moduleTagText, { color: item.accent }]}>
                  {item.tag}
                </Text>
              </View>
              <Text style={styles.moduleTitle}>{item.title}</Text>
              <Text style={styles.moduleSubtitle}>{item.subtitle}</Text>
            </View>
          ))}
        </View>

        {/* Sign Out */}
        <AppButton
          title="Log out"
          variant="outline"
          onPress={logout}
          style={styles.logoutButton}
        />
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
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.lg,
  },
  headerText: {
    flex: 1,
    paddingRight: spacing.md,
  },
  overline: {
    ...typography.overline,
    color: colors.secondaryDark,
    marginBottom: spacing.xxs,
  },
  title: {
    ...typography.h2,
    color: colors.textPrimary,
  },
  avatarButton: {
    width: 44,
    height: 44,
    borderRadius: borderRadius.round,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    ...typography.title,
    color: colors.textInverse,
  },
  heroCard: {
    ...cardStyles.hero,
    marginBottom: spacing.xl,
  },
  heroBadge: {
    ...badgeStyles.base,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    marginBottom: spacing.md,
  },
  heroBadgeText: {
    ...typography.caption,
    color: colors.textInverse,
    fontWeight: typography.fontWeight.semibold,
  },
  heroTitle: {
    ...typography.h2,
    color: colors.textInverse,
    marginBottom: spacing.sm,
  },
  heroSubtitle: {
    ...typography.bodySmall,
    color: 'rgba(255, 255, 255, 0.88)',
    lineHeight: 20,
    marginBottom: spacing.lg,
  },
  heroButton: {
    backgroundColor: colors.surface,
    minHeight: 46,
  },
  sectionTitle: {
    ...typography.title,
    color: colors.textPrimary,
    marginBottom: spacing.md,
  },
  moduleList: {
    gap: spacing.md,
    marginBottom: spacing.xl,
  },
  moduleCard: {
    ...cardStyles.base,
  },
  moduleTag: {
    ...badgeStyles.base,
    marginBottom: spacing.sm,
  },
  moduleTagText: {
    ...typography.caption,
    fontWeight: typography.fontWeight.semibold,
  },
  moduleTitle: {
    ...typography.subtitle,
    color: colors.textPrimary,
    fontWeight: typography.fontWeight.semibold,
    marginBottom: spacing.xs,
  },
  moduleSubtitle: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  logoutButton: {
    marginTop: spacing.xs,
  },
});
