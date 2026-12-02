import { initializeApp } from 'firebase/app';
import { getAuth } from 'firebase/auth';
import {
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
  Firestore,
} from 'firebase/firestore';
import { getFunctions } from 'firebase/functions';
import { getFirebaseConfig } from './firebaseConfig';

// main.tsx only loads this module once a valid config exists (env or in-app setup).
const firebaseConfig = getFirebaseConfig()!;
const databaseId = firebaseConfig.firestoreDatabaseId || '(default)';

const app = initializeApp(firebaseConfig);

// Firestore with an on-disk offline cache: cases stay readable and editable without
// internet (e.g. inside a court hall) and sync automatically once back online.
function createFirestore(): Firestore {
  try {
    return initializeFirestore(
      app,
      { localCache: persistentLocalCache({ tabManager: persistentMultipleTabManager() }) },
      databaseId
    );
  } catch (err) {
    console.warn('Offline cache unavailable, falling back to memory cache:', err);
    return getFirestore(app, databaseId);
  }
}

export const db = createFirestore();
export const auth = getAuth(app);
export const functionsClient = getFunctions(app, 'us-central1');

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
  };
}

export function handleFirestoreError(error: unknown, operationType: OperationType, path: string | null) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid || null,
      email: auth.currentUser?.email || null,
      emailVerified: auth.currentUser?.emailVerified || false,
      isAnonymous: auth.currentUser?.isAnonymous || false,
    },
    operationType,
    path
  };
  console.error('Firestore Error log:', JSON.stringify(errInfo));
  // We log the error cleanly without hard-crashing the client.
}
