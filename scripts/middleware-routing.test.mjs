import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';

const require = createRequire(import.meta.url);
const {NextRequest} = require('next/server');
const source = (await readFile(new URL('../middleware.js',import.meta.url),'utf8'))
  .replace('"next/server"',JSON.stringify(pathToFileURL(require.resolve('next/server')).href));
const {middleware} = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
const route = (host,path) => middleware(new NextRequest(`https://${host}${path}`,{headers:{host}}));
const picker = 'onlinenamepickertool.com';
const santa = 'hatpull.com';

test('old picker and www routes move to matching Hatpull pages with query preservation',()=>{
  for(const host of [picker,`www.${picker}`]) {
    for(const [path,target] of [['/','/name-picker'],['/name-picker','/name-picker'],['/random-name-picker-guide','/random-name-picker-guide'],['/network-access','/network-access'],['/gift-finder','/gift-finder'],['/g/fictional/w/fictional','/g/fictional/w/fictional']]) {
      const res=route(host,`${path}?from=qa&next=%2Fmy`);
      assert.equal(res.status,308);
      const expected=new URL(`https://${santa}${target}?from=qa&next=%2Fmy`);
      if(['/name-picker','/random-name-picker-guide'].includes(target)) expected.searchParams.set('__hatpull_moved','1');
      assert.equal(res.headers.get('location'),expected.href);
      // The fresh destination must not send the browser back to the old site.
      const next=route(santa,expected.pathname+expected.search);
      assert.equal(next.headers.get('location'),null);
    }
  }
});
test('Hatpull serves the picker, guide, and reveal assets without cross-origin redirects',()=>{
  for(const path of ['/name-picker','/random-name-picker-guide','/reveal/hat.png','/reveal/hatpull-drumroll.wav','/reveal/hatpull-reveal.wav']) {
    const r=route(santa,path);
    assert.equal(r.status,200);assert.equal(r.headers.get('x-middleware-next'),'1');
  }
  assert.equal(route(santa,'/').headers.get('x-middleware-rewrite'),'https://hatpull.com/secret-santa-generator');
});
test('only the exact old-origin recovery page stays available and never alters storage',async()=>{
  assert.equal(route(picker,'/recover-picker-list').headers.get('x-middleware-next'),'1');
  assert.equal(route(`www.${picker}`,'/recover-picker-list').headers.get('location'),'https://onlinenamepickertool.com/recover-picker-list');
  assert.equal(route(picker,'/recover-picker-list/other').status,308);
  const page=await readFile(new URL('../app/recover-picker-list/page.js',import.meta.url),'utf8');
  assert.match(page,/index: false, follow: false/);
  const client=await readFile(new URL('../components/PickerListRecovery.jsx',import.meta.url),'utf8');
  assert.doesNotMatch(client,/localStorage\.(setItem|removeItem|clear)\(/);
  assert.doesNotMatch(client,/fetch\(|postMessage\(|dangerouslySetInnerHTML/);
});
test('legacy invitations, auth paths, and queries retain their destination',()=>{
  for(const path of ['/g/fictional/w/fictional?invite=fictional','/join/fictional?next=%2Fmy','/auth/callback?code=fictional']) {
    const expected=new URL(`https://${santa}${path}`);expected.searchParams.set('__hatpull_moved','1');
    assert.equal(route('secretsantageneratorapp.com',path).headers.get('location'),expected.href);
  }
  for(const path of ['/.well-known/apple-app-site-association','/.well-known/assetlinks.json'])
    assert.equal(route(santa,path).headers.get('x-middleware-next'),'1');
});
