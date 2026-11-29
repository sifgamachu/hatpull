import { safeGiftUrl } from './gifts.mjs';

const marketplaces = new Set(['amazon.com','amazon.co.uk','amazon.ca','amazon.de','amazon.fr','amazon.it','amazon.es','amazon.com.au','amazon.co.jp','amazon.in','amazon.com.br','amazon.com.mx','amazon.nl','amazon.se','amazon.pl','amazon.com.be','amazon.ie','amazon.sg','amazon.ae','amazon.sa','amazon.com.tr','amazon.eg','amazon.co.za']);
const shortHosts = new Set(['a.co','amzn.to','amzn.eu','amzn.asia']);
export function amazonLinkKind(value) {
  try {
    const u = new URL(value);
    if (!['https:','http:'].includes(u.protocol) || u.username || u.password || u.port) return null;
    if (shortHosts.has(u.hostname)) return 'short';
    return marketplaces.has(u.hostname.replace(/^(www\.|m\.|smile\.)/, '')) ? 'store' : null;
  } catch { return null; }
}
export function cleanAmazonProductLink(value) {
  const safe = safeGiftUrl(value);
  if (!safe || !amazonLinkKind(safe)) return safe;
  const u = new URL(safe);
  u.protocol = 'https:';
  for (const key of [...u.searchParams.keys()]) {
    if (/^(tag$|ascsubtag$|linkCode$|linkId$|ref_|ref$|pd_rd_|pf_rd_|sprefix$|crid$|qid$|sr$|keywords$|dib|utm_)/.test(key)) u.searchParams.delete(key);
  }
  u.hash = '';
  return u.href;
}
export function amazonGiftHref(value, tag = 'hatpull-20') {
  const kind = amazonLinkKind(value);
  if (!kind) return safeGiftUrl(value);
  if (kind === 'short') return `/go/amazon?url=${encodeURIComponent(cleanAmazonProductLink(value))}`;
  const u = new URL(cleanAmazonProductLink(value));
  if (u.hostname.replace(/^(www\.|m\.|smile\.)/, '') === 'amazon.com') u.searchParams.set('tag', tag || 'hatpull-20');
  return u.href;
}

// Resolve only retailer-owned short links. Validate every hop before fetching;
// never follow arbitrary user URLs or forward cookies/authentication headers.
export const AMAZON_LINK_TIMEOUT_MS = 1500;
export async function resolveAmazonGift(value, { fetcher = fetch, tag = 'hatpull-20', timeoutMs = AMAZON_LINK_TIMEOUT_MS } = {}) {
  if (typeof value !== 'string' || value.length > 2048 || amazonLinkKind(value) !== 'short') throw new Error('invalid_amazon_link');
  const controller = new AbortController();
  let timer;
  const deadline = new Promise((_, reject) => {
    timer = setTimeout(() => { reject(new Error('amazon_lookup_timeout')); controller.abort(); }, timeoutMs);
  });
  async function expand() {
    let current = new URL(cleanAmazonProductLink(value));
    for (let hop = 0; hop < 4; hop++) {
      if (controller.signal.aborted) throw new Error('amazon_lookup_timeout');
      if (amazonLinkKind(current.href) === 'store') return amazonGiftHref(current.href, tag);
      const response = await fetcher(current.href, { method: 'HEAD', redirect: 'manual', credentials: 'omit', cache: 'no-store', signal: controller.signal });
      const location = response.headers.get('location');
      if (![301,302,303,307,308].includes(response.status) || !location) throw new Error('unresolved_amazon_link');
      try { current = new URL(location, current); } catch { throw new Error('invalid_amazon_destination'); }
      if (current.protocol !== 'https:' || !amazonLinkKind(current.href)) throw new Error('invalid_amazon_destination');
    }
    if (amazonLinkKind(current.href) === 'store') return amazonGiftHref(current.href, tag);
    throw new Error('unresolved_amazon_link');
  }
  try { return await Promise.race([expand(), deadline]); }
  finally { clearTimeout(timer); controller.abort(); }
}
