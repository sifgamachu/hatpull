import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import {pathToFileURL} from 'node:url';

const require = createRequire(import.meta.url);
const {NextRequest} = require('next/server');
// Node ESM needs a fully resolved extension; execute the actual middleware with
// Next's real request/response classes, changing only that import specifier.
const source = (await readFile(new URL('../middleware.js',import.meta.url),'utf8'))
  .replace('"next/server"',JSON.stringify(pathToFileURL(require.resolve('next/server')).href));
const {middleware} = await import(`data:text/javascript;base64,${Buffer.from(source).toString('base64')}`);
const route = (host,path) => middleware(new NextRequest(`https://${host}${path}`,{headers:{host}}));
const revealAssets = ['/reveal/hat.png','/reveal/hatpull-drumroll.wav','/reveal/hatpull-reveal.wav'];

test('the picker serves exactly the shared reveal assets on its own origin',()=>{
  for(const asset of revealAssets){
    const response=route('onlinenamepickertool.com',`${asset}?v=qa`);
    assert.equal(response.status,200,asset);
    assert.equal(response.headers.get('x-middleware-next'),'1',asset);
    assert.equal(response.headers.get('location'),null,`${asset} must not redirect across the CSP origin boundary`);
  }
});
test('the reveal asset exception does not expose neighboring routes on the picker',()=>{
  for(const path of ['/reveal/other.wav','/reveal/private/hatpull-drumroll.wav','/reveal/hat.png/extra','/reveal/Hat.png','/g/fictional']){
    const response=route('onlinenamepickertool.com',`${path}?view=qa`);
    assert.equal(response.status,308);
    assert.equal(response.headers.get('location'),`https://hatpull.com${path}?view=qa`);
  }
});
test('shared assets retain www and legacy domain canonical redirects',()=>{
  for(const asset of revealAssets){
    const www=route('www.onlinenamepickertool.com',`${asset}?v=qa`);
    assert.equal(www.status,308);assert.equal(www.headers.get('location'),`https://onlinenamepickertool.com${asset}?v=qa`);
    const legacy=route('secretsantageneratorapp.com',`${asset}?v=qa`);
    assert.equal(legacy.status,308);assert.equal(legacy.headers.get('location'),`https://hatpull.com${asset}?v=qa&__hatpull_moved=1`);
    const santa=route('hatpull.com',asset);
    assert.equal(santa.headers.get('x-middleware-next'),'1');assert.equal(santa.headers.get('location'),null);
  }
});
test('picker and Secret Santa page routes keep their existing canonical destinations',()=>{
  assert.equal(route('onlinenamepickertool.com','/').headers.get('x-middleware-next'),'1');
  assert.equal(route('hatpull.com','/').headers.get('x-middleware-rewrite'),'https://hatpull.com/secret-santa-generator');
  assert.equal(route('hatpull.com','/name-picker?from=qa').headers.get('location'),'https://onlinenamepickertool.com/?from=qa');
  assert.equal(route('hatpull.com','/random-name-picker-guide').headers.get('location'),'https://onlinenamepickertool.com/random-name-picker-guide');
  assert.equal(route('onlinenamepickertool.com','/gift-finder?from=qa').headers.get('location'),'https://hatpull.com/gift-finder?from=qa');
});
