const URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://rkpglmwjpwbrxbluvsqm.supabase.co";
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "sb_publishable_Y9Q8dkYGiw2iYCbKd5OTDA_PkIGjEuj";
// Standalone HTML. Never mount normal storage, auto-link, analytics or auth callbacks.
export const dynamic = 'force-dynamic';
export function GET(){
const origin=new globalThis.URL(URL).origin;
const config=JSON.stringify([origin,KEY]).replaceAll('<','\\u003c');
return new Response(`<!doctype html><html lang="en"><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Restore your celebration | Hatpull</title>
<style>body{background:#f0f3ff;color:#22263d;font:17px/1.5 system-ui;margin:16px}main{max-width:420px;margin:6vh auto;padding:24px;background:white;border-radius:22px}h1{font-size:27px;line-height:1.2}input,button{display:block;box-sizing:border-box;width:100%;font:inherit;padding:12px;border:1px solid #808599;border-radius:12px;margin:10px 0}button{background:#174dcc;color:white;font-weight:600}button:disabled{opacity:.6}small{display:block;color:#47506a}</style>
<main><b>Hatpull</b><h1>Restore your celebration</h1>
<p id="note">Use the email you confirmed with your organizer. Only continue on your own device.</p>
<form hidden><label for="address">Your Hatpull email</label><input required type="email" id="address" autocomplete="email">
<div hidden id="step"><label for="pin">Code from your email</label><input id="pin" autocomplete="one-time-code" inputmode="numeric" pattern="[0-9]{6,8}" maxlength="8">
<p>This connects your guest place to this account and turns off your old guest link. Your draw and saved wishes stay in place.</p></div>
<button>Send me a sign-in code</button></form><p role="status"></p>
<small>Single use · Available through December 25, 2026, Eastern time. Never share your link or code.</small></main>
<script>
const [base,key]=${config};
let proof=location.hash.slice(1);
history.replaceState(null,'',location.pathname);
const el=q=>document.querySelector(q),form=el('form'),note=el('#note'),statusBox=el('[role=status]'),button=el('button'),address=el('#address'),pin=el('#pin');
if(!/^[a-f0-9]{64}$/.test(proof))note.textContent='Open the complete private link from your organizer.';
else if(Date.now()>=Date.parse('2026-12-26T05:00:00Z'))note.textContent='This recovery link has expired.';
else form.hidden=false;
async function post(path,data,bearer){
 const res=await fetch(base+path,{method:'POST',mode:'cors',credentials:'omit',redirect:'error',cache:'no-store',signal:AbortSignal.timeout(15000),headers:{apikey:key,'Content-Type':'application/json',...(bearer?{Authorization:'Bearer '+bearer}:{})},body:JSON.stringify(data)});
 if(!res.ok)throw Error();return res.json();
}
form.onsubmit=async e=>{
 e.preventDefault();if(button.disabled)return;button.disabled=true;statusBox.textContent='';
 const email=address.value.trim();address.readOnly=true;
 try{
 if(!pin.required){
 await post('/auth/v1/otp',{email,create_user:false});
 note.textContent='Enter the code here instead of opening the email sign-in link.';
 el('#step').hidden=false;pin.required=true;button.textContent='Confirm and restore my place';pin.focus();
 }else{
 const code=pin.value;pin.value='';
 const session=await post('/auth/v1/verify',{email,token:code,type:'email'});
 if(!session.access_token)throw Error();
 const restored=await post('/rest/v1/rpc/hp_restore_christmas',{p_code:proof},session.access_token);
 if(restored!==true)throw Error();
 proof='';form.hidden=true;note.textContent='Your place is restored. Open My Celebrations in Hatpull with this same account.';
 }
 }catch{if(!pin.required)address.readOnly=false;
 statusBox.textContent=pin.required?'Could not confirm recovery. Check My Celebrations first. If needed, reopen your private link for a new code or contact your organizer.':'Could not send a code. Check the address and try again later.'}
 finally{button.disabled=false}
};
</script></html>`,{headers:{'Content-Type':'text/html; charset=utf-8','Cache-Control':'private, no-store','Referrer-Policy':'no-referrer','X-Robots-Tag':'noindex, nofollow, noarchive','Content-Security-Policy':"default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; connect-src "+origin+"; frame-ancestors 'none'; form-action 'none'; base-uri 'none'"}});
}
