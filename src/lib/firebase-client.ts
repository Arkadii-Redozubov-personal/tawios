'use client';

import type { Auth } from 'firebase/auth';

let pending: Promise<Auth> | undefined;
export function getBrowserAuth(): Promise<Auth> {
  if (!pending) pending = (async () => {
    const config = {
      apiKey: process.env.NEXT_PUBLIC_FIREBASE_API_KEY,
      authDomain: process.env.NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN,
      projectId: process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID,
      appId: process.env.NEXT_PUBLIC_FIREBASE_APP_ID,
    };
    if (Object.values(config).some((value) => !value)) throw new Error('FIREBASE_WEB_CONFIG_MISSING');
    const [{ initializeApp, getApps }, { getAuth, connectAuthEmulator }] = await Promise.all([
      import('firebase/app'), import('firebase/auth'),
    ]);
    const app = getApps().find((a) => a.name === 'tawios-web') ?? initializeApp(config, 'tawios-web');
    const auth = getAuth(app);
    if (process.env.NEXT_PUBLIC_FIREBASE_USE_EMULATORS === 'true') {
      if (process.env.NODE_ENV === 'production' || !config.projectId?.startsWith('demo-')) {
        throw new Error('Emulators are allowed only for a local demo-* project');
      }
      connectAuthEmulator(auth, 'http://127.0.0.1:9099', { disableWarnings: true });
    }
    return auth;
  })().catch((error) => { pending = undefined; throw error; });
  return pending;
}
