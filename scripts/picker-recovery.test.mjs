import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createRequire} from 'node:module';
import vm from 'node:vm';
const require=createRequire(import.meta.url);
const {transform}=require('next/dist/build/swc');
const jsx=await readFile(new URL('../components/PickerListRecovery.jsx',import.meta.url),'utf8');
const {code}=await transform(jsx,{filename:'PickerListRecovery.jsx',jsc:{parser:{syntax:'ecmascript',jsx:true},transform:{react:{runtime:'automatic'}},target:'es2020'},module:{type:'commonjs'}});
function harness(host,raw,{throws=false}={}) {
  let state, effect, reads=0, copied;
  const exports={};
  const react={...require('react'),useState(initial){state??=initial;return [state,value=>state=value];},useEffect(fn){effect=fn;}};
  vm.runInNewContext(code,{exports,require(name){if(name==='react')return react;if(name==='@/lib/ui')return {copy:text=>copied=text};return require(name);},window:{location:{hostname:host}},localStorage:{getItem(key){reads++;assert.equal(key,'hatpull.picker');if(throws)throw Error('blocked');return raw;}}});
  exports.default();effect();const tree=exports.default();
  function flatten(el){if(!el||typeof el!=='object')return [];return [el,...[el.props?.children].flat(Infinity).flatMap(flatten)];}
  return {state,reads,nodes:flatten(tree),copied:()=>copied};
}
test('recovery reads only old-origin picker data and copies only after a user action',()=>{
  const text='Fictional Apple\nFictional Birch\n<script>fictional</script>';
  const out=harness('onlinenamepickertool.com',JSON.stringify({text,removeWinner:true}));
  assert.equal(out.state.text,text);assert.equal(out.state.removeWinner,true);assert.equal(out.reads,1);
  const field=out.nodes.find(n=>n.type==='textarea');assert.equal(field.props.value,text);assert.equal(field.props.readOnly,true);
  assert.equal(out.copied(),undefined);out.nodes.find(n=>n.type==='button').props.onClick();assert.equal(out.copied(),text);
});
test('a different origin never reads browser storage',()=>{
  const out=harness('hatpull.com','{"text":"unrelated"}');assert.equal(out.reads,0);assert.equal(out.state.status,'other-origin');
});
test('missing, malformed, non-string and blocked storage have recoverable empty states',()=>{
  assert.equal(harness('onlinenamepickertool.com',null).state.text,'');
  assert.equal(harness('onlinenamepickertool.com','invalid').state.status,'unavailable');
  assert.equal(harness('onlinenamepickertool.com','{"text":{"unsafe":true}}').state.text,'');
  assert.equal(harness('onlinenamepickertool.com',null,{throws:true}).state.status,'unavailable');
});
