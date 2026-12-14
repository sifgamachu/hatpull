import test from 'node:test';
import assert from 'node:assert/strict';
import {createSessionScope} from '../lib/safety/session-scope.mjs';
import {createConsentBroker,createTermsGuard} from '../lib/safety/consent.mjs';

test('token refresh keeps current consent; sign-out and account changes invalidate it',()=>{
  let cancelled=0;
  const session=createSessionScope(()=>cancelled++);
  const starting=session.capture();
  session.update('fictional-owner'); starting.assertCurrent();
  const owner=session.capture(); session.update('fictional-owner'); owner.assertCurrent();
  session.update(null,true); assert.throws(owner.assertCurrent,/account_changed/);
  const guest=session.capture(); session.update('fictional-guest'); assert.throws(guest.assertCurrent,/account_changed/);
  assert.equal(cancelled,2);
});

test('a cancelled prompt cannot accept a later account prompt',async()=>{
  const broker=createConsentBroker(); let current;
  const unregister=broker.register(value=>{current=value;});
  const old=broker.request(), stale=current;
  const queued=broker.request(); broker.cancel();
  assert.equal(await old,false); assert.equal(await queued,false); assert.equal(current,null);
  const fresh=broker.request(), active=current;
  stale.finish(true); assert.equal(current,active);
  active.finish(false); assert.equal(await fresh,false); unregister();
});

test('account switching while consent is open never accepts terms for another person',async()=>{
  const broker=createConsentBroker(); let current; let accepted=0;
  const unregister=broker.register(value=>{current=value;});
  const session=createSessionScope(()=>broker.cancel()); session.update('fictional-owner');
  const guard=createTermsGuard({capture:session.capture,rpc:async name=>{
    if(name==='hp_ugc_terms_status')return {version:'2026-12-01',accepted:false};
    accepted++; return {};
  },prompt:broker.request});
  const operation=guard(); const rejected=assert.rejects(operation,/terms_cancelled|account_changed/);
  await new Promise(resolve=>setImmediate(resolve)); const stale=current;
  session.update('fictional-other'); stale.finish(true); await rejected;
  assert.equal(accepted,0); unregister();
});
