import { siteNameFor } from './siteIdentity.js';
import { siteStatusCopy } from './siteStatus.js';

const escapeHtml = (value) => String(value ?? '').replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]);

/** The whole page the server sends while the site is closed: no script, no link into the site; it looks again by itself every minute. */
export const closedPageHtml = (settings) => {
  const ar = siteStatusCopy(settings, 'ar');
  const en = siteStatusCopy(settings, 'en');
  const color = /^#[0-9a-f]{6}$/i.test(settings?.primary_color || '') ? settings.primary_color : '#267b00';
  return `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<meta name="robots" content="noindex, nofollow">
<meta http-equiv="refresh" content="60">
<title>${escapeHtml(ar.title)} | ${escapeHtml(siteNameFor(settings, 'ar'))}</title>
<style>
body{margin:0;min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px 16px;box-sizing:border-box;background:#f5f6f8;color:#111827;font-family:'IBM Plex Sans Arabic',system-ui,sans-serif;text-align:center}
main{width:100%;max-width:520px;padding:40px 28px;box-sizing:border-box;border-radius:24px;background:#fff;border-top:5px solid ${color}}
img{max-width:180px;max-height:64px;margin-bottom:20px}
h1{margin:0 0 10px;font-size:1.6rem}h2{margin:0 0 8px;font-size:1.1rem}
p{margin:0;color:#4b5563;line-height:1.8}
section+section{margin-top:28px;padding-top:24px;border-top:1px solid #e5e7eb}
</style>
</head>
<body>
<main>
<img src="/brand/jabel-logo.png" alt="">
<section><h1>${escapeHtml(ar.title)}</h1><p>${escapeHtml(ar.message)}</p></section>
<section lang="en" dir="ltr"><h2>${escapeHtml(en.title)}</h2><p>${escapeHtml(en.message)}</p></section>
</main>
</body>
</html>`;
};
