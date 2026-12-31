/**
 * Reusable authentication & form validation utilities for MovingMate.
 * Every field validator returns a human-readable error message string,
 * or null when the value is valid.
 */

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
export const PHONE_ALLOWED_CHARS_REGEX = /^\+?[\d\s().-]+$/;

export function extractDigits(value = '') {
  return String(value).replace(/\D/g, '');
}

export function validateRequired(value, fieldLabel = 'This field') {
  const normalized = typeof value === 'string' ? value.trim() : value;
  if (normalized === null || normalized === undefined || normalized === '') {
    return `${fieldLabel} is required.`;
  }
  return null;
}

export function validateName(value, { minLength = 2 } = {}) {
  const requiredError = validateRequired(value, 'Full name');
  if (requiredError) return requiredError;

  const trimmed = String(value).trim();
  if (trimmed.length < minLength) {
    return `Full name must be at least ${minLength} characters.`;
  }
  return null;
}

export function validateEmail(value) {
  const requiredError = validateRequired(value, 'Email address');
  if (requiredError) return requiredError;

  const trimmed = String(value).trim();
  if (!EMAIL_REGEX.test(trimmed) || trimmed.includes('..')) {
    return 'Please enter a valid email address (e.g. name@example.com).';
  }
  return null;
}

export function validatePhone(value, { minDigits = 7, maxDigits = 15 } = {}) {
  const requiredError = validateRequired(value, 'Phone number');
  if (requiredError) return requiredError;

  const trimmed = String(value).trim();
  if (!PHONE_ALLOWED_CHARS_REGEX.test(trimmed)) {
    return 'Phone number may only include digits, spaces, +, -, or parentheses.';
  }

  const digitsCount = extractDigits(trimmed).length;
  if (digitsCount < minDigits || digitsCount > maxDigits) {
    return `Please enter a valid phone number (${minDigits}–${maxDigits} digits).`;
  }
  return null;
}

export function validatePassword(value, { minLength = 6 } = {}) {
  if (!value || String(value).trim().length === 0) {
    return 'Password is required.';
  }
  if (String(value).length < minLength) {
    return `Password must be at least ${minLength} characters.`;
  }
  return null;
}

export function validateConfirmPassword(password, confirmPassword) {
  if (!confirmPassword || String(confirmPassword).length === 0) {
    return 'Please confirm your password.';
  }
  if (String(password) !== String(confirmPassword)) {
    return 'Passwords do not match.';
  }
  return null;
}

export function hasErrors(errors = {}) {
  return Object.values(errors).some(Boolean);
}

/**
 * Generic validator runner for custom forms.
 * `rules` maps field keys to functions: (value, allValues) => string | null.
 */
export function validateForm(values = {}, rules = {}) {
  const errors = {};
  Object.keys(rules).forEach((field) => {
    const validator = rules[field];
    if (typeof validator === 'function') {
      const message = validator(values[field], values);
      if (message) {
        errors[field] = message;
      }
    }
  });
  return {
    errors,
    isValid: !hasErrors(errors),
  };
}

export function validateLoginForm(values = {}) {
  return validateForm(values, {
    email: (v) => validateEmail(v),
    password: (v) => validatePassword(v, { minLength: 6 }),
  });
}

export function validateRegisterForm(values = {}) {
  return validateForm(values, {
    name: (v) => validateName(v, { minLength: 2 }),
    email: (v) => validateEmail(v),
    phone: (v) => validatePhone(v, { minDigits: 7, maxDigits: 15 }),
    password: (v) => validatePassword(v, { minLength: 6 }),
    confirmPassword: (v, all) => validateConfirmPassword(all.password, v),
  });
}

export default {
  EMAIL_REGEX,
  PHONE_ALLOWED_CHARS_REGEX,
  extractDigits,
  validateRequired,
  validateName,
  validateEmail,
  validatePhone,
  validatePassword,
  validateConfirmPassword,
  hasErrors,
  validateForm,
  validateLoginForm,
  validateRegisterForm,
};
