import test from 'node:test';
import assert from 'node:assert/strict';
import { buildPublicGiftSeed, publicSeedFits, preserveFreshCatalog } from '../lib/public-gift-seed.mjs';
import { emptyGiftPreferences } from '../lib/gift-preferences.mjs';

const at = 1800000000000;
function result(id, price = 20, expiresAt = at + 600000) {
  return { status: 'ready', checkedAt: at, expiresAt, hasMore: true, items: [{
    itemId: `v1|${123456789012 + id}|0`, title: `Useful gift ${id}`, image: 'https://i.ebayimg.com/images/g/fixture/s-l500.jpg',
    price, checkedAt: at, expiresAt, provider: 'ebay', country: 'US', url: `https://www.ebay.com/itm/${123456789012 + id}`,
  }] };
}
test('public seed uses six fixed public searches with at most two in flight', async () => {
  let running = 0, high = 0; const calls = [];
  const seed = await buildPublicGiftSeed({ now: () => at, load: async input => {
    const id = calls.length; calls.push(input); high = Math.max(high, ++running);
    await new Promise(resolve => setTimeout(resolve, 2)); running--; return result(id);
  } });
  assert.equal(calls.length, 6); assert.equal(high, 2); assert.equal(seed.items.length, 6);
  for (const call of calls) {
    assert.deepEqual(Object.keys(call).sort(), ['country', 'max', 'page', 'q', 'sort']);
    assert.equal(call.max, 0); assert.equal(call.country, 'US'); assert.equal(call.page, 1);
  }
});
test('deadline returns partial results and never starts more searches afterward', async () => {
  let calls = 0, release;
  const slow = new Promise(resolve => { release = resolve; });
  const seed = await buildPublicGiftSeed({ now: () => at, budgetMs: 15, load: async () => {
    const id = calls++; if (id === 0) return result(id); await slow; return result(id);
  } });
  assert.equal(seed.items.length, 1); assert.equal(calls, 3);
  release(); await new Promise(resolve => setTimeout(resolve, 5)); assert.equal(calls, 3);
  assert.equal(seed.items.length, 1, 'late workers cannot mutate the delivered seed');
});
test('provider errors and expired results produce no fabricated or stale listings', async () => {
  assert.equal(await buildPublicGiftSeed({ load: async () => { throw Error('offline'); } }), null);
  assert.equal(await buildPublicGiftSeed({ now: () => at, load: async () => result(1, 20, at - 1) }), null);
});
test('public seed never stands in for recipient, age, budget, country or explicit search results', () => {
  const base = { preferences: emptyGiftPreferences() };
  assert.equal(publicSeedFits(base), true);
  for (const change of [{ target: { gid: 'fictional', mid: 'guest' } }, { max: 25 }, { sort: 'low' }, { page: 2 }, { query: 'puzzle' },
    { preferences: { ...base.preferences, age: '5' } }, { preferences: { ...base.preferences, country: 'CA' } },
    { preferences: { ...base.preferences, interests: ['books'] } }, { preferences: { ...base.preferences, gender: 'women' } }])
    assert.equal(publicSeedFits({ ...base, ...change }), false);
});
test('failed revalidation retains valid results only for the same request and never beyond expiry', () => {
  const previous = { ...result(1), key: 'same' }, failed = { status: 'unavailable', items: [] };
  assert.equal(preserveFreshCatalog(previous, failed, 'same', at), previous);
  assert.equal(preserveFreshCatalog(previous, failed, 'other', at).status, 'unavailable');
  assert.equal(preserveFreshCatalog(previous, failed, 'same', at + 600001).status, 'unavailable');
});
