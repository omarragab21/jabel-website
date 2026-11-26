// The body sent to POST /v1/auth/social-login after a Google / Apple sign-in:
//   { id_token, provider: 'google' | 'apple', provider_id, email, name }
// id_token is the Firebase ID token (the server checks it); the other fields are the user's identity.
// provider_id is the user's id at Google / Apple (Firebase providerData uid), falling back to the Firebase uid.
// Apple may hide the email or the name, so those two can be empty strings.

const FIREBASE_PROVIDER_IDS = { google: 'google.com', apple: 'apple.com' };

export const buildSocialLoginPayload = (provider, info = {}) => {
  const name = provider === 'apple' ? 'apple' : 'google';
  const entry = (info.providerData || []).find((item) => item?.providerId === FIREBASE_PROVIDER_IDS[name]);
  return {
    id_token: String(info.idToken || ''),
    provider: name,
    provider_id: String(entry?.uid || info.uid || ''),
    email: String(info.email || entry?.email || '').trim(),
    name: String(info.name || entry?.displayName || '').trim(),
  };
};
