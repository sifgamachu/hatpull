import test from 'node:test';
import assert from 'node:assert/strict';
import {ACCOUNT_DESTINATIONS,celebrationCurrent,celebrationDestinations,celebrationSection} from '../lib/journey-navigation.mjs';

test('account navigation opens three distinct hubs, never a creation wizard',()=>{
  assert.deepEqual(ACCOUNT_DESTINATIONS.map(({href})=>href),['/my','/wish-lists','/gift-finder']);
  assert.equal(new Set(ACCOUNT_DESTINATIONS.map(x=>x.href)).size,3);
  assert.ok(ACCOUNT_DESTINATIONS.every(x=>!x.href.includes('mode=')&&!x.href.startsWith('/new')));
});

test('a guest can reach their own list but cannot see organizer invitation controls',()=>{
  const links=celebrationDestinations({gid:'group-a',mid:'casey'});
  assert.equal(links.find(x=>x.id==='wishes').href,'/g/group-a/w/casey');
  assert.ok(!links.some(x=>x.id==='invite'));
  assert.deepEqual(links.map(x=>x.id),['overview','wishes','people','messages']);
});

test('organizing without participating does not invent a personal wish-list destination',()=>{
  const links=celebrationDestinations({gid:'group-a',admin:true});
  assert.ok(!links.some(x=>x.id==='wishes'));
  assert.equal(links.find(x=>x.id==='invite').href,'/invite/group-a');
});

test('a participating organizer has both member and organizer destinations',()=>{
  const links=celebrationDestinations({gid:'group-a',mid:'sam',admin:true});
  assert.equal(links.find(x=>x.id==='wishes').href,'/g/group-a/w/sam');
  assert.ok(links.some(x=>x.id==='invite'));
});

test('section selection follows hash navigation, reload and browser Back',()=>{
  const context={pathname:'/g/group-a',gid:'group-a',page:'overview'};
  assert.equal(celebrationSection({...context,hash:'#celebration-people'}),'people');
  assert.equal(celebrationSection({...context,hash:'#celebration-messages'}),'messages');
  assert.equal(celebrationSection({...context,hash:''}),'overview');
  assert.equal(celebrationSection({...context,hash:'#my-drawn-name'}),'overview');
});

test('a hash from another page cannot falsely select a celebration section',()=>{
  assert.equal(celebrationSection({pathname:'/invite/group-a',hash:'#celebration-people',gid:'group-a',page:'invite'}),'invite');
  assert.equal(celebrationSection({pathname:'/g/group-a/w/casey',hash:'#celebration-messages',gid:'group-a',page:'wishes'}),'wishes');
  assert.equal(celebrationSection({pathname:'/g/group-b',hash:'#celebration-people',gid:'group-a',page:'overview'}),'overview');
});

test('viewing another person keeps their list separate from the viewer’s own list link',()=>{
  assert.equal(celebrationSection({pathname:'/g/group-a/w/riley',gid:'group-a',page:'people'}),'people');
  const links=celebrationDestinations({gid:'group-a',mid:'casey'});
  assert.equal(links.find(x=>x.id==='wishes').href,'/g/group-a/w/casey');
  assert.equal(links.find(x=>x.id==='people').href,'/g/group-a#celebration-people');
});

test('owned child and recipient lists never announce a different destination as the current page',()=>{
  const own={selected:'wishes',id:'wishes',href:'/g/group-a/w/sam'};
  assert.equal(celebrationCurrent({...own,pathname:'/g/group-a/w/sam'}),'page');
  assert.equal(celebrationCurrent({...own,pathname:'/g/group-a/w/child'}),'true');
  const people={selected:'people',id:'people',href:'/g/group-a#celebration-people'};
  assert.equal(celebrationCurrent({...people,pathname:'/g/group-a/w/riley'}),'true');
  assert.equal(celebrationCurrent({...people,pathname:'/g/group-a'}),'location');
  assert.equal(celebrationCurrent({...own,selected:'people',pathname:'/g/group-a/w/sam'}),undefined);
});
