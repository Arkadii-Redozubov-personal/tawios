import 'server-only';
import { applicationDefault, cert, getApps, initializeApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { getFirestore } from 'firebase-admin/firestore';
import type { StoreBackend } from '@/lib/types';

export function getStoreBackend(): StoreBackend {
  const mode = process.env.STORE_BACKEND || 'demo';
  if (mode !== 'demo' && mode !== 'firebase') throw new Error('Invalid STORE_BACKEND');
  return mode;
}

export function getFirebaseAdminApp() {
  const projectId = process.env.FIREBASE_PROJECT_ID || process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID;
  if (!projectId) throw new Error('Firebase project is not configured');
  const emulator = process.env.FIRESTORE_EMULATOR_HOST || process.env.FIREBASE_AUTH_EMULATOR_HOST;
  if (emulator && (process.env.NODE_ENV === 'production' || !projectId.startsWith('demo-'))) {
    throw new Error('Emulators are allowed only for a local demo-* project');
  }
  if (emulator && (!process.env.FIRESTORE_EMULATOR_HOST || !process.env.FIREBASE_AUTH_EMULATOR_HOST)) {
    throw new Error('Both Firebase emulators must be configured together');
  }
  const existing = getApps().find((app) => app.name === 'tawios-server');
  if (existing) {
    if (existing.options.projectId !== projectId) throw new Error('Firebase project changed; restart the server');
    return existing;
  }
  const serviceAccount = process.env.FIREBASE_SERVICE_ACCOUNT_JSON;
  const parsedAccount = serviceAccount ? JSON.parse(serviceAccount) : undefined;
  if (parsedAccount && parsedAccount.project_id !== projectId) throw new Error('Service account project mismatch');
  return initializeApp({ projectId, ...(emulator ? {} : {
    credential: serviceAccount ? cert(parsedAccount) : applicationDefault(),
  }) }, 'tawios-server');
}

export const getStoreDb = () => getFirestore(getFirebaseAdminApp());
export const getServerAuth = () => getAuth(getFirebaseAdminApp());
