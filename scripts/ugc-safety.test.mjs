import test from 'node:test';
import assert from 'node:assert/strict';
import {randomUUID} from 'node:crypto';
import {testDatabase} from './test-db.mjs';
import {createConsentBroker,createTermsGuard,termsScope,safetyError} from '../lib/safety/consent.mjs';
import {reportOptions} from '../lib/safety/options.mjs';
const owner='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
test('UGC safety enforces real database boundaries with fictional guests',async t=>{
 const db=await testDatabase({acceptTerms:false});
 const q=async(sql,args=[]) => (await db.query(sql,args)).rows[0]?.result;
 try{
  await db.query('insert into auth.users(id,email_confirmed_at) values($1,now())',[owner]);
  await db.query("select set_config('test.uid',$1,false)",[owner]);
  const payload={name:'Safety QA',mode:'wish',members:[{id:'a',name:'Organizer'},{id:'b',name:'Guest'},{id:'c',name:'Other guest'}],org_mid:'a',settings:{wishVis:'all'}};
  await assert.rejects(q('select hp_create_owned_group($1::jsonb,$2) result',[JSON.stringify(payload),owner]),/terms_required/);
  await q("select hp_accept_ugc_terms('2026-12-01')");
  const g=await q('select hp_create_owned_group($1::jsonb,$2) result',[JSON.stringify(payload),owner]);
  await db.query("update hp_members set token='fixture-'||id where group_id=$1",[g.id]);
  await db.query("select set_config('test.uid','',false)");
  const state=(m='a')=>q('select hp_state($1,$2,null) result',[g.id,'fixture-'+m]);
  const report=(kind,target,member=null,id=randomUUID(),token='fixture-a')=>q('select hp_report_content($1,$2,null,$3,$4,$5,$6,$7,$8) result',[g.id,token,kind,target,member,'harassment','Fictional report',id]);
  const block=(target,on=true,question=null)=>q('select hp_block_member($1,$2,$3,$4,$5)',[g.id,'fixture-a',target,on,question]);
  await t.test('terms are versioned, identity-bound and required before writing',async()=>{
   assert.equal((await q('select hp_ugc_terms_status($1,$2) result',[g.id,'fixture-b'])).accepted,false);
   await assert.rejects(q('select hp_message($1,$2,$3)',[g.id,'fixture-b','Before acceptance']),/terms_required/);
   await assert.rejects(q('select hp_accept_ugc_terms($1,$2,$3)',['old',g.id,'fixture-b']),/terms_version_changed/);
   await assert.rejects(q('select hp_accept_ugc_terms($1,$2,$3)',['2026-12-01',g.id,'wrong']),/forbidden/);
   for(const m of ['a','b','c'])await q('select hp_accept_ugc_terms($1,$2,$3)',['2026-12-01',g.id,'fixture-'+m]);
   await q('select hp_message($1,$2,$3)',[g.id,'fixture-b','Fictional message']);
  });
  await t.test('private queue rejects anonymous and authenticated direct access',async()=>{
   for(const role of ['anon','authenticated']){
    await db.exec('set role '+role);
    try{
     await assert.rejects(q('select * from hp_safety.reports'),/permission denied/);
     await assert.rejects(q('select hp_moderation_queue()'),/permission denied/);
     await assert.rejects(q('select hp_safety.hp_state($1,$2,null)',[g.id,'fixture-a']),/permission denied/);
     await assert.rejects(state('invalid'),/forbidden/);
    }finally{await db.exec('reset role');}
   }
  });
  await t.test('reports are idempotent, contain only selected evidence, and never appear in group state',async()=>{
   const s=await state(),m=s.messages[0],id=randomUUID();
   assert.ok(m.id&&m.member_id==='b');
   assert.equal(await report('message',m.id,null,id),id);assert.equal(await report('message',m.id,null,id),id);
   const queue=await q('select hp_moderation_queue() result');
   assert.equal(queue.length,1);assert.deepEqual(queue[0].evidence,{body:'Fictional message',name:'Guest'});
   assert.ok(!JSON.stringify(queue).includes('fixture-'));assert.ok(!JSON.stringify(await state()).includes('Fictional report'));
   await assert.rejects(report('message',m.id,null,randomUUID(),'wrong'),/forbidden/);
   await q('select hp_moderation_review($1,$2,$3,$4)',[id,'remove','fictional-moderator','Removed in local QA']);
   assert.equal((await state()).messages.length,0);
  });
  await t.test('named blocks hide content in both directions; unblock affects only the chosen member',async()=>{
   for(const m of ['b','c'])await q('select hp_save_profile($1,$2,$3,$4::jsonb)',[g.id,'fixture-'+m,m,JSON.stringify({items:[{id:'gift-'+m,t:'Fictional gift'}]})]);
   await q('select hp_message($1,$2,$3)',[g.id,'fixture-b','Hidden message']);
   await block('b');await block('c');
   const s=await state();assert.equal(s.members.find(m=>m.id==='b').profile,null);assert.equal(s.messages.length,0);
   assert.equal((await state('b')).members.find(m=>m.id==='a').content_hidden,true);
   await assert.rejects(q('select hp_ask($1,$2,$3,$4)',[g.id,'fixture-b','a','Cannot send']),/interaction_unavailable/);
   await block('b',false);
   const next=await state();assert.ok(next.members.find(m=>m.id==='b').profile);assert.equal(next.members.find(m=>m.id==='c').content_hidden,true);
   await block('c',false);
  });
  await t.test('anonymous blocks never identify their sender and survive question removal',async()=>{
   await q('select hp_ask($1,$2,$3,$4)',[g.id,'fixture-b','a','Anonymous QA question']);
   const before=await state(),question=before.questions.find(q=>q.to==='a');assert.ok(question);assert.equal(question.asked_by,undefined);
   await block(null,true,question.id);
   const after=await state();assert.equal(after.questions.some(q=>q.id===question.id),false);
   assert.deepEqual(after.members,before.members);assert.deepEqual(after.messages,before.messages);
   assert.deepEqual(after.safety.anonymous_blocks,[question.id]);
   await assert.rejects(q('select hp_ask($1,$2,$3,$4)',[g.id,'fixture-b','a','Blocked']),/interaction_unavailable/);
   await db.query('delete from hp_questions where id=$1',[question.id]);
   await block(null,false,question.id);assert.deepEqual((await state()).safety.anonymous_blocks,[]);
  });
  await t.test('moderation does not remove newer edited content',async()=>{
   const id=await report('wish','gift-b','b');
   await db.query("update hp_members set profile=jsonb_set(profile,'{items,0,t}','\"Edited after report\"') where group_id=$1 and id='b'",[g.id]);
   await assert.rejects(q('select hp_moderation_review($1,$2,$3,$4)',[id,'remove','fictional-moderator','QA']),/content_changed/);
   await q('select hp_moderation_review($1,$2,$3,$4)',[id,'dismiss','fictional-moderator','Old report; content changed']);
  });
  await t.test('report rate limits and block ownership cannot be bypassed',async()=>{
   for(let n=0;n<8;n++)await report('member','b','b');
   await assert.rejects(report('member','b','b'),/slow_down/);
   await assert.rejects(block('outside-group'),/forbidden/);await assert.rejects(block('a'),/forbidden/);
  });
 }finally{await db.close();}
});
test('consent is explicit, cancellations and account changes do not post',async()=>{
 const broker=createConsentBroker();let request;const unregister=broker.register(r=>{request=r;});
 let generation=1,accepted=false,writes=0;
 const guard=createTermsGuard({capture:()=>{const current=generation;return {key:current,assertCurrent(){if(current!==generation)throw Error('account_changed');}};},rpc:async(fn)=>{if(fn==='hp_ugc_terms_status')return {version:'2026-12-01',accepted};accepted=true;writes++;},prompt:broker.request});
 const first=guard();await new Promise(r=>setTimeout(r,0));request.finish(false);await assert.rejects(first,/terms_cancelled/);assert.equal(writes,0);
 const next=guard();await new Promise(r=>setTimeout(r,0));generation++;request.finish(true);await assert.rejects(next,/account_changed/);assert.equal(writes,0);
 const last=guard();await new Promise(r=>setTimeout(r,0));unregister();await assert.rejects(last,/terms_cancelled/);assert.equal(writes,0);
 assert.equal(termsScope('hp_state',{}),null);assert.deepEqual(termsScope('hp_message',{p_gid:'g',p_mtok:'m'}),{p_gid:'g',p_mtok:'m'});
});
test('report choices contain only current visible content and never anonymous author fields',()=>{
 const choices=reportOptions({group:{id:'g'},members:[{id:'a',name:'A',visible:false,profile:{items:[{id:'secret',t:'Private gift'}]}}],questions:[{id:'q',body:'Question',to:'a',asked_by:'never-used'}]});
 assert.ok(!JSON.stringify(choices).includes('Private gift'));assert.ok(!JSON.stringify(choices).includes('never-used'));
});

