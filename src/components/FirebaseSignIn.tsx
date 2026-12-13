'use client';
import type { Locale } from '@/lib/types';
import { SERVER_COPY } from '@/i18n/server-copy';
import { useFirebaseAuth } from './FirebaseAuthProvider';

export function FirebaseSignIn({ locale, owner = false }: { locale: Locale; owner?: boolean }) {
  const auth = useFirebaseAuth();
  const copy = SERVER_COPY[locale];
  return <section className="rounded-xl border border-[#E5E5E5] bg-[#FAFAFA] p-6 space-y-4">
    <h2 className="font-display text-2xl">{owner ? copy.adminTitle : copy.signIn}</h2>
    <p className="text-sm">{owner ? copy.adminBody : copy.account}</p>
    {auth.user && <div className="text-sm space-y-2">
      <p>{auth.user.email}</p>
      {owner && <p className="break-all">{copy.uid}: <code>{auth.user.uid}</code></p>}
    </div>}
    <button type="button" disabled={auth.loading}
      onClick={() => void (auth.user ? auth.signOut() : auth.signIn())}
      className="rounded-full bg-[#111111] px-6 py-3 text-white text-sm disabled:opacity-50">
      {auth.loading ? copy.loading : auth.user ? copy.signOut : copy.signIn}
    </button>
    {auth.error && <p role="alert" className="text-sm">{copy.error}</p>}
  </section>;
}
