import { shallowRef } from 'vue';

// Admin-managed links (sliders, banners) can be a full URL or a site path.
// `router-link` turns "https://…" into "/https://…", so classify them first.
const UNSAFE_SCHEME = /^(javascript|data|vbscript|file|blob):/i;
const stripControlCharacters = (value) => [...String(value)].filter((char) => {
  const code = char.charCodeAt(0);
  return code > 31 && code !== 127;
}).join('');

const isGenericSearchDestination = (value) => {
  try {
    const url = new URL(value);
    return /(?:^|\.)google\.[a-z.]+$/i.test(url.hostname);
  } catch {
    return false;
  }
};

// The store's own public addresses: a link the dashboard saved with one of them is a page of this site.
const SITE_HOSTS = [
  'jabel-website.vercel.app',
  'site-staging-jabel.be-kite.com',
  'tijara-plus-demo-website.be-kite.com',
  'demo-tijara.be-kite.com',
];
// Plus the store's address saved in the dashboard (Settings > Site preview), so a new domain needs no code change.
const savedHost = shallowRef('');
export const setSiteAddress = (address) => {
  try { savedHost.value = new URL(String(address || '').trim()).host; } catch { savedHost.value = ''; }
};

const siteHosts = () => [...SITE_HOSTS, savedHost.value, (typeof window !== 'undefined' && window.location?.host) || ''].filter(Boolean);

// "https://<the store>/product/5?x=1" -> "/product/5?x=1"; null for any other site.
const ownPath = (href) => {
  try {
    const url = new URL(href);
    return siteHosts().includes(url.host) ? `${url.pathname}${url.search}${url.hash}` : null;
  } catch {
    return null;
  }
};

const fullAddress = (href, fallback) => {
  if (isGenericSearchDestination(href)) return { external: false, href: fallback };
  const path = ownPath(href);
  return path === null ? { external: true, href } : { external: false, href: path };
};

export const resolveLink = (value, fallback = '/products') => {
  let raw = stripControlCharacters(value ?? '').trim();
  const schemeProbe = raw.replace(/\s+/g, '');
  if (!raw || UNSAFE_SCHEME.test(schemeProbe)) return { external: false, href: fallback };

  // Undo the "/https://…" that a router-link already produced.
  if (/^\/https?:\/\//i.test(raw)) raw = raw.slice(1);

  if (/^https?:\/\//i.test(raw)) return fullAddress(raw, fallback);
  if (raw.startsWith('//')) return fullAddress(`https:${raw}`, fallback);
  if (/^www\./i.test(raw)) return fullAddress(`https://${raw}`, fallback);
  const safePath = raw.replace(/^[\\/]+/, '');
  return { external: false, href: `/${safePath}` };
};

export const openExternal = (href) => {
  if (typeof window === 'undefined') return;
  const resolved = resolveLink(href, '');
  if (!resolved.href) return;
  const win = window.open(resolved.href, '_blank', 'noopener,noreferrer');
  if (win) win.opener = null;
};