test('moderation removes reported identity everywhere and restricts further posting',async()=>{
 const db=await testDatabase(); const q=async(sql,args=[]) => (await db.query(sql,args)).rows[0]?.result;
 try {
  await db.query('insert into auth.users(id,email_confirmed_at) values($1,now())',[owner]);
  await db.query("select set_config('test.uid',$1,false)",[owner]);
  const g=await q('select hp_create_owned_group($1::jsonb,$2) result',[JSON.stringify({name:'QA',org_name:'Name under review',org_mid:'a',mode:'wish',members:[{id:'a',name:'Name under review'},{id:'b',name:'Guest'}]}),owner]);
  await db.query("update hp_members set token='fixture-'||id where group_id=$1",[g.id]);
  await q('select hp_message($1,$2,$3)',[g.id,'fixture-a','A prior message']);
  const id=randomUUID();
  await q('select hp_report_content($1,$2,null,$3,$4,$5,$6,$7,$8)',[g.id,'fixture-b','member','a','a','harassment','QA',id]);
  await q('select hp_moderation_review($1,$2,$3,$4)',[id,'remove','qa-staff','Local only']);
  const state=await q('select hp_state($1,$2,null) result',[g.id,'fixture-b']);
  assert.ok(!JSON.stringify(state).includes('Name under review'));
  await assert.rejects(q('select hp_message($1,$2,$3)',[g.id,'fixture-a','New content']),/content_restricted/);
  await assert.rejects(q('select hp_admin_update($1,null,$2::jsonb)',[g.id,JSON.stringify({name:'Replacement'})]),/content_restricted/);
 }finally{await db.close();}
});

