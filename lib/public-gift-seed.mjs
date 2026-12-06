import { emptyGiftPreferences, cleanGiftPreferences } from './gift-preferences.mjs';
import { giftInspirationPlan, isInspirationProduct, mergeInspiration } from './gift-inspiration.mjs';
import { catalogLifetime } from './ebay-search-cache.mjs';

// A single public default. Never pass a request, account, recipient or profile here.
export async function buildPublicGiftSeed({ load, now = Date.now, budgetMs = 1500 } = {}) {
  const preferences = emptyGiftPreferences(), plan = giftInspirationPlan(preferences);
  const results = Array(plan.length).fill(null);
  let next = 0, stopped = false, timer;
  const workers = Promise.all(Array.from({ length: 2 }, async () => {
    while (!stopped && next < plan.length) {
      const i = next++, family = plan[i];
      try {
        const data = await load({ q: family.q, max: 0, sort: 'recommended', page: 1, country: 'US' });
        if (!stopped && data?.status === 'ready') results[i] = {
          ...data, items: data.items.filter(p => isInspirationProduct(family.id, p.title, preferences)),
        };
      } catch { /* The guide remains usable when a provider is slow or unavailable. */ }
    }
  }));
  try {
    await Promise.race([workers, new Promise(resolve => { timer = setTimeout(resolve, budgetMs); })]);
  } finally { stopped = true; clearTimeout(timer); }
  const data = mergeInspiration(results, { now: now() });
  return data.items.length && catalogLifetime(data, now()) > 5000 ? data : null;
}

export function publicSeedFits({ target, preferences, max = 0, sort = 'recommended', page = 1, query = '' }) {
  const p = cleanGiftPreferences(preferences), defaults = emptyGiftPreferences();
  return !target && !query && !max && sort === 'recommended' && page === 1 &&
    p.country === defaults.country && p.gender === defaults.gender &&
    p.age === defaults.age && !p.interests.length;
}

// A background revalidation must not erase still-valid suggestions with an error.
export function preserveFreshCatalog(previous, next, key, now = Date.now()) {
  return next.status !== 'ready' && previous?.key === key && catalogLifetime(previous, now)
    ? previous : { ...next, key };
}
