import React, { useRef, useState } from 'react';
import {
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import AppButton from '../components/AppButton';
import AppInput from '../components/AppInput';
import { useAuth } from '../context/AuthContext';
import {
  validateEmail,
  validateLoginForm,
  validatePassword,
} from '../utils/validation';
import theme from '../theme/theme';

const {
  colors,
  spacing,
  borderRadius,
  typography,
  shadows,
  cardStyles,
  layout,
} = theme;

export default function LoginScreen({
  navigation,
  onLoginSuccess,
  onRegisterPress,
  onBackPress,
  onForgotPasswordPress,
}) {
  const { login } = useAuth();
  const passwordInputRef = useRef(null);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [formMessage, setFormMessage] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validateField = (field, value) => {
    const message =
      field === 'email' ? validateEmail(value) : validatePassword(value);
    setErrors((prev) => ({
      ...prev,
      [field]: message || undefined,
    }));
  };

  const handleEmailChange = (value) => {
    setEmail(value);
    if (errors.email) {
      setErrors((prev) => ({ ...prev, email: undefined }));
    }
    if (formMessage) setFormMessage(null);
  };

  const handlePasswordChange = (value) => {
    setPassword(value);
    if (errors.password) {
      setErrors((prev) => ({ ...prev, password: undefined }));
    }
    if (formMessage) setFormMessage(null);
  };

  const handleLogin = async () => {
    Keyboard.dismiss();
    setFormMessage(null);

    const { errors: nextErrors, isValid } = validateLoginForm({
      email,
      password,
    });
    setErrors(nextErrors);

    if (!isValid) {
      setFormMessage({
        type: 'error',
        text: 'Please fix the highlighted fields before logging in.',
      });
      return;
    }

    setIsSubmitting(true);
    const credentials = { email: email.trim().toLowerCase(), password };

    try {
      const result = await login(credentials);
      if (!result?.success) {
        if (result?.field) {
          setErrors((prev) => ({ ...prev, [result.field]: result.error }));
        }
        setFormMessage({
          type: 'error',
          text: result?.error || 'Unable to log in. Please try again.',
        });
        return;
      }

      if (onLoginSuccess) {
        onLoginSuccess(result.user);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRegisterNavigate = () => {
    Keyboard.dismiss();
    if (onRegisterPress) {
      onRegisterPress();
    } else if (navigation?.navigate) {
      navigation.navigate('Register');
    }
  };

  const handleBack = () => {
    Keyboard.dismiss();
    if (onBackPress) {
      onBackPress();
    } else if (navigation?.canGoBack?.()) {
      navigation.goBack();
    } else if (navigation?.navigate) {
      navigation.navigate('Welcome');
    }
  };

  const handleForgotPassword = () => {
    Keyboard.dismiss();
    if (onForgotPasswordPress) {
      onForgotPasswordPress();
    } else {
      setFormMessage({
        type: 'info',
        text: 'Password reset link support will be connected soon.',
      });
    }
  };

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar barStyle="dark-content" backgroundColor={colors.background} />
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        keyboardVerticalOffset={Platform.OS === 'ios' ? 0 : 20}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Top Bar */}
          <View style={styles.topBar}>
            <TouchableOpacity
              style={styles.backButton}
              onPress={handleBack}
              hitSlop={layout.hitSlop}
              accessibilityRole="button"
              accessibilityLabel="Go back"
            >
              <Text style={styles.backArrow}>{'<'}</Text>
              <Text style={styles.backText}>Back</Text>
            </TouchableOpacity>
            <View style={styles.brandChip}>
              <View style={styles.brandDot} />
              <Text style={styles.brandChipText}>MovingMate</Text>
            </View>
          </View>

          {/* Header */}
          <View style={styles.headerSection}>
            <Text style={styles.overline}>WELCOME BACK</Text>
            <Text style={styles.title}>Log in to your move</Text>
            <Text style={styles.subtitle}>
              Pick up right where you left off with your checklists, boxes, and
              relocation timeline.
            </Text>
          </View>

          {/* Form Card */}
          <View style={styles.formCard}>
            {formMessage && (
              <View
                style={[
                  styles.banner,
                  formMessage.type === 'success'
                    ? styles.bannerSuccess
                    : formMessage.type === 'error'
                      ? styles.bannerError
                      : styles.bannerInfo,
                ]}
                accessibilityLiveRegion="polite"
              >
                <Text
                  style={[
                    styles.bannerText,
                    formMessage.type === 'success'
                      ? styles.bannerTextSuccess
                      : formMessage.type === 'error'
                        ? styles.bannerTextError
                        : styles.bannerTextInfo,
                  ]}
                >
                  {formMessage.text}
                </Text>
              </View>
            )}

            <AppInput
              label="Email address"
              value={email}
              onChangeText={handleEmailChange}
              onBlur={() => validateField('email', email)}
              placeholder="you@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType="emailAddress"
              returnKeyType="next"
              onSubmitEditing={() => passwordInputRef.current?.focus()}
              error={errors.email}
            />

            <AppInput
              ref={passwordInputRef}
              label="Password"
              rightLabel="Forgot password?"
              onRightLabelPress={handleForgotPassword}
              value={password}
              onChangeText={handlePasswordChange}
              onBlur={() => validateField('password', password)}
              placeholder="Enter your password"
              secureTextEntry
              showPasswordToggle
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="password"
              textContentType="password"
              returnKeyType="done"
              onSubmitEditing={handleLogin}
              error={errors.password}
            />

            <AppButton
              title="Login"
              onPress={handleLogin}
              loading={isSubmitting}
              style={styles.loginButton}
              accessibilityLabel="Login"
            />
          </View>

          {/* Register Navigation Link */}
          <View style={styles.footerSection}>
            <Text style={styles.footerText}>New to MovingMate? </Text>
            <TouchableOpacity
              onPress={handleRegisterNavigate}
              hitSlop={layout.hitSlop}
              accessibilityRole="link"
              accessibilityLabel="Go to Register screen"
            >
              <Text style={styles.registerLink}>Create an account</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.background,
  },
  flex: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
    paddingHorizontal: layout.screenPadding,
    paddingTop: spacing.base,
    paddingBottom: spacing.xxl,
    maxWidth: layout.maxContentWidth,
    width: '100%',
    alignSelf: 'center',
  },

  // Top Bar
  topBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xl,
  },
  backButton: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingVertical: spacing.xs,
    paddingRight: spacing.sm,
  },
  backArrow: {
    ...typography.title,
    color: colors.primaryDark,
    marginRight: spacing.xs,
    lineHeight: 22,
  },
  backText: {
    ...typography.bodyMedium,
    color: colors.primaryDark,
  },
  brandChip: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.primarySoft,
    borderRadius: borderRadius.pill,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 1,
    borderWidth: 1,
    borderColor: colors.primaryMuted,
  },
  brandDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.primary,
    marginRight: spacing.sm - 2,
  },
  brandChipText: {
    ...typography.caption,
    color: colors.primaryDark,
    fontWeight: typography.fontWeight.semibold,
  },

  // Header
  headerSection: {
    marginBottom: spacing.xl,
  },
  overline: {
    ...typography.overline,
    color: colors.secondaryDark,
    marginBottom: spacing.xs + 2,
  },
  title: {
    ...typography.h1,
    fontSize: 28,
    lineHeight: 35,
    color: colors.textPrimary,
    marginBottom: spacing.sm,
  },
  subtitle: {
    ...typography.body,
    color: colors.textSecondary,
    lineHeight: 22,
  },

  // Form Card
  formCard: {
    ...cardStyles.base,
    borderRadius: borderRadius.xl,
    padding: spacing.lg,
    marginBottom: spacing.xl,
    ...shadows.sm,
  },
  banner: {
    borderRadius: borderRadius.md,
    paddingVertical: spacing.md,
    paddingHorizontal: spacing.base,
    marginBottom: spacing.base,
    borderWidth: 1,
  },
  bannerSuccess: {
    backgroundColor: colors.successSoft,
    borderColor: '#BFE3CD',
  },
  bannerInfo: {
    backgroundColor: colors.infoSoft,
    borderColor: '#C6DAEC',
  },
  bannerError: {
    backgroundColor: colors.errorSoft,
    borderColor: '#EBC2C2',
  },
  bannerText: {
    ...typography.bodySmall,
    fontWeight: typography.fontWeight.medium,
  },
  bannerTextSuccess: {
    color: colors.success,
  },
  bannerTextInfo: {
    color: colors.info,
  },
  bannerTextError: {
    color: colors.error,
  },
  loginButton: {
    marginTop: spacing.sm,
  },

  // Footer
  footerSection: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    marginTop: 'auto',
    paddingTop: spacing.sm,
  },
  footerText: {
    ...typography.bodySmall,
    color: colors.textSecondary,
  },
  registerLink: {
    ...typography.bodySmall,
    color: colors.primary,
    fontWeight: typography.fontWeight.semibold,
  },
});
