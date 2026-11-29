import test from 'node:test';
import assert from 'node:assert/strict';
import { amazonRedirectResponse } from '../lib/amazon-redirect.mjs';
import { amazonGiftHref } from '../lib/amazon-links.mjs';
import { giftFromInput } from '../lib/gift-intake.mjs';
import { createColdSearchLimiter } from '../lib/catalog-pressure.mjs';

const request = url => new Request(`https://hatpull.com/go/amazon?url=${encodeURIComponent(url)}`);
const original = 'https://a.co/d/fictional?variant=blue';

test('successful short-link expansion keeps the product variant and Hatpull attribution', async () => {
  const response = await amazonRedirectResponse(request(original), { fetcher: async () => new Response(null, { status:302, headers:{location:'https://www.amazon.com/dp/B000000001?th=1&m=seller&tag=other-20'} }) });
  const destination = new URL(response.headers.get('location'));
  assert.equal(response.status,302);
  assert.equal(destination.pathname,'/dp/B000000001');
  assert.equal(destination.searchParams.get('tag'),'hatpull-20');
  assert.equal(destination.searchParams.get('m'),'seller');
  assert.equal(destination.searchParams.get('th'),'1');
  assert.equal(response.headers.get('cache-control'),'no-store');
  assert.equal(response.headers.get('referrer-policy'),'no-referrer');
});

test('blocked HEAD, robot pages, rate limits and retailer errors fall back to the original Amazon link', async () => {
  for (const host of ['a.co','amzn.to','amzn.eu','amzn.asia']) {
    const url = `https://${host}/d/fictional?variant=blue`;
    for (const status of [200,301,302,403,404,405,410,429,500,503]) {
      let calls = 0;
      const response = await amazonRedirectResponse(request(url), { fetcher: async () => { calls++; return new Response(null, {status}); } });
      assert.equal(response.status,302,`${host}: ${status}`);
      assert.equal(response.headers.get('location'),url);
      assert.equal(calls,1,'no retry burst');
      assert.equal(await response.text(),'');
    }
  }
});

test('network failures and stalled fetches fall back, with an enforced total deadline', async () => {
  const failed = await amazonRedirectResponse(request(original), { fetcher: async () => { throw Error('connection reset'); } });
  assert.equal(failed.headers.get('location'),original);
  let signal;
  const started = Date.now();
  const stalled = await amazonRedirectResponse(request(original), { timeoutMs:15, fetcher: async (_, options) => { signal=options.signal; return new Promise(() => {}); } });
  assert.equal(stalled.status,302);
  assert.equal(stalled.headers.get('location'),original);
  assert.equal(signal.aborted,true);
  assert.ok(Date.now()-started<1000);
});

test('busy Hatpull lookup admission never blocks shopping or makes extra upstream requests', async () => {
  const admit = createColdSearchLimiter({limit:2});
  let calls = 0;
  const responses = await Promise.all(Array.from({length:100},()=>amazonRedirectResponse(request(original), {admit, fetcher:async()=>{calls++; return new Response(null,{status:429});}})));
  assert.equal(calls,2);
  assert.ok(responses.every(response=>response.status===302&&response.headers.get('location')===original));
});

test('invalid input gets accessible recovery actions without fetching or reflecting the URL', async () => {
  for (const input of ['', 'javascript:alert(1)', 'https://amazon.com.evil.test/', 'https://127.0.0.1/', 'https://user:secret@a.co/d/x', 'https://a.co:8443/d/x', 'https://evil.test/<script>alert(1)</script>', `https://a.co/${'x'.repeat(2050)}`]) {
    let calls=0;
    const response=await amazonRedirectResponse(request(input),{fetcher:async()=>{calls++;}});
    assert.equal(response.status,400);
    assert.equal(calls,0);
    assert.equal(response.headers.get('location'),null);
    const body=await response.text();
    assert.match(body, /name="viewport"/);
    assert.match(body, /href="\/wish-lists"/);
    assert.match(body, /href="\/gift-finder"/);
    assert.doesNotMatch(body, /<script|secret@|evil\.test/);
  }
});

test('observed hostile redirects cannot escape the allowlist through the fallback', async () => {
  for (const location of ['http://www.amazon.com/dp/B000000001','https://127.0.0.1/','https://evil.test/','https://www.amazon.com.evil.test/','https://user:pass@amazon.com/','https://amazon.com:8443/','https://[','javascript:alert(1)']) {
    let calls=0;
    const response=await amazonRedirectResponse(request(original),{fetcher:async()=>{calls++;return new Response(null,{status:302,headers:{location}});}});
    assert.equal(calls,1);
    assert.equal(response.status,400,location);
    assert.equal(response.headers.get('location'),null);
  }
});

test('relative redirects resolve safely and loops have bounded work',async()=>{
  let calls=0;
  const resolved=await amazonRedirectResponse(request(original),{fetcher:async()=>new Response(null,{status:302,headers:{location:++calls===1?'/d/second':'https://www.amazon.com/dp/B000000001'}})});
  assert.equal(calls,2);
  assert.equal(resolved.headers.get('location'),'https://www.amazon.com/dp/B000000001?tag=hatpull-20');
  calls=0;
  const loop=await amazonRedirectResponse(request(original),{fetcher:async()=>{calls++;return new Response(null,{status:302,headers:{location:'/loop'}});}});
  assert.equal(calls,4);
  assert.equal(loop.headers.get('location'),original);
});

test('full Amazon product links never depend on lookup admission or network resolution',async()=>{
  const response=await amazonRedirectResponse(request('http://www.amazon.com/dp/B000000001?th=1&tag=other-20'),{admit:()=>{throw Error('must not limit direct links');},fetcher:async()=>{throw Error('must not fetch direct links');}});
  assert.equal(response.status,302);
  assert.equal(response.headers.get('location'),'https://www.amazon.com/dp/B000000001?th=1&tag=hatpull-20');
});

test('saved owner and guest gift actions recover without editing the wish or requiring private tokens',async()=>{
  const wish=giftFromInput('Blue coffee mug '+original,'fictional');
  const before=JSON.stringify(wish);
  for(const role of ['organizer','guest']){
    const href=amazonGiftHref(wish.u);
    assert.equal(new URL(href,'https://hatpull.com').searchParams.size,1);
    const response=await amazonRedirectResponse(new Request(new URL(href,'https://hatpull.com')),{fetcher:async()=>new Response(null,{status:403})});
    assert.equal(response.headers.get('location'),wish.u,role);
    assert.equal(JSON.stringify(wish),before);
  }
});
