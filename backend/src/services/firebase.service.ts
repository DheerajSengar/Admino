import { cert, getApps, initializeApp, type App } from 'firebase-admin/app';
import { getAuth, type Auth } from 'firebase-admin/auth';
import { getFirestore, type Firestore } from 'firebase-admin/firestore';
import { getMessaging, type Messaging } from 'firebase-admin/messaging';
import { env } from '../config/env.js';

export interface FirebaseServiceAccountConfig {
  projectId: string;
  clientEmail: string;
  privateKey: string;
}

export interface FirebaseConfigSummary {
  configured: boolean;
  initialized: boolean;
  projectId: string | null;
  hasClientEmail: boolean;
  hasPrivateKey: boolean;
}

export function getFirebaseServiceAccount(): FirebaseServiceAccountConfig | null {
  if (!env.FIREBASE_PROJECT_ID || !env.FIREBASE_CLIENT_EMAIL || !env.firebasePrivateKey) {
    return null;
  }

  return {
    projectId: env.FIREBASE_PROJECT_ID,
    clientEmail: env.FIREBASE_CLIENT_EMAIL,
    privateKey: env.firebasePrivateKey,
  };
}

export function getFirebaseApp(): App | null {
  const existing = getApps()[0];
  if (existing) {
    return existing;
  }

  const credentials = getFirebaseServiceAccount();
  if (!credentials) {
    return null;
  }

  return initializeApp({
    credential: cert({
      projectId: credentials.projectId,
      clientEmail: credentials.clientEmail,
      privateKey: credentials.privateKey,
    }),
    projectId: credentials.projectId,
  });
}

export function getFirebaseFirestore(): Firestore | null {
  const app = getFirebaseApp();
  return app ? getFirestore(app) : null;
}

export function getFirebaseAuth(): Auth | null {
  const app = getFirebaseApp();
  return app ? getAuth(app) : null;
}

export function getFirebaseMessaging(): Messaging | null {
  const app = getFirebaseApp();
  return app ? getMessaging(app) : null;
}

export function getFirebaseConfigSummary(): FirebaseConfigSummary {
  const projectId = env.FIREBASE_PROJECT_ID || null;
  const hasClientEmail = Boolean(env.FIREBASE_CLIENT_EMAIL);
  const hasPrivateKey = Boolean(env.firebasePrivateKey);

  return {
    configured: Boolean(projectId && hasClientEmail && hasPrivateKey),
    initialized: getApps().length > 0,
    projectId,
    hasClientEmail,
    hasPrivateKey,
  };
}
