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
  validateConfirmPassword,
  validateEmail,
  validateName,
  validatePassword,
  validatePhone,
  validateRegisterForm,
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

export default function RegisterScreen({
  navigation,
  onRegisterSuccess,
  onLoginPress,
  onBackPress,
}) {
  const { register } = useAuth();
  const emailRef = useRef(null);
  const phoneRef = useRef(null);
  const passwordRef = useRef(null);
  const confirmPasswordRef = useRef(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [errors, setErrors] = useState({});
  const [formMessage, setFormMessage] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const clearFieldError = (field) => {
    if (errors[field]) {
      setErrors((prev) => ({ ...prev, [field]: undefined }));
    }
    if (formMessage) setFormMessage(null);
  };

  const validateField = (field, overrideValue) => {
    let message = null;
    if (field === 'name') message = validateName(overrideValue ?? name);
    if (field === 'email') message = validateEmail(overrideValue ?? email);
    if (field === 'phone') message = validatePhone(overrideValue ?? phone);
    if (field === 'password') {
      message = validatePassword(overrideValue ?? password);
    }
    if (field === 'confirmPassword') {
      message = validateConfirmPassword(
        password,
        overrideValue ?? confirmPassword
      );
    }
    setErrors((prev) => ({
      ...prev,
      [field]: message || undefined,
    }));
  };

  const handleRegister = async () => {
    Keyboard.dismiss();
    setFormMessage(null);

    const { errors: nextErrors, isValid } = validateRegisterForm({
      name,
      email,
      phone,
      password,
      confirmPassword,
    });
    setErrors(nextErrors);

    if (!isValid) {
      setFormMessage({
        type: 'error',
        text: 'Please fix the highlighted fields before creating your account.',
      });
      return;
    }

    setIsSubmitting(true);
    const payload = {
      name: name.trim(),
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
      password,
    };

    try {
      const result = await register(payload);
      if (!result?.success) {
        if (result?.field) {
          setErrors((prev) => ({ ...prev, [result.field]: result.error }));
        }
        setFormMessage({
          type: 'error',
          text:
            result?.error || 'Unable to create your account. Please try again.',
        });
        return;
      }

      if (onRegisterSuccess) {
        onRegisterSuccess(result.user);
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleLoginNavigate = () => {
    Keyboard.dismiss();
    if (onLoginPress) {
      onLoginPress();
    } else if (navigation?.navigate) {
      navigation.navigate('Login');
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
            <Text style={styles.overline}>GET STARTED</Text>
            <Text style={styles.title}>Create your account</Text>
            <Text style={styles.subtitle}>
              Start planning a calmer move with personalized checklists, room
              labels, and timeline reminders.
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
              label="Full name"
              value={name}
              onChangeText={(text) => {
                setName(text);
                clearFieldError('name');
              }}
              onBlur={() => validateField('name')}
              placeholder="e.g. Alex Morgan"
              autoCapitalize="words"
              autoCorrect={false}
              autoComplete="name"
              textContentType="name"
              returnKeyType="next"
              onSubmitEditing={() => emailRef.current?.focus()}
              error={errors.name}
            />

            <AppInput
              ref={emailRef}
              label="Email address"
              value={email}
              onChangeText={(text) => {
                setEmail(text);
                clearFieldError('email');
              }}
              onBlur={() => validateField('email')}
              placeholder="you@example.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="email"
              textContentType="emailAddress"
              returnKeyType="next"
              onSubmitEditing={() => phoneRef.current?.focus()}
              error={errors.email}
            />

            <AppInput
              ref={phoneRef}
              label="Phone number"
              value={phone}
              onChangeText={(text) => {
                setPhone(text);
                clearFieldError('phone');
              }}
              onBlur={() => validateField('phone')}
              placeholder="+1 (555) 234-5678"
              keyboardType="phone-pad"
              autoComplete="tel"
              textContentType="telephoneNumber"
              returnKeyType="next"
              onSubmitEditing={() => passwordRef.current?.focus()}
              error={errors.phone}
            />

            <AppInput
              ref={passwordRef}
              label="Password"
              value={password}
              onChangeText={(text) => {
                setPassword(text);
                clearFieldError('password');
                if (confirmPassword) {
                  setErrors((prev) => ({
                    ...prev,
                    confirmPassword:
                      validateConfirmPassword(text, confirmPassword) ||
                      undefined,
                  }));
                }
              }}
              onBlur={() => validateField('password')}
              placeholder="Minimum 6 characters"
              secureTextEntry
              showPasswordToggle
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="password-new"
              textContentType="newPassword"
              returnKeyType="next"
              onSubmitEditing={() => confirmPasswordRef.current?.focus()}
              error={errors.password}
            />

            <AppInput
              ref={confirmPasswordRef}
              label="Confirm password"
              value={confirmPassword}
              onChangeText={(text) => {
                setConfirmPassword(text);
                clearFieldError('confirmPassword');
              }}
              onBlur={() => validateField('confirmPassword')}
              placeholder="Re-enter your password"
              secureTextEntry
              showPasswordToggle
              autoCapitalize="none"
              autoCorrect={false}
              autoComplete="password-new"
              textContentType="newPassword"
              returnKeyType="done"
              onSubmitEditing={handleRegister}
              error={errors.confirmPassword}
            />

            <AppButton
              title="Create Account"
              onPress={handleRegister}
              loading={isSubmitting}
              style={styles.submitButton}
              accessibilityLabel="Create MovingMate account"
            />

            <Text style={styles.termsText}>
              By registering, you agree to keep your relocation plans organized
              with MovingMate.
            </Text>
          </View>

          {/* Login Navigation Link */}
          <View style={styles.footerSection}>
            <Text style={styles.footerText}>Already have an account? </Text>
            <TouchableOpacity
              onPress={handleLoginNavigate}
              hitSlop={layout.hitSlop}
              accessibilityRole="link"
              accessibilityLabel="Go to Login screen"
            >
              <Text style={styles.loginLink}>Login</Text>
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
    marginBottom: spacing.lg,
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
    marginBottom: spacing.lg,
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
    marginBottom: spacing.lg,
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
  submitButton: {
    marginTop: spacing.xs,
  },
  termsText: {
    ...typography.caption,
    color: colors.textMuted,
    textAlign: 'center',
    marginTop: spacing.md,
    lineHeight: 16,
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
  loginLink: {
    ...typography.bodySmall,
    color: colors.primary,
    fontWeight: typography.fontWeight.semibold,
  },
});
