import 'server-only';
import { unstable_cache } from 'next/cache';
import { ebayCatalog } from './ebay-catalog.mjs';
import { buildPublicGiftSeed } from './public-gift-seed.mjs';
import { catalogLifetime } from './ebay-search-cache.mjs';

let pending;
const cachedSeed = unstable_cache(() => {
  // Deduplicate concurrent cold page requests within each server instance.
  if (!pending) pending = buildPublicGiftSeed({ load: input => ebayCatalog('search', input) })
    .finally(() => { pending = null; });
  return pending;
}, ['public-gift-finder-default-v1'], { revalidate: 120 });

export async function getPublicGiftSeed() {
  try {
    const seed = await cachedSeed();
    // Next may return a stale entry while refreshing: never extend retailer expiry.
    return catalogLifetime(seed) > 5000 ? seed : null;
  } catch { return null; }
}
