// Google and Apple sign-in through Firebase Authentication (project jabal-3e49e).
// Firebase talks to Google/Apple and hands back the signed-in user; the site then swaps it for its own session
// (POST /v1/auth/social-login with { id_token, provider, provider_id, email, name }), so the rest of the app (cart, orders, profile) is unchanged.
import { getApps, initializeApp } from 'firebase/app';
import { GoogleAuthProvider, OAuthProvider, getAuth, signInWithPopup } from 'firebase/auth';

const config = () => ({
  apiKey: import.meta.env.VITE_FIREBASE_API_KEY,
  authDomain: import.meta.env.VITE_FIREBASE_AUTH_DOMAIN,
  projectId: import.meta.env.VITE_FIREBASE_PROJECT_ID,
  appId: import.meta.env.VITE_FIREBASE_APP_ID,
});

export const isSocialAuthConfigured = () => {
  const c = config();
  return Boolean(c.apiKey && c.authDomain && c.projectId && c.appId);
};

const firebaseAuth = () => getAuth(getApps()[0] || initializeApp(config()));

/** Firebase errors that only mean "the visitor closed or cancelled the window": nothing to show. */
export const isSocialAuthCancelled = (error) =>
  ['auth/popup-closed-by-user', 'auth/cancelled-popup-request', 'auth/user-cancelled'].includes(error?.code);

/**
 * The message (auth.* key) for a Firebase sign-in failure the visitor can act on; null for anything else (the generic
 * message is shown). `auth/unauthorized-domain` means this site's domain is missing from the Firebase project's
 * authorised domains (Firebase console > Authentication > Settings).
 */
export const socialAuthErrorKey = (error) => ({
  'auth/popup-blocked': 'social_popup_blocked',
  'auth/unauthorized-domain': 'social_domain',
  'auth/operation-not-allowed': 'social_unavailable',
  'auth/network-request-failed': 'social_network',
  'auth/web-storage-unsupported': 'social_storage',
  'auth/account-exists-with-different-credential': 'social_other_provider',
})[error?.code] || null;

/** The readable part of a JWT (claims), or null when it is not one. */
export const decodeJwtPayload = (token) => {
  try {
    const part = String(token).split('.')[1];
    const json = decodeURIComponent(atob(part.replace(/-/g, '+').replace(/_/g, '/')).split('').map((c) => `%${c.charCodeAt(0).toString(16).padStart(2, '0')}`).join(''));
    return JSON.parse(json);
  } catch {
    return null;
  }
};

/** Opens the Google or Apple window and resolves everything Firebase knows about the signed-in user. */
export async function signInWithProvider(name) {
  const provider = name === 'apple' ? new OAuthProvider('apple.com') : new GoogleAuthProvider();
  if (name === 'apple') {
    provider.addScope('email');
    provider.addScope('name');
  }
  const { user, providerId } = await signInWithPopup(firebaseAuth(), provider);
  const idToken = await user.getIdToken();
  return {
    idToken,
    provider: providerId || (name === 'apple' ? 'apple.com' : 'google.com'),
    uid: user.uid,
    name: user.displayName || '',
    email: user.email || '',
    emailVerified: Boolean(user.emailVerified),
    photo: user.photoURL || '',
    phone: user.phoneNumber || '',
    providerData: (user.providerData || []).map(({ providerId: id, uid, displayName, email, photoURL }) => ({ providerId: id, uid, displayName, email, photoURL })),
    claims: decodeJwtPayload(idToken),
  };
}