test('blocks include owned child lists and account-only organizers without exposing private addresses',async()=>{
 const db=await testDatabase();const q=async(sql,args=[]) => (await db.query(sql,args)).rows[0]?.result;
 try{
  await db.query('insert into auth.users(id,email_confirmed_at) values($1,now())',[owner]);
  const g=await q('select hp_create_owned_group($1::jsonb,$2) result',[JSON.stringify({name:'QA',org_mid:'a',mode:'wish',members:[{id:'a',name:'Organizer'},{id:'b',name:'Parent'},{id:'c',name:'Guest'}],settings:{wishVis:'all'}}),owner]);
  await db.query("update hp_members set token='fixture-'||id where group_id=$1",[g.id]);
  await assert.rejects(q('select hp_add_kid($1,$2,$3)',[g.id,'fixture-b','Fictional child']),/forbidden/);
  // Recreate a legacy parent-managed list only in this isolated PGlite fixture.
  await db.exec('alter table hp_members disable trigger hp_guard_child_creation');
  try { await q('select hp_add_kid($1,$2,$3)',[g.id,'fixture-b','Fictional child']); }
  finally { await db.exec('alter table hp_members enable trigger hp_guard_child_creation'); }
  await q('select hp_save_profile($1,$2,$3,$4::jsonb)',[g.id,'fixture-b','b',JSON.stringify({address:'Private QA address',hobbies:'Books',items:[]})]);
  await assert.rejects(q('select hp_report_content($1,$2,null,$3,$4,$5,$6,$7,$8)',[g.id,'fixture-a','address','b','b','privacy','QA',randomUUID()]),/forbidden/);
  await q('select hp_block_member($1,$2,$3,true)',[g.id,'fixture-a','b']);
  await db.query("select set_config('test.uid',$1,false)",[owner]);
  const state=await q('select hp_state($1,null,null) result',[g.id]);
  assert.ok(state.members.find(m=>m.id==='b').content_hidden);
  assert.ok(state.members.find(m=>m.kid).content_hidden);
  const delta=await q('select hp_state_delta($1,null,null,$2,null) result',[g.id,'b']);
  assert.equal(delta.state.members.find(m=>m.id==='b').profile,null);
  await assert.rejects(q('select hp_save_profile($1,$2,$3,$4::jsonb)',[g.id,'fixture-c',state.members.find(m=>m.kid).id,'{}']),/forbidden/);
 }finally{await db.close();}
});

