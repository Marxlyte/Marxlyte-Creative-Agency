import React, { createContext, useContext, useState, useCallback, useEffect } from 'react';
import { signInWithPopup, signOut, onAuthStateChanged, type User } from 'firebase/auth';
import { auth, googleAuthProvider } from '../lib/firebase';

export interface AdminUserInfo {
  email: string;
  name: string;
  role: string;
  authType: 'firebase' | 'session';
}

interface AdminAuthContextValue {
  user: AdminUserInfo | null;
  token: string | null;
  loading: boolean;
  error: string | null;
  signInWithGoogle: () => Promise<boolean>;
  signInWithCredentials: (email: string, password: string) => Promise<boolean>;
  claimFirstAdmin: (email: string, password: string) => Promise<boolean>;
  logout: () => Promise<void>;
  getAuthHeaders: () => Record<string, string>;
}

const AdminAuthContext = createContext<AdminAuthContextValue | null>(null);

export function AdminAuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<AdminUserInfo | null>(null);
  const [token, setToken] = useState<string | null>(null);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<string | null>(null);

  const verifyWithBackend = useCallback(async (authToken: string): Promise<AdminUserInfo | null> => {
    const res = await fetch('/api/admin/auth/me', {
      headers: { Authorization: `Bearer ${authToken}` },
    });
    if (!res.ok) {
      const data = await res.json().catch(() => ({}));
      throw new Error(data.error || 'Unauthorized admin access');
    }
    const data = await res.json();
    return data.user as AdminUserInfo;
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (fbUser: User | null) => {
      if (!fbUser) {
        setLoading(false);
        return;
      }
      try {
        const idToken = await fbUser.getIdToken();
        const verified = await verifyWithBackend(idToken);
        setToken(idToken);
        setUser(verified);
        setError(null);
      } catch (err: any) {
        setError(err?.message || 'Account not authorized for admin access');
        setUser(null);
        setToken(null);
      } finally {
        setLoading(false);
      }
    });
    return () => unsubscribe();
  }, [verifyWithBackend]);

  const signInWithGoogle = useCallback(async () => {
    setError(null);
    setLoading(true);
    try {
      const cred = await signInWithPopup(auth, googleAuthProvider);
      const idToken = await cred.user.getIdToken();
      const verified = await verifyWithBackend(idToken);
      setToken(idToken);
      setUser(verified);
      return true;
    } catch (err: any) {
      setError(err?.message || 'Google sign-in failed');
      setUser(null);
      setToken(null);
      return false;
    } finally {
      setLoading(false);
    }
  }, [verifyWithBackend]);

  const signInWithCredentials = useCallback(
    async (email: string, password: string) => {
      setError(null);
      setLoading(true);
      try {
        const res = await fetch('/api/admin/auth/login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.token) {
          throw new Error(data.error || 'Invalid credentials');
        }
        const verified = await verifyWithBackend(data.token);
        setToken(data.token);
        setUser(verified);
        return true;
      } catch (err: any) {
        setError(err?.message || 'Login failed');
        setUser(null);
        setToken(null);
        return false;
      } finally {
        setLoading(false);
      }
    },
    [verifyWithBackend]
  );

  const claimFirstAdmin = useCallback(
    async (email: string, password: string) => {
      setError(null);
      setLoading(true);
      try {
        const res = await fetch('/api/admin/auth/setup', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email, password }),
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data.token) {
          throw new Error(data.error || 'Admin setup failed');
        }
        const verified = await verifyWithBackend(data.token);
        setToken(data.token);
        setUser(verified);
        return true;
      } catch (err: any) {
        setError(err?.message || 'Admin setup failed');
        return false;
      } finally {
        setLoading(false);
      }
    },
    [verifyWithBackend]
  );

  const logout = useCallback(async () => {
    setUser(null);
    setToken(null);
    setError(null);
    try {
      await signOut(auth);
    } catch {
      // Ignore if signed in via server session
    }
  }, []);

  const getAuthHeaders = useCallback((): Record<string, string> => {
    return token ? { Authorization: `Bearer ${token}` } : {};
  }, [token]);

  return (
    <AdminAuthContext.Provider
      value={{
        user,
        token,
        loading,
        error,
        signInWithGoogle,
        signInWithCredentials,
        claimFirstAdmin,
        logout,
        getAuthHeaders,
      }}
    >
      {children}
    </AdminAuthContext.Provider>
  );
}

export function useAdminAuth() {
  const ctx = useContext(AdminAuthContext);
  if (!ctx) throw new Error('useAdminAuth must be used inside AdminAuthProvider');
  return ctx;
}
