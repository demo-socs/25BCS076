import {
  validateConfirmPassword,
  validateEmail,
  validateForm,
  validateLoginForm,
  validateName,
  validatePassword,
  validatePhone,
  validateRegisterForm,
  validateRequired,
} from '../utils/validation';

describe('MovingMate validation utilities', () => {
  describe('validateRequired', () => {
    it('rejects empty, null, undefined, and whitespace-only values', () => {
      expect(validateRequired('', 'Title')).toBe('Title is required.');
      expect(validateRequired('   ', 'Title')).toBe('Title is required.');
      expect(validateRequired(null, 'Title')).toBe('Title is required.');
      expect(validateRequired(undefined, 'Title')).toBe('Title is required.');
    });

    it('accepts non-empty values', () => {
      expect(validateRequired('Book movers', 'Title')).toBeNull();
    });
  });

  describe('validateName', () => {
    it('enforces minimum length', () => {
      expect(validateName('')).toBe('Full name is required.');
      expect(validateName('A')).toBe('Full name must be at least 2 characters.');
      expect(validateName('Alex Morgan')).toBeNull();
    });
  });

  describe('validateEmail', () => {
    it('accepts valid email addresses', () => {
      expect(validateEmail('user@example.com')).toBeNull();
      expect(validateEmail(' alex.morgan+move@sub.domain.co ')).toBeNull();
    });

    it('rejects invalid email formats and consecutive dots', () => {
      expect(validateEmail('')).toBe('Email address is required.');
      expect(validateEmail('not-an-email')).toBeTruthy();
      expect(validateEmail('name@domain')).toBeTruthy();
      expect(validateEmail('bad..email@example.com')).toBeTruthy();
    });
  });

  describe('validatePhone', () => {
    it('accepts valid international and formatted phone numbers', () => {
      expect(validatePhone('+1 (555) 234-5678')).toBeNull();
      expect(validatePhone('9876543210')).toBeNull();
    });

    it('rejects short numbers, trailing plus signs, or invalid characters', () => {
      expect(validatePhone('')).toBe('Phone number is required.');
      expect(validatePhone('12345')).toBeTruthy();
      expect(validatePhone('123-456-7890+')).toBeTruthy();
      expect(validatePhone('555-CALL-NOW')).toBeTruthy();
    });
  });

  describe('validatePassword & validateConfirmPassword', () => {
    it('rejects empty, whitespace-only, and short passwords', () => {
      expect(validatePassword('')).toBe('Password is required.');
      expect(validatePassword('      ')).toBe('Password is required.');
      expect(validatePassword('12345')).toBe('Password must be at least 6 characters.');
      expect(validatePassword('secret1')).toBeNull();
    });

    it('verifies confirmation matches password exactly', () => {
      expect(validateConfirmPassword('secret1', '')).toBe(
        'Please confirm your password.'
      );
      expect(validateConfirmPassword('secret1', 'secret2')).toBe(
        'Passwords do not match.'
      );
      expect(validateConfirmPassword('secret1', 'secret1')).toBeNull();
    });
  });

  describe('form validators', () => {
    it('validates login forms correctly', () => {
      const invalid = validateLoginForm({ email: 'bad', password: '123' });
      expect(invalid.isValid).toBe(false);
      expect(invalid.errors.email).toBeTruthy();
      expect(invalid.errors.password).toBeTruthy();

      const valid = validateLoginForm({
        email: 'alex@movingmate.app',
        password: 'password123',
      });
      expect(valid.isValid).toBe(true);
      expect(valid.errors).toEqual({});
    });

    it('validates registration forms correctly', () => {
      const invalid = validateRegisterForm({
        name: 'A',
        email: 'bad',
        phone: '12',
        password: 'password123',
        confirmPassword: 'different',
      });
      expect(invalid.isValid).toBe(false);
      expect(Object.keys(invalid.errors)).toEqual(
        expect.arrayContaining([
          'name',
          'email',
          'phone',
          'confirmPassword',
        ])
      );

      const valid = validateRegisterForm({
        name: 'Alex Morgan',
        email: 'alex@movingmate.app',
        phone: '+1 (555) 234-5678',
        password: 'password123',
        confirmPassword: 'password123',
      });
      expect(valid.isValid).toBe(true);
    });

    it('supports custom rule maps in validateForm', () => {
      const res = validateForm(
        { boxId: '' },
        { boxId: (v) => validateRequired(v, 'Box ID') }
      );
      expect(res.isValid).toBe(false);
      expect(res.errors.boxId).toBe('Box ID is required.');
    });
  });
});
