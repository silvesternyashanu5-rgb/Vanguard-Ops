import { FirebaseApp, initializeApp } from 'firebase/app';
import {
  Auth,
  getAuth,
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  User,
} from 'firebase/auth';
import {
  doc,
  Firestore,
  getDocFromServer,
  getFirestore,
  initializeFirestore,
  persistentLocalCache,
  persistentMultipleTabManager,
} from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const envApiKey =
  (import.meta as { env?: Record<string, string | undefined> }).env?.VITE_FIREBASE_API_KEY || '';
const resolvedApiKey = (firebaseConfig.apiKey || envApiKey || '').trim();
const resolvedConfig = {
  ...firebaseConfig,
  apiKey: resolvedApiKey,
};

export const isFirebaseConfigured = Boolean(
  resolvedConfig.apiKey &&
    resolvedConfig.projectId &&
    resolvedConfig.appId &&
    resolvedConfig.firestoreDatabaseId
);

function createFirestoreClient(firebaseApp: FirebaseApp): Firestore | null {
  try {
    return initializeFirestore(
      firebaseApp,
      {
        experimentalForceLongPolling: true,
        localCache: persistentLocalCache({
          tabManager: persistentMultipleTabManager(),
        }),
      },
      resolvedConfig.firestoreDatabaseId
    );
  } catch {
    try {
      return initializeFirestore(
        firebaseApp,
        { experimentalForceLongPolling: true },
        resolvedConfig.firestoreDatabaseId
      );
    } catch {
      try {
        return getFirestore(firebaseApp, resolvedConfig.firestoreDatabaseId);
      } catch {
        return null;
      }
    }
  }
}

let appInstance: FirebaseApp | null = null;
let dbInstance: Firestore | null = null;
let authInstance: Auth | null = null;

if (isFirebaseConfigured) {
  try {
    appInstance = initializeApp(resolvedConfig);
    dbInstance = createFirestoreClient(appInstance);
    authInstance = getAuth(appInstance);
  } catch (err) {
    console.warn('Firebase initialization skipped; running in offline/local mode.', err);
    appInstance = null;
    dbInstance = null;
    authInstance = null;
  }
} else {
  console.warn('Firebase API key not configured; running in offline/local mode.');
}

export const db = dbInstance;
export const auth = authInstance;
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export function isFirestoreOfflineError(error: unknown): boolean {
  const code =
    typeof error === 'object' && error !== null && 'code' in error
      ? String((error as { code?: unknown }).code).toLowerCase()
      : '';
  const message =
    error instanceof Error
      ? error.message.toLowerCase()
      : String(error || '').toLowerCase();

  return (
    code === 'unavailable' ||
    code.endsWith('/unavailable') ||
    code === 'deadline-exceeded' ||
    code.endsWith('/deadline-exceeded') ||
    message.includes('the client is offline') ||
    message.includes('failed to get document because the client is offline') ||
    message.includes('could not reach cloud firestore backend') ||
    message.includes("backend didn't respond") ||
    message.includes('network error') ||
    message.includes('transport errored')
  );
}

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
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth?.currentUser?.uid,
      email: auth?.currentUser?.email,
      emailVerified: auth?.currentUser?.emailVerified,
      isAnonymous: auth?.currentUser?.isAnonymous,
      tenantId: auth?.currentUser?.tenantId,
      providerInfo:
        auth?.currentUser?.providerData?.map(provider => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

async function testConnection() {
  if (!db || (typeof navigator !== 'undefined' && navigator.onLine === false)) {
    return;
  }
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (isFirestoreOfflineError(error)) {
      console.warn('Firestore client is currently offline — local save mode active until connection restores.');
    }
  }
}

testConnection();

export interface GoogleSignInResult {
  user: User | null;
  cancelled?: boolean;
  error?: string;
}

let activeGoogleSignIn: Promise<GoogleSignInResult> | null = null;