test('safety failures explain cancellation while preserving other validation messages',()=>{
 assert.match(safetyError(Error('terms_cancelled'),'generic'),/Nothing was posted/);
 assert.match(safetyError(Error('content_restricted')),/Posting is restricted/);
 assert.equal(safetyError(Error('specific validation'),'Keep this validation'),'Keep this validation');
});

test('staff-only staged enforcement preserves old clients until activation without weakening ownership',async()=>{
 const db=await testDatabase({acceptTerms:false});
 try {
  await db.query("select hp_set_ugc_enforcement(false,'local-rollout')");
  await db.query('insert into auth.users(id,email_confirmed_at) values($1,now())',[owner]);
  await db.query("select set_config('test.uid',$1,false)",[owner]);
  const payload={name:'Rollout QA',mode:'wish',members:[{id:'a',name:'Organizer'},{id:'b',name:'Guest'}],org_mid:'a'};
  const g=(await db.query('select hp_create_owned_group($1::jsonb,$2) result',[JSON.stringify(payload),owner])).rows[0].result;
  await db.query("update hp_members set token='rollout-'||id where group_id=$1",[g.id]);
  await db.query("select set_config('test.uid','',false)");
  await db.query('select hp_message($1,$2,$3)',[g.id,'rollout-b','Legacy write']);
  await assert.rejects(db.query('select hp_message($1,$2,$3)',[g.id,'invalid','Not authorized']),/forbidden/);
  for(const role of ['anon','authenticated']) {
   await db.exec('set role '+role);
   try {await assert.rejects(db.query("select hp_set_ugc_enforcement(false,'attacker')"),/permission denied/);}finally{await db.exec('reset role');}
  }
  const status=(await db.query('select hp_ugc_terms_status($1,$2) result',[g.id,'rollout-b'])).rows[0].result;
  assert.equal(status.accepted,false); // New clients still prompt in compatibility mode.
  await db.query("select hp_set_ugc_enforcement(true,'local-rollout')");
  await assert.rejects(db.query('select hp_message($1,$2,$3)',[g.id,'rollout-b','Must accept']),/terms_required/);
  await db.query('select hp_accept_ugc_terms($1,$2,$3)',['2026-12-01',g.id,'rollout-b']);
  await db.query('select hp_message($1,$2,$3)',[g.id,'rollout-b','Accepted write']);
 } finally {await db.close();}
});
