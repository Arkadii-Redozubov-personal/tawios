'use client';

import { useEffect, useState } from 'react';
import type { Dictionary } from '@/i18n';
import { SERVER_COPY } from '@/i18n/server-copy';
import type { Locale, StoreSnapshot } from '@/lib/types';
import { useFirebaseAuth } from './FirebaseAuthProvider';
import { FirebaseSignIn } from './FirebaseSignIn';
import { StoreProvider } from './StoreProvider';
import { CloudSubmissions } from './CloudSubmissions';
import { AdminDemoView } from './AdminDemoView';

export function AdminWorkspace(props: { locale: Locale; dict: Dictionary; initialTab?: string; initialProductId?: string }) {
  const auth = useFirebaseAuth();
  const { user, getToken } = auth;
  const copy = SERVER_COPY[props.locale];
  const [state, setState] = useState<{ uid: string; store?: StoreSnapshot; denied?: boolean; error?: boolean } | null>(null);
  useEffect(() => {
    if (!user) { setState(null); return; }
    const uid = user.uid;
    const controller = new AbortController();
    setState(null);
    void getToken().then(async (token) => {
      const response = await fetch('/api/v1/admin/store', {
        headers: { Authorization: `Bearer ${token}` }, signal: controller.signal, cache: 'no-store',
      });
      if (response.status === 401 || response.status === 403) { setState({ uid, denied: true }); return; }
      if (!response.ok) throw new Error('STORE_UNAVAILABLE');
      const data = await response.json();
      if (!controller.signal.aborted) setState({ uid, store: data.store });
    }).catch(() => { if (!controller.signal.aborted) setState({ uid, error: true }); });
    return () => controller.abort();
  }, [user, getToken]);
  if (!auth.enabled) return <AdminDemoView {...props} />;
  // Never show a previous account's private state while another account signs in.
  if (auth.user && state?.uid === auth.user.uid && state.store) {
    return <StoreProvider initialSnapshot={state.store} backend="firebase" adminMode>
      <div className="max-w-7xl mx-auto px-4 pt-6"><FirebaseSignIn locale={props.locale} owner /></div>
      <AdminDemoView {...props} />
      <CloudSubmissions locale={props.locale} dict={props.dict} />
    </StoreProvider>;
  }
  return <div className="max-w-xl mx-auto p-6 sm:py-16 space-y-4">
    <h1 className="font-display text-3xl">{props.dict.admin.title}</h1>
    <FirebaseSignIn locale={props.locale} owner />
    {auth.user && (!state || state.uid !== auth.user.uid) && <p>{copy.loading}</p>}
    {state?.denied && <p role="alert">{copy.denied}</p>}
    {state?.error && <p role="alert">{copy.error}</p>}
  </div>;
}
