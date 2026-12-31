import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { validateEmail, validatePassword } from '../utils/validation';

const USERS_STORAGE_KEY = '@movingmate/users';
const SESSION_STORAGE_KEY = '@movingmate/session';

const AuthContext = createContext(null);

function normalizeEmail(email = '') {
  return String(email).trim().toLowerCase();
}

function sanitizeUser(account) {
  if (!account) return null;
  const { id, name, email, phone, createdAt } = account;
  return { id, name, email, phone, createdAt };
}

async function readStoredUsers() {
  try {
    const raw = await AsyncStorage.getItem(USERS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

async function writeStoredUsers(users) {
  await AsyncStorage.setItem(USERS_STORAGE_KEY, JSON.stringify(users));
}

async function readStoredSession() {
  try {
    const raw = await AsyncStorage.getItem(SESSION_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === 'object' ? sanitizeUser(parsed) : null;
  } catch {
    return null;
  }
}

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);

  const restoreSession = useCallback(async () => {
    setIsLoading(true);
    try {
      const savedSession = await readStoredSession();
      if (!savedSession?.email) {
        setUser(null);
        return null;
      }

      // Verify the saved session still maps to a valid local account
      const users = await readStoredUsers();
      const matchedAccount = users.find(
        (account) =>
          (savedSession.id && account.id === savedSession.id) ||
          normalizeEmail(account.email) === normalizeEmail(savedSession.email)
      );

      if (!matchedAccount) {
        await AsyncStorage.removeItem(SESSION_STORAGE_KEY);
        setUser(null);
        return null;
      }

      const safeUser = sanitizeUser(matchedAccount);
      setUser(safeUser);
      return safeUser;
    } catch {
      setUser(null);
      return null;
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    restoreSession();
  }, [restoreSession]);

  /**
   * Registers a new local user account in AsyncStorage.
   * Rejects duplicate email addresses (case-insensitive).
   * Note: Local-only demo persistence — never store plaintext passwords on a real backend.
   */
  const register = useCallback(async ({ name, email, phone, password }) => {
    try {
      const normalizedEmail = normalizeEmail(email);
      const emailErr = validateEmail(normalizedEmail);
      if (emailErr) {
        return { success: false, field: 'email', error: emailErr };
      }

      const passwordErr = validatePassword(password, { minLength: 6 });
      if (passwordErr) {
        return { success: false, field: 'password', error: passwordErr };
      }

      const users = await readStoredUsers();
      const existingUser = users.find(
        (account) => normalizeEmail(account.email) === normalizedEmail
      );

      if (existingUser) {
        return {
          success: false,
          field: 'email',
          error: 'An account with this email already exists. Please log in instead.',
        };
      }

      const newAccount = {
        id: `user_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        name: String(name || '').trim(),
        email: normalizedEmail,
        phone: String(phone || '').trim(),
        password: String(password),
        createdAt: new Date().toISOString(),
      };

      const nextUsers = [...users, newAccount];
      const safeUser = sanitizeUser(newAccount);

      await writeStoredUsers(nextUsers);
      await AsyncStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(safeUser));
      setUser(safeUser);

      return { success: true, user: safeUser };
    } catch {
      return {
        success: false,
        error: 'Unable to create your account right now. Please try again.',
      };
    }
  }, []);

  /**
   * Logs in an existing local user against stored AsyncStorage accounts.
   * Returns clear errors for unknown emails and incorrect passwords.
   */
  const login = useCallback(async ({ email, password }) => {
    try {
      const normalizedEmail = normalizeEmail(email);
      if (!normalizedEmail || !password) {
        return {
          success: false,
          error: 'Please enter both your email address and password.',
        };
      }

      const users = await readStoredUsers();
      const account = users.find(
        (item) => normalizeEmail(item.email) === normalizedEmail
      );

      if (!account) {
        return {
          success: false,
          field: 'email',
          error: 'No account found with this email address.',
        };
      }

      if (account.password !== String(password)) {
        return {
          success: false,
          field: 'password',
          error: 'Incorrect password. Please try again.',
        };
      }

      const safeUser = sanitizeUser(account);
      await AsyncStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(safeUser));
      setUser(safeUser);

      return { success: true, user: safeUser };
    } catch {
      return {
        success: false,
        error: 'Unable to log in right now. Please try again.',
      };
    }
  }, []);

  /**
   * Clears the persisted session while keeping registered accounts intact.
   */
  const logout = useCallback(async () => {
    try {
      await AsyncStorage.removeItem(SESSION_STORAGE_KEY);
    } finally {
      setUser(null);
    }
  }, []);

  const value = useMemo(
    () => ({
      user,
      isAuthenticated: Boolean(user),
      isLoading,
      register,
      login,
      logout,
      restoreSession,
    }),
    [user, isLoading, register, login, logout, restoreSession]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}

export function useAuth() {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider.');
  }
  return context;
}

export default AuthContext;
