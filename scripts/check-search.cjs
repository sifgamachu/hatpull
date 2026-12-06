const assert = require('node:assert/strict');
const base = process.env.SEARCH_CHECK_BASE || 'http://localhost:3017';
const santa = 'hatpull.com', picker = 'onlinenamepickertool.com';
async function get(host, path) {
  const url = base === 'live' ? `https://${host}${path}` : `${base}${path}`;
  return new Promise((resolve,reject)=>{
    const transport=require(url.startsWith('https:')?'node:https':'node:http');
    const req=transport.get(url,{headers:{host},timeout:20000},res=>{let body='';res.setEncoding('utf8');res.on('data',c=>body+=c);res.on('end',()=>resolve({status:res.statusCode,headers:res.headers,body}));});
    req.on('error',reject);req.on('timeout',()=>req.destroy(new Error(`Timeout: ${host}${path}`)));
  });
}
async function redirect(host,path,expected) {
  const r=await get(host,path); assert.ok([301,308].includes(r.status),`${host}${path}: ${r.status}`);
  const target=new URL(r.headers.location,`https://${host}`);
  // The hosting platform may normalize www before middleware sees the apex.
  if(target.href!==expected && host.startsWith('www.') && target.hostname===host.replace(/^www\./,''))return redirect(target.hostname,target.pathname+target.search,expected);
  assert.equal(target.href,expected,`${host}${path}`);
}
(async () => {
  for (const host of ['secretsantageneratorapp.com','www.secretsantageneratorapp.com','www.hatpull.com']) {
    for (const path of ['/', '/gift-finder?from=legacy', '/g/fictional/w/fictional?invite=fictional', '/auth/callback?next=%2Fmy', '/robots.txt', '/sitemap.xml']) {
      const expected=new URL('https://'+santa+path);
      if(host!=='www.hatpull.com')expected.searchParams.set('__hatpull_moved','1');
      await redirect(host,path,expected.href);
    }
  }
  for(const host of [picker,`www.${picker}`]) {
    for(const [path,dest] of [['/','/name-picker'],['/name-picker','/name-picker'],['/random-name-picker-guide','/random-name-picker-guide'],['/network-access','/network-access'],['/gift-finder','/gift-finder'],['/sitemap.xml','/sitemap.xml']]) {
      const expected=new URL(`https://${santa}${dest}?source=qa`);
      if(['/name-picker','/random-name-picker-guide'].includes(dest))expected.searchParams.set('__hatpull_moved','1');
      await redirect(host,`${path}?source=qa`,expected.href);
    }
  }
  console.log('Legacy redirects preserve corresponding pages and query strings');
  for(const path of ['/','/name-picker','/random-name-picker-guide','/app']) {
    const r=await get(santa,path);assert.equal(r.status,200,path);
    const canonical=`https://${santa}${path==='/'?'':path}`;
    assert.ok(r.body.includes(`rel="canonical" href="${canonical}"`)||r.body.includes(`rel="canonical" href="${canonical}/"`),path);
    assert.ok(r.body.includes('href="/icons/hatpull-192.png"'),path);
    assert.ok(r.body.includes('href="https://hatpull.com/name-picker"'),path);
    assert.ok(!r.body.includes('href="https://onlinenamepickertool.com/"'),path);
    const graphs=[...r.body.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap(m=>JSON.parse(m[1])['@graph']||[]);
    if(path!=='/app')assert.ok(graphs.some(x=>x['@type']==='WebSite'&&x.name==='Hatpull'&&x.url==='https://hatpull.com/'));
    if(path==='/name-picker')assert.ok(graphs.some(x=>x['@type']==='WebApplication'&&x.url==='https://hatpull.com/name-picker'));
  }
  for(const path of ['/name-picker?__hatpull_moved=1','/random-name-picker-guide?__hatpull_moved=1'])assert.equal((await get(santa,path)).status,200,path);
  const robots=await get(santa,'/robots.txt');assert.equal(robots.status,200);
  for(const s of ['Allow: /','Disallow: /g/','Disallow: /account','https://hatpull.com/sitemap.xml'])assert.ok(robots.body.includes(s),s);
  const xml=await get(santa,'/sitemap.xml'),txt=await get(santa,'/sitemap.txt');
  assert.equal(xml.status,200);assert.equal(txt.status,200);
  const urls=[...xml.body.matchAll(/<loc>(.*?)<\/loc>/g)].map(m=>m[1]);
  assert.deepEqual(urls,txt.body.trim().split('\n'));
  assert.equal(new Set(urls).size,urls.length);
  for(const path of ['/name-picker','/random-name-picker-guide'])assert.ok(urls.includes(`https://${santa}${path}`));
  assert.ok(!urls.some(u=>u.includes('/recover-picker-list')||new URL(u).hostname!==santa));
  console.log(`Canonical metadata, identical XML/text sitemaps (${urls.length} URLs), and crawler exclusions pass`);
  const recovery=await get(picker,'/recover-picker-list');assert.equal(recovery.status,200);
  assert.match(recovery.body,/<meta name="robots" content="noindex, nofollow"/);
  assert.match(recovery.body,/Your saved name-picker list/);
  for(const path of ['/reveal/hat.png','/reveal/hatpull-drumroll.wav','/reveal/hatpull-reveal.wav','/icons/hatpull-192.png','/.well-known/apple-app-site-association','/.well-known/assetlinks.json']) {
    const r=await get(santa,path);assert.equal(r.status,200,path);assert.equal(r.headers.location,undefined);
  }
  const legacyHealth=await get('secretsantageneratorapp.com','/api/health');
  assert.equal(legacyHealth.status,200);assert.equal(legacyHealth.headers.location,undefined);
  console.log('Saved-list recovery, same-origin media, native association files, and legacy API pass');
})().catch(e=>{console.error(e);process.exitCode=1});
