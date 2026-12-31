import React, { useRef, useState } from 'react';
import {
  ActivityIndicator,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  SafeAreaView,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import theme from '../theme/theme';

const {
  colors,
  spacing,
  borderRadius,
  typography,
  shadows,
  cardStyles,
  buttonStyles,
  inputStyles,
  layout,
  opacity,
} = theme;

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export default function LoginScreen({
  navigation,
  onLoginSuccess,
  onRegisterPress,
  onBackPress,
  onForgotPasswordPress,
}) {
  const passwordInputRef = useRef(null);

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [focusedField, setFocusedField] = useState(null);
  const [errors, setErrors] = useState({});
  const [formMessage, setFormMessage] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const validateForm = () => {
    const nextErrors = {};
    const trimmedEmail = email.trim();

    if (!trimmedEmail) {
      nextErrors.email = 'Please enter your email address.';
    } else if (!EMAIL_REGEX.test(trimmedEmail)) {
      nextErrors.email = 'Please enter a valid email address.';
    }

    if (!password) {
      nextErrors.password = 'Please enter your password.';
    } else if (password.length < 6) {
      nextErrors.password = 'Password must be at least 6 characters.';
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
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

  const handleLogin = () => {
    Keyboard.dismiss();
    setFormMessage(null);

    if (!validateForm()) {
      return;
    }

    setIsSubmitting(true);
    const credentials = { email: email.trim().toLowerCase(), password };

    // Simulate a brief authentication check until backend auth is wired up
    setTimeout(() => {
      setIsSubmitting(false);
      if (onLoginSuccess) {
        onLoginSuccess(credentials);
      } else {
        setFormMessage({
          type: 'success',
          text: `Welcome back! Signed in as ${credentials.email}.`,
        });
      }
    }, 350);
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
    } else if (navigation?.goBack) {
      navigation.goBack();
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
                    : styles.bannerInfo,
                ]}
              >
                <Text
                  style={[
                    styles.bannerText,
                    formMessage.type === 'success'
                      ? styles.bannerTextSuccess
                      : styles.bannerTextInfo,
                  ]}
                >
                  {formMessage.text}
                </Text>
              </View>
            )}

            {/* Email Input */}
            <View style={styles.fieldGroup}>
              <Text style={styles.label}>Email address</Text>
              <TextInput
                style={[
                  styles.input,
                  focusedField === 'email' && styles.inputFocused,
                  errors.email && styles.inputError,
                ]}
                value={email}
                onChangeText={handleEmailChange}
                onFocus={() => setFocusedField('email')}
                onBlur={() => setFocusedField(null)}
                placeholder="you@example.com"
                placeholderTextColor={colors.textDisabled}
                keyboardType="email-address"
                autoCapitalize="none"
                autoCorrect={false}
                autoComplete="email"
                textContentType="emailAddress"
                returnKeyType="next"
                onSubmitEditing={() => passwordInputRef.current?.focus()}
                accessibilityLabel="Email address"
              />
              {errors.email ? (
                <Text style={styles.errorText}>{errors.email}</Text>
              ) : null}
            </View>

            {/* Password Input */}
            <View style={styles.fieldGroup}>
              <View style={styles.labelRow}>
                <Text style={[styles.label, styles.labelInline]}>Password</Text>
                <TouchableOpacity
                  onPress={handleForgotPassword}
                  hitSlop={layout.hitSlop}
                  accessibilityRole="button"
                  accessibilityLabel="Forgot password"
                >
                  <Text style={styles.forgotLink}>Forgot password?</Text>
                </TouchableOpacity>
              </View>

              <View
                style={[
                  styles.passwordContainer,
                  focusedField === 'password' && styles.inputFocused,
                  errors.password && styles.inputError,
                ]}
              >
                <TextInput
                  ref={passwordInputRef}
                  style={styles.passwordInput}
                  value={password}
                  onChangeText={handlePasswordChange}
                  onFocus={() => setFocusedField('password')}
                  onBlur={() => setFocusedField(null)}
                  placeholder="Enter your password"
                  placeholderTextColor={colors.textDisabled}
                  secureTextEntry={!showPassword}
                  autoCapitalize="none"
                  autoCorrect={false}
                  autoComplete="password"
                  textContentType="password"
                  returnKeyType="done"
                  onSubmitEditing={handleLogin}
                  accessibilityLabel="Password"
                />
                <TouchableOpacity
                  style={styles.toggleButton}
                  onPress={() => setShowPassword((prev) => !prev)}
                  hitSlop={layout.hitSlop}
                  accessibilityRole="button"
                  accessibilityLabel={
                    showPassword ? 'Hide password' : 'Show password'
                  }
                >
                  <Text style={styles.toggleText}>
                    {showPassword ? 'Hide' : 'Show'}
                  </Text>
                </TouchableOpacity>
              </View>
              {errors.password ? (
                <Text style={styles.errorText}>{errors.password}</Text>
              ) : null}
            </View>

            {/* Login Button */}
            <TouchableOpacity
              style={[
                styles.loginButton,
                isSubmitting && styles.loginButtonDisabled,
              ]}
              onPress={handleLogin}
              disabled={isSubmitting}
              activeOpacity={opacity.pressed}
              accessibilityRole="button"
              accessibilityLabel="Login"
            >
              {isSubmitting ? (
                <ActivityIndicator color={colors.textInverse} size="small" />
              ) : (
                <Text style={styles.loginButtonText}>Login</Text>
              )}
            </TouchableOpacity>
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

  fieldGroup: {
    marginBottom: spacing.base,
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs + 2,
  },
  label: {
    ...typography.label,
    color: colors.textPrimary,
    marginBottom: spacing.xs + 2,
  },
  labelInline: {
    marginBottom: 0,
  },
  forgotLink: {
    ...typography.caption,
    color: colors.primary,
    fontWeight: typography.fontWeight.semibold,
  },
  input: {
    ...inputStyles.base,
    backgroundColor: colors.background,
  },
  passwordContainer: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.background,
    borderWidth: 1,
    borderColor: colors.border,
    borderRadius: borderRadius.md,
    minHeight: 48,
    paddingLeft: spacing.base,
    paddingRight: spacing.sm,
  },
  passwordInput: {
    flex: 1,
    fontSize: typography.fontSize.base,
    color: colors.textPrimary,
    paddingVertical: spacing.md,
  },
  toggleButton: {
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs + 2,
    borderRadius: borderRadius.sm,
    backgroundColor: colors.primarySoft,
    marginLeft: spacing.sm,
  },
  toggleText: {
    ...typography.caption,
    color: colors.primaryDark,
    fontWeight: typography.fontWeight.semibold,
  },
  inputFocused: {
    ...inputStyles.focused,
    backgroundColor: colors.surface,
  },
  inputError: {
    ...inputStyles.error,
  },
  errorText: {
    ...typography.caption,
    color: colors.error,
    marginTop: spacing.xs + 2,
  },

  // Button
  loginButton: {
    ...buttonStyles.primary,
    minHeight: 52,
    borderRadius: borderRadius.lg,
    marginTop: spacing.sm,
    ...shadows.sm,
  },
  loginButtonDisabled: {
    opacity: opacity.subtle,
  },
  loginButtonText: {
    ...typography.button,
    color: colors.textInverse,
    fontSize: typography.fontSize.md,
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