export async function signInWithGoogle(): Promise<GoogleSignInResult> {
  if (!auth) {
    return {
      user: null,
      error: 'Cloud sign-in is unavailable in this build. Tap Play as Guest to play offline.',
    };
  }
  if (activeGoogleSignIn) {
    return activeGoogleSignIn;
  }

  activeGoogleSignIn = (async () => {
    try {
      const credential = await signInWithPopup(auth!, googleProvider);
      return { user: credential.user };
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';

      if (
        code === 'auth/popup-closed-by-user' ||
        code === 'auth/cancelled-popup-request'
      ) {
        return { user: null, cancelled: true };
      }

      if (code === 'auth/popup-blocked') {
        return {
          user: null,
          error: 'Sign-in popup was blocked by your browser. Please allow popups and try again.',
        };
      }

      if (code === 'auth/unauthorized-domain') {
        return {
          user: null,
          error: 'This domain is not authorized for Google sign-in yet.',
        };
      }

      return {
        user: null,
        error: err instanceof Error ? err.message : 'Unable to complete Google sign-in.',
      };
    } finally {
      activeGoogleSignIn = null;
    }
  })();

  return activeGoogleSignIn;
}

function mapAuthErrorMessage(err: unknown, fallback: string): string {
  const code =
    typeof err === 'object' && err !== null && 'code' in err
      ? String((err as { code?: unknown }).code)
      : '';

  switch (code) {
    case 'auth/invalid-email':
      return 'Please enter a valid email address.';
    case 'auth/invalid-credential':
    case 'auth/wrong-password':
    case 'auth/user-not-found':
      return 'Incorrect email or password. Please check your details and try again.';
    case 'auth/email-already-in-use':
      return 'An account with this email already exists. Switch to Sign In instead.';
    case 'auth/weak-password':
      return 'Password must be at least 6 characters long.';
    case 'auth/operation-not-allowed':
      return 'Email & Password sign-in is not enabled in Firebase Console yet. Use Continue with Google Email below, or enable Email/Password in Firebase Auth settings.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment before trying again.';
    case 'auth/network-request-failed':
      return 'Network connection unavailable. Check your internet or play as Guest.';
    default:
      return err instanceof Error ? err.message : fallback;
  }
}

export async function signInWithEmail(
  email: string,
  password: string
): Promise<GoogleSignInResult> {
  if (!auth) {
    return {
      user: null,
      error: 'Cloud sign-in is unavailable in this build. Tap Play as Guest to play offline.',
    };
  }
  const cleanEmail = email.trim();
  if (!cleanEmail || !password) {
    return { user: null, error: 'Please enter both your email and password.' };
  }
  try {
    const credential = await signInWithEmailAndPassword(auth, cleanEmail, password);
    return { user: credential.user };
  } catch (err: unknown) {
    return {
      user: null,
      error: mapAuthErrorMessage(err, 'Unable to sign in with email.'),
    };
  }
}

export async function signUpWithEmail(
  email: string,
  password: string,
  displayName?: string
): Promise<GoogleSignInResult> {
  if (!auth) {
    return {
      user: null,
      error: 'Cloud sign-in is unavailable in this build. Tap Play as Guest to play offline.',
    };
  }
  const cleanEmail = email.trim();
  const cleanName = (displayName || '').trim().slice(0, 48);
  if (!cleanEmail || !password) {
    return { user: null, error: 'Please enter an email address and password.' };
  }
  if (password.length < 6) {
    return { user: null, error: 'Password must be at least 6 characters long.' };
  }
  try {
    const credential = await createUserWithEmailAndPassword(auth, cleanEmail, password);
    if (cleanName) {
      await updateProfile(credential.user, { displayName: cleanName }).catch(() => {});
    }
    return { user: credential.user };
  } catch (err: unknown) {
    return {
      user: null,
      error: mapAuthErrorMessage(err, 'Unable to create account.'),
    };
  }
}

export async function signOutUser(): Promise<void> {
  if (!auth) return;
  try {
    await signOut(auth);
  } catch (err) {
    console.warn('Cloud sign-out warning:', err);
  }
}
