import React, { useState } from 'react';
import {
  SafeAreaView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import WelcomeScreen from './src/screens/WelcomeScreen';
import LoginScreen from './src/screens/LoginScreen';
import theme from './src/theme/theme';

const { colors, spacing, borderRadius, typography, buttonStyles, cardStyles } = theme;

export default function App() {
  const [currentScreen, setCurrentScreen] = useState('Welcome');

  if (currentScreen === 'Welcome') {
    return (
      <WelcomeScreen
        onLoginPress={() => setCurrentScreen('Login')}
        onRegisterPress={() => setCurrentScreen('Register')}
      />
    );
  }

  if (currentScreen === 'Login') {
    return (
      <LoginScreen
        onBackPress={() => setCurrentScreen('Welcome')}
        onRegisterPress={() => setCurrentScreen('Register')}
      />
    );
  }

  // Temporary destination view until Register screen is added
  return (
    <SafeAreaView style={styles.placeholderScreen}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
      <View style={styles.placeholderCard}>
        <Text style={styles.placeholderOverline}>MOVINGMATE</Text>
        <Text style={styles.placeholderTitle}>Register Screen</Text>
        <Text style={styles.placeholderText}>
          Ready to connect your register form here.
        </Text>
        <TouchableOpacity
          style={styles.backButton}
          onPress={() => setCurrentScreen('Welcome')}
          accessibilityRole="button"
          accessibilityLabel="Back to Welcome"
        >
          <Text style={styles.backButtonText}>Back to Welcome</Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  placeholderScreen: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: 'center',
    padding: spacing.base,
  },
  placeholderCard: {
    ...cardStyles.elevated,
    alignItems: 'center',
    padding: spacing.xl,
    borderRadius: borderRadius.xl,
  },
  placeholderOverline: {
    ...typography.overline,
    color: colors.secondaryDark,
    marginBottom: spacing.xs,
  },
  placeholderTitle: {
    ...typography.h2,
    marginBottom: spacing.sm,
  },
  placeholderText: {
    ...typography.bodySmall,
    textAlign: 'center',
    marginBottom: spacing.lg,
  },
  backButton: {
    ...buttonStyles.primary,
    width: '100%',
    borderRadius: borderRadius.lg,
  },
  backButtonText: {
    ...typography.button,
    color: colors.textInverse,
  },
});
