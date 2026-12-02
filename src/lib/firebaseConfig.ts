// Resolves the Firebase Web SDK config.
// Priority: build-time VITE_FIREBASE_* env vars  ->  config saved in-app (Setup screen).
// This lets one Windows build be connected to any Firebase project without rebuilding.

export interface AppFirebaseConfig {
  apiKey: string;
  authDomain: string;
  projectId: string;
  storageBucket?: string;
  messagingSenderId?: string;
  appId: string;
  firestoreDatabaseId?: string;
}

const STORAGE_KEY = 'cdp_firebase_config_v1';

function fromEnv(): AppFirebaseConfig | null {
  const env = (import.meta as any).env || {};
  const cfg: AppFirebaseConfig = {
    apiKey: env.VITE_FIREBASE_API_KEY,
    authDomain: env.VITE_FIREBASE_AUTH_DOMAIN,
    projectId: env.VITE_FIREBASE_PROJECT_ID,
    storageBucket: env.VITE_FIREBASE_STORAGE_BUCKET,
    messagingSenderId: env.VITE_FIREBASE_MESSAGING_SENDER_ID,
    appId: env.VITE_FIREBASE_APP_ID,
    firestoreDatabaseId: env.VITE_FIREBASE_FIRESTORE_DATABASE_ID || '(default)',
  };
  return isValidConfig(cfg) ? cfg : null;
}

function fromStorage(): AppFirebaseConfig | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return null;
    const cfg = JSON.parse(raw);
    return isValidConfig(cfg) ? cfg : null;
  } catch {
    return null;
  }
}

export function isValidConfig(cfg: any): cfg is AppFirebaseConfig {
  if (!cfg || typeof cfg !== 'object') return false;
  const bad = (v: any) => !v || typeof v !== 'string' || v.startsWith('YOUR_');
  return !bad(cfg.apiKey) && !bad(cfg.authDomain) && !bad(cfg.projectId) && !bad(cfg.appId);
}

export function getFirebaseConfig(): AppFirebaseConfig | null {
  return fromEnv() || fromStorage();
}

export function isConfigFromEnv(): boolean {
  return fromEnv() !== null;
}

export function saveFirebaseConfig(cfg: AppFirebaseConfig) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg));
}

export function clearSavedFirebaseConfig() {
  localStorage.removeItem(STORAGE_KEY);
}

/**
 * Accepts either a JSON object or the JS snippet Firebase Console shows
 * (`const firebaseConfig = { apiKey: "...", ... };`) and extracts the fields.
 */
export function parseFirebaseSnippet(text: string): AppFirebaseConfig | null {
  const trimmed = text.trim();
  try {
    const obj = JSON.parse(trimmed);
    if (isValidConfig(obj)) return obj;
  } catch {
    /* not JSON — fall through to key/value extraction */
  }
  const pick = (key: string) => {
    const m = trimmed.match(new RegExp(`["']?${key}["']?\\s*[:=]\\s*["']([^"']+)["']`));
    return m ? m[1] : '';
  };
  const cfg: AppFirebaseConfig = {
    apiKey: pick('apiKey') || pick('VITE_FIREBASE_API_KEY'),
    authDomain: pick('authDomain') || pick('VITE_FIREBASE_AUTH_DOMAIN'),
    projectId: pick('projectId') || pick('VITE_FIREBASE_PROJECT_ID'),
    storageBucket: pick('storageBucket') || pick('VITE_FIREBASE_STORAGE_BUCKET'),
    messagingSenderId: pick('messagingSenderId') || pick('VITE_FIREBASE_MESSAGING_SENDER_ID'),
    appId: pick('appId') || pick('VITE_FIREBASE_APP_ID'),
    firestoreDatabaseId: pick('firestoreDatabaseId') || pick('VITE_FIREBASE_FIRESTORE_DATABASE_ID') || '(default)',
  };
  return isValidConfig(cfg) ? cfg : null;
}
