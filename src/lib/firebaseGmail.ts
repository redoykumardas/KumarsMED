import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
  type Auth,
  type User,
} from 'firebase/auth';
import firebaseConfig from '../../firebase-applet-config.json';
import { GMAIL_SCOPES } from '../utils/gmailLogic';

let appInstance: FirebaseApp | null = null;
let authInstance: Auth | null = null;

// Strictly in-memory OAuth access token cache (never stored in localStorage/sessionStorage)
let cachedGmailAccessToken: string | null = null;
let isSigningInWithGoogle = false;

export const SCOPES = [...GMAIL_SCOPES];

function ensureFirebaseAuth(): Auth {
  if (!appInstance) {
    appInstance = getApps().length > 0 ? getApp() : initializeApp(firebaseConfig);
  }
  if (!authInstance) {
    authInstance = getAuth(appInstance);
  }
  return authInstance;
}

export interface FirebaseGmailSession {
  user: User;
  email: string;
  displayName: string;
  photoURL: string;
  idToken: string;
  accessToken: string;
}

export function initFirebaseGmailAuth(
  onAuthenticated?: (user: User, accessToken: string) => void,
  onNeedsAuth?: () => void
): () => void {
  const auth = ensureFirebaseAuth();
  return onAuthStateChanged(auth, (user) => {
    if (user && cachedGmailAccessToken) {
      onAuthenticated?.(user, cachedGmailAccessToken);
    } else if (!isSigningInWithGoogle) {
      if (!user) {
        cachedGmailAccessToken = null;
      }
      onNeedsAuth?.();
    }
  });
}

export async function connectGmailWithFirebasePopup(): Promise<FirebaseGmailSession> {
  const auth = ensureFirebaseAuth();
  const provider = new GoogleAuthProvider();
  for (const scope of SCOPES) {
    provider.addScope(scope);
  }
  provider.setCustomParameters({ prompt: 'select_account' });

  isSigningInWithGoogle = true;
  try {
    const result = await signInWithPopup(auth, provider);
    const credential = GoogleAuthProvider.credentialFromResult(result);
    if (!credential?.accessToken) {
      throw new Error('Could not obtain Gmail permission token from Google sign-in.');
    }
    cachedGmailAccessToken = credential.accessToken;
    const idToken = await result.user.getIdToken();
    const email = result.user.email || '';

    return {
      user: result.user,
      email,
      displayName: result.user.displayName || email.split('@')[0] || 'Google User',
      photoURL: result.user.photoURL || '',
      idToken,
      accessToken: cachedGmailAccessToken,
    };
  } finally {
    isSigningInWithGoogle = false;
  }
}

export function getGmailAccessToken(): string | null {
  return cachedGmailAccessToken;
}

export function clearGmailAccessToken(): void {
  cachedGmailAccessToken = null;
}

export async function disconnectFirebaseGmail(): Promise<void> {
  cachedGmailAccessToken = null;
  try {
    const auth = ensureFirebaseAuth();
    await firebaseSignOut(auth);
  } catch {
    // ignore if Firebase session was already cleared
  }
}
