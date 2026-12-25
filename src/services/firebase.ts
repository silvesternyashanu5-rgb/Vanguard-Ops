import { FirebaseApp, initializeApp } from 'firebase/app';
import {
  Auth,
  getAuth,
  getRedirectResult,
  GoogleAuthProvider,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  signInWithPopup,
  signInWithRedirect,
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

let pendingRedirectAuthError: string | null = null;
const redirectAuthErrorListeners = new Set<(err: string) => void>();

export function subscribeToAuthRedirectError(listener: (err: string) => void): () => void {
  redirectAuthErrorListeners.add(listener);
  if (pendingRedirectAuthError) {
    listener(pendingRedirectAuthError);
  }
  return () => {
    redirectAuthErrorListeners.delete(listener);
  };
}

function getCurrentHost(): string {
  if (typeof window === 'undefined') return 'this domain';
  return window.location.hostname || window.location.origin || 'this domain';
}

function isTopLevelStandaloneWindow(): boolean {
  if (typeof window === 'undefined') return false;
  try {
    return window.self === window.top;
  } catch {
    return false;
  }
}

if (authInstance) {
  void getRedirectResult(authInstance).catch((err: unknown) => {
    const mapped = mapAuthErrorMessage(err, 'Unable to complete Google sign-in.');
    pendingRedirectAuthError = mapped;
    redirectAuthErrorListeners.forEach(cb => cb(mapped));
  });
}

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
      error: 'Cloud sign-in is not configured in this build (missing FIREBASE_API_KEY). Add FIREBASE_API_KEY in GitHub Repo Settings → Secrets → Actions, or tap Play as Guest below.',
    };
  }
  if (activeGoogleSignIn) {
    return activeGoogleSignIn;
  }

  pendingRedirectAuthError = null;
  activeGoogleSignIn = (async () => {
    try {
      const credential = await signInWithPopup(auth, googleProvider);
      return { user: credential.user };
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';

      if (
        (code === 'auth/popup-blocked' ||
          code === 'auth/operation-not-supported-in-this-environment') &&
        isTopLevelStandaloneWindow()
      ) {
        try {
          await signInWithRedirect(auth, googleProvider);
          return { user: null, cancelled: true };
        } catch (redirectErr: unknown) {
          return {
            user: null,
            error: mapAuthErrorMessage(redirectErr, 'Unable to complete Google sign-in.'),
          };
        }
      }

      if (
        code === 'auth/popup-closed-by-user' ||
        code === 'auth/cancelled-popup-request'
      ) {
        return { user: null, cancelled: true };
      }

      return {
        user: null,
        error: mapAuthErrorMessage(err, 'Unable to complete Google sign-in.'),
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
  const rawMessage = err instanceof Error ? err.message : String(err || '');
  const lowerMessage = rawMessage.toLowerCase();
  const host = getCurrentHost();

  if (
    code === 'auth/requests-from-referer-blocked' ||
    lowerMessage.includes('requests-from-referer')
  ) {
    return `Google Cloud API key referrer restriction blocked "${host}". In Google Cloud Console → APIs & Services → Credentials, allow "https://${host}/*" and "https://decoded-presence-cklwk.firebaseapp.com/*".`;
  }

  if (code === 'auth/api-key-not-valid' || code === 'auth/invalid-api-key' || lowerMessage.includes('api-key-not-valid')) {
    return 'Firebase API key is invalid or blocked for Identity Toolkit API. Check FIREBASE_API_KEY and Google Cloud API restrictions.';
  }

  switch (code) {
    case 'auth/unauthorized-domain':
      return `Add "${host}" to Firebase Console → Authentication → Settings → Authorized domains to enable sign-in on this site.`;
    case 'auth/popup-blocked':
      return 'Sign-in popup was blocked by your browser. Please allow popups and try again.';
    case 'auth/operation-not-supported-in-this-environment':
      return 'Google sign-in popup is not supported in this browser window. Try opening the site directly in Chrome.';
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
      return 'Email & Password sign-in is not enabled in Firebase Console yet. Enable Email/Password in Firebase Auth → Sign-in method, or use Continue with Google Email below.';
    case 'auth/too-many-requests':
      return 'Too many attempts. Please wait a moment before trying again.';
    case 'auth/network-request-failed':
      return 'Network connection unavailable. Check your internet or play as Guest.';
    default:
      return rawMessage || fallback;
  }
}

export async function signInWithEmail(
  email: string,
  password: string
): Promise<GoogleSignInResult> {
  if (!auth) {
    return {
      user: null,
      error: 'Cloud sign-in is not configured in this build (missing FIREBASE_API_KEY). Add FIREBASE_API_KEY in GitHub Repo Settings → Secrets → Actions, or tap Play as Guest below.',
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
      error: 'Cloud sign-in is not configured in this build (missing FIREBASE_API_KEY). Add FIREBASE_API_KEY in GitHub Repo Settings → Secrets → Actions, or tap Play as Guest below.',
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
