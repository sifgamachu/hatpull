import test from 'node:test';
import assert from 'node:assert/strict';
import { amazonGiftHref, amazonLinkKind, resolveAmazonGift } from '../lib/amazon-links.mjs';
import { giftFromInput } from '../lib/gift-intake.mjs';

test('pasted Amazon gifts retain the product, seller and variant through saving and buying', () => {
  const wish = giftFromInput('My blue mug https://www.amazon.com/Blue-Mug/dp/B000000001?th=1&psc=1&m=seller&tag=someone-20&ref_=noise', 'gift');
  assert.equal(wish.t, 'My blue mug');
  const saved = new URL(wish.u), outbound = new URL(amazonGiftHref(wish.u));
  assert.equal(saved.pathname, '/Blue-Mug/dp/B000000001');
  assert.equal(saved.searchParams.has('tag'), false);
  for (const key of ['th','psc','m']) assert.equal(outbound.searchParams.get(key), saved.searchParams.get(key));
  assert.equal(outbound.searchParams.get('tag'), 'hatpull-20');
  assert.equal(outbound.searchParams.has('ref_'), false);
  assert.equal(new URL(amazonGiftHref('https://amazon.co.uk/dp/B000000001')).searchParams.has('tag'), false);
});

test('short-link resolution adds attribution only after reaching a verified Amazon destination', async () => {
  const calls=[];
  const target=await resolveAmazonGift('https://a.co/d/example', { fetcher:async (url,options)=>{
    calls.push({url,options});
    return new Response(null,{status:302,headers:{location:'https://www.amazon.com/dp/B000000001?th=1&tag=other-20'}});
  }});
  assert.equal(new URL(target).searchParams.get('tag'),'hatpull-20');
  assert.equal(new URL(target).searchParams.get('th'),'1');
  assert.equal(calls.length,1);
  assert.equal(calls[0].options.redirect,'manual');
  assert.equal(calls[0].options.credentials,'omit');
  assert.equal(amazonGiftHref('https://a.co/d/example'),'/go/amazon?url=https%3A%2F%2Fa.co%2Fd%2Fexample');
});

test('short links cannot fetch private addresses, spoofed hosts, unsafe protocols or credentials', async () => {
  const bad=['http://127.0.0.1/admin','https://169.254.169.254/','https://amazon.com.evil.example/','https://amazon.evil/','https://evil.amazon.com/','https://amazon.com:8443/','https://user:pass@amazon.com/','javascript:alert(1)'];
  for (const url of bad) {
    assert.equal(amazonLinkKind(url),null);
    let count=0;
    await assert.rejects(resolveAmazonGift('https://a.co/d/test',{fetcher:async()=>{count++;return new Response(null,{status:302,headers:{location:url}});}}));
    assert.equal(count,1);
  }
  let calls=0;
  await assert.rejects(resolveAmazonGift('https://example.com/',{fetcher:async()=>{calls++;}}));
  assert.equal(calls,0);
  await assert.rejects(resolveAmazonGift('https://a.co/loop',{fetcher:async()=>{calls++;return new Response(null,{status:302,headers:{location:'/loop'}});}}));
  assert.equal(calls,4);
  await assert.rejects(resolveAmazonGift('https://a.co/broken',{fetcher:async()=>new Response(null,{status:200})}));
});
