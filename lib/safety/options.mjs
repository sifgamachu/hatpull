export const REPORT_REASONS=[['harassment','Harassment or threats'],['inappropriate','Inappropriate content'],['spam','Spam or scams'],['privacy','Private information'],['other','Something else']];
const short = value => String(value||'').replace(/\s+/g,' ').slice(0,85);
export function reportOptions(state) {
 const result=[{kind:'group',target:state.group.id,member:null,label:'Celebration name, note or venue'}];
 for(const m of state.members){
  result.push({kind:'member',target:m.id,member:m.id,label:`Member name: ${short(m.name)}`});
  if(m.visible&&!m.content_hidden&&m.profile){
   if(m.profile.address)result.push({kind:'address',target:m.id,member:m.id,label:`${short(m.name)}: shared address`});
   if(m.profile.hobbies)result.push({kind:'profile',target:m.id,member:m.id,label:`${short(m.name)}: hobbies and interests`});
   for(const w of m.profile.items||[])result.push({kind:'wish',target:w.id,member:m.id,label:`Gift: ${short(w.t)}`});
  }
 }
 for(const m of state.messages||[])if(m.id)result.push({kind:'message',target:m.id,member:null,label:`Message: ${short(m.body)}`});
 for(const q of state.questions||[]){
  result.push({kind:'question',target:q.id,member:null,label:`Question: ${short(q.body)}`});
  if(q.answer)result.push({kind:'answer',target:q.id,member:null,label:`Answer: ${short(q.answer)}`});
 }
 return result;
}
export const BLOCK_NOTICE='Blocks apply within this celebration. You won’t see each other’s wish lists or group messages, and you can’t exchange questions. Existing name draws stay the same. You can unblock someone here.';
export const ANONYMOUS_BLOCK_NOTICE='This stops questions between you and this sender in this celebration without showing you who sent them. Your name draw stays the same. You can undo the block here.';
