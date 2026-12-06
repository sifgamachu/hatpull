import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import vm from 'node:vm';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
const require = createRequire(import.meta.url);
const { transform } = require('next/dist/build/swc');
const modules = {};
for (const name of ['gifts.mjs','ebay-products.mjs','ebay-search-cache.mjs','gift-preferences.mjs','gift-delivery.mjs','gift-inspiration.mjs','public-gift-seed.mjs','core.js'])
  modules['@/lib/'+name.replace(/\.js$/,'')] = await import('../lib/'+name);
async function component(file) {
  const { code } = await transform(await readFile(new URL('../components/'+file, import.meta.url), 'utf8'), {
    filename: file, jsc: { parser: { syntax: 'ecmascript', jsx: true }, transform: { react: { runtime: 'automatic' } }, target: 'es2020' }, module: { type: 'commonjs' },
  });
  const exports = {};
  vm.runInNewContext(code, { exports, Date, URL, URLSearchParams, setTimeout, clearTimeout, require(name) {
    if (modules[name]) return modules[name];
    if (name === 'next/link') return ({ children, ...props }) => React.createElement('a', props, children);
    if (name === '@/lib/db') return { rpc() { throw Error('SSR must not request private data'); } };
    if (name === '@/lib/store') return { getG() { throw Error('SSR must not read invitation credentials'); } };
    if (name === './GiftListCart') return { useGiftListCart: () => null };
    if (name === './GiftProducts') return { ProductCard: ({ product }) => React.createElement('article', null, product.title) };
    if (['./GiftPreferences','./GiftProductPreview'].includes(name)) return () => null;
    return require(name);
  } });
  return exports.default;
}
test('actual catalog component emits seed cards before effects, but excludes them for filtered/private views', async () => {
  const Catalog = await component('EbayGiftCatalog.jsx'), now = Date.now();
  const seed = { status: 'ready', checkedAt: now, expiresAt: now+600000, items: [{ itemId: 'v1|123456789012|0', title: 'Fictional server-delivered gift', price: 20, checkedAt: now, expiresAt: now+600000 }] };
  const html = props => renderToStaticMarkup(React.createElement(Catalog, { compact: true, initialCatalog: seed, ...props }));
  assert.match(html({}), /Fictional server-delivered gift/);
  assert.doesNotMatch(html({}), /store-skeleton/);
  assert.doesNotMatch(html({ budget: 15 }), /Fictional server-delivered gift/);
  assert.doesNotMatch(html({ profile: { age: '6' } }), /Fictional server-delivered gift/);
  assert.doesNotMatch(html({ target: { gid: 'fictional', mid: 'guest' } }), /Fictional server-delivered gift/);
});
test('guide renders useful content and real shopping destinations without catalog data or JavaScript', async () => {
  const Guide = await component('GiftFinderGuide.jsx');
  const html = renderToStaticMarkup(React.createElement(Guide));
  assert.match(html, /Find something they’ll actually use/);
  assert.match(html, /amazon.com\/s\?k=/);
  assert.match(html, /p_36%3A0-2500/);
  assert.match(html, /Saving a wish never places an order/);
  assert.match(html, /href="\/my"/);
});
