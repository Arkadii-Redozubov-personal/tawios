'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { User } from 'firebase/auth';
import { getBrowserAuth } from '@/lib/firebase-client';

interface AuthContext {
  enabled: boolean;
  user: User | null;
  loading: boolean;
  error: string;
  signIn: () => Promise<void>;
  signOut: () => Promise<void>;
  getToken: (expectedUid?: string) => Promise<string | null>;
}
const Context = createContext<AuthContext | null>(null);

export function FirebaseAuthProvider({ enabled, children }: { enabled: boolean; children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [loading, setLoading] = useState(enabled);
  const [error, setError] = useState('');
  useEffect(() => {
    if (!enabled) return;
    let active = true;
    let unsubscribe: (() => void) | undefined;
    void Promise.all([getBrowserAuth(), import('firebase/auth')]).then(([auth, sdk]) => {
      if (!active) return;
      unsubscribe = sdk.onAuthStateChanged(auth, (next) => {
        if (active) { setUser(next); setLoading(false); }
      });
    }).catch(() => { if (active) { setError('FIREBASE_WEB_CONFIG_MISSING'); setLoading(false); } });
    return () => { active = false; unsubscribe?.(); };
  }, [enabled]);
  const signIn = useCallback(async () => {
    setError('');
    try {
      const [auth, sdk] = await Promise.all([getBrowserAuth(), import('firebase/auth')]);
      const provider = new sdk.GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      await sdk.signInWithPopup(auth, provider);
    } catch { setError('SIGN_IN_FAILED'); }
  }, []);
  const signOut = useCallback(async () => {
    setError('');
    try {
      const [auth, sdk] = await Promise.all([getBrowserAuth(), import('firebase/auth')]);
      await sdk.signOut(auth);
    } catch { setError('SIGN_OUT_FAILED'); }
  }, []);
  const getToken = useCallback(async (expectedUid?: string) => {
    if (!enabled) return null;
    const auth = await getBrowserAuth();
    const current = auth.currentUser;
    if (!current) return null;
    if (expectedUid && current.uid !== expectedUid) throw new Error('ACCOUNT_CHANGED');
    const token = await current.getIdToken();
    if (auth.currentUser?.uid !== current.uid) throw new Error('ACCOUNT_CHANGED');
    return token;
  }, [enabled]);
  const value = useMemo(() => ({ enabled, user, loading, error, signIn, signOut, getToken }),
    [enabled, user, loading, error, signIn, signOut, getToken]);
  return <Context.Provider value={value}>{children}</Context.Provider>;
}
export function useFirebaseAuth() {
  const context = useContext(Context);
  if (!context) throw new Error('FirebaseAuthProvider is missing');
  return context;
}
