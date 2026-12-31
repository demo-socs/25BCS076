import React from 'react';
import {
  Alert,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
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
  layout,
} = theme;

export default function ProfileScreen({ navigation }) {
  const { user, logout } = useAuth();

  const rows = [
    { label: 'Full name', value: user?.name || '—' },
    { label: 'Email address', value: user?.email || '—' },
    { label: 'Phone number', value: user?.phone || 'Not provided' },
  ];

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.avatarCard}>
          <View style={styles.avatarCircle}>
            <Text style={styles.avatarInitial}>
              {(user?.name || 'M').charAt(0).toUpperCase()}
            </Text>
          </View>
          <Text style={styles.name}>{user?.name || 'Mover'}</Text>
          <Text style={styles.email}>{user?.email || 'Signed in'}</Text>
        </View>

        <View style={styles.detailsCard}>
          <Text style={styles.sectionLabel}>ACCOUNT DETAILS</Text>
          {rows.map((row, index) => (
            <View
              key={row.label}
              style={[
                styles.row,
                index < rows.length - 1 && styles.rowDivider,
              ]}
            >
              <Text style={styles.rowLabel}>{row.label}</Text>
              <Text style={styles.rowValue}>{row.value}</Text>
            </View>
          ))}
        </View>

        <View style={styles.actions}>
          <AppButton
            title="Back to Dashboard"
            variant="secondary"
            onPress={() => {
              if (navigation?.canGoBack?.()) {
                navigation.goBack();
              } else {
                navigation?.navigate('Dashboard');
              }
            }}
          />
          <AppButton
            title="Log out"
            variant="danger"
            onPress={() =>
              Alert.alert(
                'Log out of MovingMate?',
                'Your moving date and checklist progress will stay saved on this device.',
                [
                  { text: 'Cancel', style: 'cancel' },
                  { text: 'Log out', style: 'destructive', onPress: logout },
                ]
              )
            }
          />
        </View>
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
    paddingTop: spacing.lg,
    paddingBottom: spacing.xxl,
    maxWidth: layout.maxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },
  avatarCard: {
    ...cardStyles.primaryTint,
    alignItems: 'center',
    paddingVertical: spacing.xl,
    borderRadius: borderRadius.xl,
    marginBottom: spacing.lg,
  },
  avatarCircle: {
    width: 72,
    height: 72,
    borderRadius: borderRadius.round,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  avatarInitial: {
    ...typography.h1,
    color: colors.textInverse,
  },
  name: {
    ...typography.h3,
    color: colors.textPrimary,
    marginBottom: spacing.xxs,
  },
  email: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  detailsCard: {
    ...cardStyles.base,
    borderRadius: borderRadius.xl,
    marginBottom: spacing.xl,
  },
  sectionLabel: {
    ...typography.overline,
    color: colors.secondaryDark,
    marginBottom: spacing.md,
  },
  row: {
    paddingVertical: spacing.md,
  },
  rowDivider: {
    borderBottomWidth: 1,
    borderBottomColor: colors.divider,
  },
  rowLabel: {
    ...typography.caption,
    color: colors.textMuted,
    marginBottom: spacing.xxs,
  },
  rowValue: {
    ...typography.bodyMedium,
    color: colors.textPrimary,
  },
  actions: {
    gap: spacing.md,
  },
});
