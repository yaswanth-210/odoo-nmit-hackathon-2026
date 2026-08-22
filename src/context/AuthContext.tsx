import React, { createContext, useContext, useState, useEffect } from 'react';
import { User, Employee, UserRole } from '../types.ts';
import { api, getStoredToken, setStoredToken, clearStoredToken } from '../services/api.ts';
import { firebaseAuth, saveLoginActivity } from '../services/firebase.ts';

interface AuthContextType {
  user: User | null;
  employee: Employee | null;
  isAuthenticated: boolean;
  isLoading: boolean;
  loading: boolean; // alias for backward compatibility
  login: (email: string, pass: string) => Promise<void>;
  register: (data: {
    employeeId: string;
    name: string;
    email: string;
    password: string;
    confirmPassword: string;
    role: UserRole;
  }) => Promise<void>;
  logout: () => Promise<void>;
  refreshUser: () => Promise<void>;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<User | null>(null);
  const [employee, setEmployee] = useState<Employee | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);

  const refreshUser = async () => {
    try {
      const data = await api.getMe();
      setUser(data.user);
      setEmployee(data.employee);
    } catch {
      clearStoredToken();
      setUser(null);
      setEmployee(null);
    }
  };

  // Listen to Firebase Auth state changes for session persistence.
  // When Firebase says the user is still signed in (e.g. after a page refresh),
  // we restore the app session using the stored bearer token.
  useEffect(() => {
    const unsubscribe = firebaseAuth.onStateChanged(async (firebaseUser) => {
      if (firebaseUser) {
        // Firebase session is active — restore app profile from local DB
        const token = getStoredToken();
        if (token) {
          try {
            await refreshUser();
          } catch {
            clearStoredToken();
            setUser(null);
            setEmployee(null);
          }
        }
      } else {
        // Firebase session ended — clear local state
        clearStoredToken();
        setUser(null);
        setEmployee(null);
      }
      setIsLoading(false);
    });

    return () => unsubscribe();
  }, []);

  const login = async (email: string, pass: string) => {
    setIsLoading(true);
    try {
      // Step 1: Verify credentials against local DB to get app token + full profile
      const res = await api.login(email, pass);
      setStoredToken(res.token);
      setUser(res.user);
      setEmployee(res.employee);

      // Step 2: Sync with Firebase Auth (non-blocking — doesn't affect the app session)
      let firebaseUid: string | null = null;
      try {
        const fbCredential = await firebaseAuth.signIn(email, pass);
        firebaseUid = fbCredential.user.uid;
      } catch (fbErr: any) {
        // User doesn't exist in Firebase Auth yet → auto-migrate them
        if (
          fbErr.code === 'auth/user-not-found' ||
          fbErr.code === 'auth/invalid-credential' ||
          fbErr.code === 'auth/wrong-password'
        ) {
          try {
            const newFbUser = await firebaseAuth.signUp(email, pass);
            firebaseUid = newFbUser.user.uid;
            console.log('Firebase Auth: user migrated successfully.');
          } catch (createErr: any) {
            // Account may already exist with a different password; non-fatal
            console.warn('Firebase Auth migration note:', createErr.code);
          }
        } else {
          // Other Firebase errors (network, config) are non-fatal
          console.warn('Firebase Auth sign-in note:', fbErr.code);
        }
      }

      // Step 3: Log this login event to Firestore 'login_activity' collection
      saveLoginActivity({
        email: res.user.email,
        name: res.user.name,
        role: res.user.role,
        employeeId: res.user.employeeId,
        firebaseUid,
        status: 'success',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const register = async (data: {
    employeeId: string;
    name: string;
    email: string;
    password: string;
    confirmPassword: string;
    role: UserRole;
  }) => {
    setIsLoading(true);
    try {
      // Step 1: Create a Firebase Auth account (Email/Password)
      try {
        await firebaseAuth.signUp(data.email, data.password);
      } catch (fbErr: any) {
        // If account already exists in Firebase, continue to local registration
        if (fbErr.code !== 'auth/email-already-in-use') {
          throw new Error(fbErr.message || 'Failed to create Firebase account.');
        }
      }

      // Step 2: Register in local DB and get app session token
      const res = await api.register(data);
      setStoredToken(res.token);
      setUser(res.user);
      setEmployee(res.employee);
    } finally {
      setIsLoading(false);
    }
  };

  const logout = async () => {
    // Sign out from the Express API session
    try {
      await api.logout();
    } catch (e) {
      console.warn('Logout API error (ignored):', e);
    }

    // Sign out from Firebase Auth (clears Firebase session)
    try {
      await firebaseAuth.signOut();
    } catch (e) {
      console.warn('Firebase signOut error (ignored):', e);
    }

    clearStoredToken();
    setUser(null);
    setEmployee(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        employee,
        isAuthenticated: !!user,
        isLoading,
        loading: isLoading, // alias used in App.tsx
        login,
        register,
        logout,
        refreshUser,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
