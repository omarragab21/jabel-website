// "Continue with Apple" is shown only to people on Apple devices:
//  - any browser on an iPhone / iPad / iPod (they all run on Safari's engine), or
//  - Safari itself on a Mac.
// Chrome, Firefox, Edge, Opera… on Windows / Android / Mac do not see it.

export function isIosDevice(nav = typeof navigator !== 'undefined' ? navigator : null) {
  if (!nav) return false;
  const ua = nav.userAgent || '';
  if (/iPhone|iPad|iPod/i.test(ua)) return true;
  // iPadOS 13+ pretends to be a Mac; the touch screen gives it away.
  return /Macintosh/i.test(ua) && (nav.maxTouchPoints || 0) > 1;
}

export function isSafariBrowser(nav = typeof navigator !== 'undefined' ? navigator : null) {
  if (!nav) return false;
  const ua = nav.userAgent || '';
  if (!/Safari\//i.test(ua)) return false;
  // Chrome, Chromium, Edge, Opera, Firefox, Android browsers all contain "Safari/" too.
  return !/Chrome|Chromium|CriOS|Edg|EdgiOS|OPR|OPiOS|FxiOS|Firefox|Android|SamsungBrowser|UCBrowser/i.test(ua);
}

export function canShowAppleSignIn(nav) {
  return isIosDevice(nav) || isSafariBrowser(nav);
}
