import test from 'node:test';
import assert from 'node:assert/strict';
import {createRevealAudio} from '../lib/reveal-audio.mjs';
import {createRevealSequence,verifiedReveal,revealGlimpses} from '../lib/reveal-sequence.mjs';
const tick = () => new Promise(resolve=>setImmediate(resolve));
const deferred=()=>{let resolve,reject;const promise=new Promise((a,b)=>{resolve=a;reject=b;});return{promise,resolve,reject};};
function audioFixture(session = {type:'ambient'}) {
  let time=0,resumes=0,closed=0;const sources=[],statuses=[],loads=[];
  const ctx={state:'suspended',currentTime:3,destination:{},createGain:()=>({gain:{value:1},connect(){}}),
    resume(){resumes++;ctx.state='running';return Promise.resolve();},close(){closed++;return Promise.resolve();},
    decodeAudioData:async()=>({duration:2.4}),createBufferSource(){const source={playbackRate:{value:1},starts:[],stops:[],connect(){},disconnect(){},start(...args){this.starts.push(args);},stop(...args){this.stops.push(args);}};sources.push(source);return source;}};
  const engine=createRevealAudio({contextFactory:()=>ctx,getAudioSession:()=>session,fetchAudio:path=>{const task=deferred();loads.push({path,...task});return task.promise;},now:()=>time,onStatus:x=>statuses.push(x)});
  return{engine,ctx,sources,statuses,loads,session,setTime:v=>{time=v;},get resumes(){return resumes;},get closed(){return closed;}};
}
test('audio warms silently, resumes during the gesture, and catches up a delayed decode',async()=>{
  const f=audioFixture();f.engine.warm();assert.equal(f.resumes,0);assert.equal(f.sources.length,0);
  const playing=f.engine.play('drum',2400);assert.equal(f.resumes,1,'resume must happen before the first await');
  f.setTime(300);f.loads[0].resolve(new ArrayBuffer(1));f.loads[1].resolve(new ArrayBuffer(1));
  assert.equal(await playing,true);assert.deepEqual(f.sources[0].starts,[[0,.3]]);assert.deepEqual(f.sources[0].stops,[[5.1]]);f.engine.dispose();
});
test('mute, cancellation, expiry, and disposal prevent a delayed drum from playing',async t=>{
  for(const action of ['mute','stop','late','dispose'])await t.test(action,async()=>{
    const f=audioFixture(),playing=f.engine.play('drum',2400);
    if(action==='mute')f.engine.setEnabled(false);if(action==='stop')f.engine.stop();if(action==='late')f.setTime(2401);if(action==='dispose')f.engine.dispose();
    f.loads[0].resolve(new ArrayBuffer(1));assert.equal(await playing,false);assert.equal(f.sources.length,0);f.engine.dispose();
  });
});
test('a saved mute never resumes audio, and an explicit enable gesture can unlock the next cue',async()=>{
  const f=audioFixture();f.engine.setEnabled(false);assert.equal(await f.engine.play('drum',2400),false);assert.equal(f.resumes,0);
  f.engine.setEnabled(true);await f.engine.unlock();assert.equal(f.resumes,1);f.engine.dispose();
});
test('audio errors are non-fatal and repeated playback stops the earlier source',async()=>{
  const f=audioFixture();let playing=f.engine.play('drum',2400);f.loads[0].reject(Error('offline'));assert.equal(await playing,false);assert.deepEqual(f.statuses,['unavailable']);
  playing=f.engine.play('drum',2400);f.loads[1].resolve(new ArrayBuffer(1));assert.equal(await playing,true);
  const prior=f.sources[0];playing=f.engine.play('drum',2400);await playing;assert.equal(prior.stops.length,2);assert.equal(f.sources.length,2);f.engine.dispose();
});
test('wheel drum duration stretches to the spin, while chimes preserve their attack',async()=>{
  const f=audioFixture();let playing=f.engine.play('drum',4800,{stretch:true});f.setTime(400);f.loads[0].resolve(new ArrayBuffer(1));await playing;
  assert.equal(f.sources[0].playbackRate.value,.5);assert.deepEqual(f.sources[0].starts,[[0,.2]]);
  playing=f.engine.play('chime',1100,{catchUp:false});f.setTime(500);f.loads[1].resolve(new ArrayBuffer(1));await playing;assert.deepEqual(f.sources[1].starts,[[0,0]]);f.engine.dispose();
});
test('Safari playback session starts only on a gesture, survives the drum/chime handoff, and restores afterward',async()=>{
  const f=audioFixture();f.engine.warm();assert.equal(f.session.type,'ambient');
  const drum=f.engine.play('drum',2400,{gesture:true,keepSession:true});assert.equal(f.session.type,'playback');
  f.loads[0].resolve(new ArrayBuffer(1));f.loads[1].resolve(new ArrayBuffer(1));await drum;
  f.sources[0].onended();assert.equal(f.session.type,'playback','quiet anticipation beat must retain media playback');
  f.engine.stop({keepSession:true});await f.engine.play('chime',1100,{catchUp:false});assert.equal(f.session.type,'playback');
  f.sources[1].onended();assert.equal(f.session.type,'ambient');f.engine.dispose();
});
test('mute, cancellation, unmount, and an unsupported audio-session API remain safe',async()=>{
  for(const action of ['mute','cancel','dispose']){
    const f=audioFixture();const pending=f.engine.play('drum',2400,{gesture:true,keepSession:true});
    if(action==='mute')f.engine.setEnabled(false);if(action==='cancel')f.engine.stop();if(action==='dispose')f.engine.dispose();
    assert.equal(f.session.type,'ambient');f.loads[0].resolve(new ArrayBuffer(1));assert.equal(await pending,false);f.engine.dispose();
  }
  const unsupported=audioFixture(null),pending=unsupported.engine.play('drum',2400,{gesture:true});unsupported.loads[0].resolve(new ArrayBuffer(1));assert.equal(await pending,true);assert.deepEqual(unsupported.statuses,['playing_fallback']);unsupported.engine.dispose();
  const external=audioFixture({type:'transient'}),started=external.engine.play('drum',2400,{gesture:true});external.loads[0].resolve(new ArrayBuffer(1));await started;external.session.type='play-and-record';external.engine.stop();assert.equal(external.session.type,'play-and-record','do not overwrite another audio owner');external.engine.dispose();
  const late=audioFixture(),latePlay=late.engine.play('drum',2400,{gesture:true});late.setTime(2500);late.loads[0].resolve(new ArrayBuffer(1));assert.equal(await latePlay,false);assert.equal(late.session.type,'ambient');late.engine.dispose();
});
function sequenceFixture(){
  const result=deferred(),changes=[],timers=[];let calls=0;
  const seq=createRevealSequence({request:()=>{calls++;return result.promise;},change:x=>changes.push(x),schedule(fn,ms){const t={fn,ms,cancelled:false};timers.push(t);return()=>{t.cancelled=true;};}});
  return{seq,result,changes,timers,get calls(){return calls;},fire(ms){const t=timers.find(t=>t.ms===ms&&!t.cancelled);t?.fn();}};
}
test('organizer and guest use the same receipt gate: fast response waits for hat; slow response waits for server',async t=>{
  for(const role of ['organizer','guest'])await t.test(role,async()=>{
    const f=sequenceFixture();assert.equal(f.seq.start(),true);assert.equal(f.seq.start(),false);await tick();assert.equal(f.calls,1);
    f.result.resolve({id:'recipient',name:'Riley'});await tick();assert.equal(f.changes.at(-1).phase,'pulling');f.fire(2800);assert.equal(f.changes.at(-1).phase,'revealed');f.seq.dispose();
    const slow=sequenceFixture();slow.seq.start();slow.fire(2800);assert.equal(slow.changes.at(-1).phase,'waiting');await tick();slow.result.resolve({id:'recipient',name:'Riley'});await tick();assert.equal(slow.changes.at(-1).phase,'revealed');slow.seq.dispose();
  });
});
test('skip and reduced-motion mode still require a verified receipt; cancelled and expired requests cannot reveal',async()=>{
  const f=sequenceFixture();f.seq.start();f.seq.skip();assert.equal(f.changes.at(-1).phase,'waiting');await tick();f.result.resolve({id:'r',name:'Riley'});await tick();assert.equal(f.changes.at(-1).phase,'revealed');f.seq.dispose();
  const reduced=sequenceFixture();reduced.seq.start(true);assert.equal(reduced.changes.at(-1).phase,'waiting');await tick();reduced.seq.cancel();reduced.result.resolve({id:'r',name:'Riley'});await tick();assert.equal(reduced.changes.at(-1).phase,'ready');reduced.seq.dispose();
  const late=sequenceFixture();late.seq.start();await tick();late.fire(30000);late.result.resolve({id:'r',name:'Riley'});await tick();assert.equal(late.changes.at(-1).phase,'error');late.seq.dispose();
});
test('receipts cannot disclose a different participant/round and decorative slips contain only public first names',()=>{
  const expected={groupId:'g',round:1,memberId:'me',receiverId:'r'};
  const receipt={group_id:'g',round:1,member_id:'me',receiver:{id:'r',name:'Riley'},drawn:true};
  assert.equal(verifiedReveal(receipt,expected).name,'Riley');
  for(const patch of [{round:2},{group_id:'other'},{member_id:'other'},{drawn:false},{receiver:{id:'other',name:'Riley'}},{receiver:{id:'r',name:''}}])assert.throws(()=>verifiedReveal({...receipt,...patch},expected),/draw_changed/);
  assert.deepEqual(revealGlimpses([{id:'me',name:'Sam'},{id:'r',name:'Riley Smith'},{id:'r',name:'Duplicate'},{id:'kid',name:'Child',kid:true}], 'me'),['Riley']);
  assert.deepEqual(revealGlimpses([{id:'me',name:'Riley Smith'},{id:'b',name:'Riley Jones'},{id:'c',name:'riley James'},{id:'excluded',name:'Alex'}], 'me', [{a:'me',b:'excluded'}]),['Riley Jones','riley James','Alex'],'decorative names ignore exclusions and count case-insensitive duplicates including self');
});

