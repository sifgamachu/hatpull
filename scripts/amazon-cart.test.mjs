import test from 'node:test';
import assert from 'node:assert/strict';
import { testDatabase } from './test-db.mjs';
import { giftFromInput } from '../lib/gift-intake.mjs';
import { amazonGiftHref } from '../lib/amazon-links.mjs';

test('an individual Amazon gift survives saving and is readable by its Secret Santa, but not another participant', async () => {
  const db=await testDatabase();
  const q=async(sql,args=[]) => (await db.query(sql,args)).rows[0]?.result;
  try {
    const owner='aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa';
    await db.query('insert into auth.users(id,email_confirmed_at) values ($1,now())',[owner]);
    const group=await q('select hp_create_owned_group($1::jsonb,$2::uuid) result',[JSON.stringify({name:'Amazon cart fixture',mode:'draw',budget:'25',members:[{id:'sam',name:'Sam'},{id:'casey',name:'Casey'},{id:'jordan',name:'Jordan'}],settings:{wishVis:'drawn'}}),owner]);
    await db.query("update hp_members set token='fixture-'||id where group_id=$1",[group.id]);
    const wish=giftFromInput({text:'https://www.amazon.com/Blue-Mug/dp/B000000001?th=1&m=seller',title:'Blue coffee mug'},'amazon-gift');
    await q('select hp_add_wish($1,$2,$3,$4::jsonb) result',[group.id,'fixture-sam','sam',JSON.stringify(wish)]);
    await db.query("update hp_members set receiver_id=case id when 'casey' then 'sam' when 'sam' then 'jordan' else 'casey' end, drawn_round=(select round from hp_groups where id=$1) where group_id=$1",[group.id]);
    const giver=await q('select hp_state_delta($1,$2,null,$3,null) result',[group.id,'fixture-casey','sam']);
    const shown=giver.state.members.find(m=>m.id==='sam');
    assert.equal(shown.visible,true);
    assert.equal(shown.profile.items[0].t,'Blue coffee mug');
    const destination=new URL(amazonGiftHref(shown.profile.items[0].u));
    assert.equal(destination.pathname,'/Blue-Mug/dp/B000000001');
    assert.equal(destination.searchParams.get('tag'),'hatpull-20');
    assert.equal(destination.searchParams.get('th'),'1');
    const other=await q('select hp_state_delta($1,$2,null,$3,null) result',[group.id,'fixture-jordan','sam']);
    assert.equal(other.state.members.find(m=>m.id==='sam').profile,null);
    await assert.rejects(q('select hp_add_wish($1,$2,$3,$4::jsonb) result',[group.id,'fixture-casey','sam',JSON.stringify({...wish,id:'forbidden'})]),/forbidden/);
  } finally { await db.close(); }
});