test('real organizer and invitee credentials reveal only their assigned match through the same receipt contract',async()=>{
  const {testDatabase}=await import('./test-db.mjs');
  const db=await testDatabase(),owner='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
  const one=async(sql,args=[]) => (await db.query(sql,args)).rows[0]?.result;
  try{
    await db.query('insert into auth.users(id,email_confirmed_at) values($1,now())',[owner]);
    const g=await one('select hp_create_owned_group($1,$2) result',[JSON.stringify({name:'Fictional hat QA',mode:'draw',org_mid:'sam',members:[{id:'sam',name:'Sam'},{id:'riley',name:'Riley'},{id:'casey',name:'Casey'}]}),owner]);
    await db.query("select set_config('test.uid',$1,false)",[owner]);
    const organizerState=await one('select hp_state($1,$2,null) result',[g.id,g.org_token]);
    assert.equal(organizerState.is_admin,true);
    const organizerReceipt=await one('select hp_reveal($1,$2,1) result',[g.id,g.org_token]);
    const expected={groupId:g.id,round:1,memberId:'sam',receiverId:organizerState.me.receiver_id};
    assert.equal(verifiedReveal(organizerReceipt,expected).id,organizerState.me.receiver_id);
    await db.query("select set_config('test.uid','',false)");
    const invited=await one('select hp_claim($1,$2) result',[g.join_code,'riley']);
    const guestState=await one('select hp_state($1,$2,null) result',[g.id,invited.token]);
    assert.equal(guestState.is_admin,false);
    const guestReceipt=await one('select hp_reveal($1,$2,1) result',[g.id,invited.token]);
    assert.equal(verifiedReveal(guestReceipt,{...expected,memberId:'riley',receiverId:guestState.me.receiver_id}).id,guestState.me.receiver_id);
    assert.throws(()=>verifiedReveal(organizerReceipt,{...expected,memberId:'riley',receiverId:guestState.me.receiver_id}),/draw_changed/);
    await assert.rejects(one('select hp_reveal($1,null,1) result',[g.id]),/forbidden/);
  }finally{await db.close();}
});

test('the shipped drumroll and chime contain audible PCM samples',async()=>{
  const {readFile}=await import('node:fs/promises');
  for(const file of ['hatpull-drumroll.wav','hatpull-reveal.wav']){
    const wav=await readFile(new URL(`../public/reveal/${file}`,import.meta.url));
    assert.equal(wav.toString('ascii',0,4),'RIFF');assert.equal(wav.toString('ascii',8,12),'WAVE');
    let pcm,rate,width;
    for(let p=12;p+8<=wav.length;){const id=wav.toString('ascii',p,p+4),length=wav.readUInt32LE(p+4),start=p+8;
      if(id==='fmt '){assert.equal(wav.readUInt16LE(start),1);rate=wav.readUInt32LE(start+4);width=wav.readUInt16LE(start+14);}
      if(id==='data')pcm=wav.subarray(start,start+length);
      p=start+length+(length%2);
    }
    assert.equal(width,16);assert.ok(pcm.length>rate,'Not a silent/empty placeholder');
    let sum=0;for(let p=0;p<pcm.length;p+=2)sum+=(pcm.readInt16LE(p)/32768)**2;
    assert.ok(Math.sqrt(sum/(pcm.length/2))>.01,`${file} must have audible energy`);
  }
});
