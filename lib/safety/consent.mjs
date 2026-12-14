export const TERMS_VERSION = '2026-12-01';
export const TERMS_SUMMARY = 'Keep Hatpull welcoming. Do not post harassment, threats, hate, sexual content, scams, illegal material, or someone else’s private information. Only share content you have permission to use. Hatpull may review reports, remove content and restrict abusive use.';
const writes = new Set(['hp_message','hp_ask','hp_answer','hp_save_profile','hp_save_profile_checked','hp_add_wish','hp_change_wish','hp_set_wish_demographics','hp_add_kid','hp_admin_update']);
export function termsScope(name, args = {}) {
  if (!writes.has(name)) return null;
  return name === 'hp_admin_update' ? {} : {p_gid:args.p_gid,p_mtok:args.p_mtok};
}
// A UI lifecycle owns the prompts. Unmount/sign-out rejects pending work, never accepts it.
export function createConsentBroker() {
  let listener = null, active = null;
  const queue = [];
  const next = () => { if (!active && queue.length && listener) { active=queue.shift(); const item=active; listener({finish:accepted=>{if(active===item)finish(accepted);}}); } };
  const finish = accepted => { if (!active) return; const item=active; active=null; listener?.(null); item.resolve(accepted===true); next(); };
  return {
    cancel() { const item=active; active=null; listener?.(null); item?.resolve(false); queue.splice(0).forEach(x=>x.resolve(false)); },
    register(fn) { listener=fn; next(); return () => { if(listener!==fn)return; listener=null; if(active)active.resolve(false); active=null; queue.splice(0).forEach(x=>x.resolve(false)); }; },
    request() { if(!listener)return Promise.reject(Error('terms_unavailable')); return new Promise(resolve=>{queue.push({resolve});next();}); },
  };
}
export function createTermsGuard({rpc,capture,prompt}) {
  const pending = new Map();
  return async function ensure(args = {}) {
    const scope=capture(); scope.assertCurrent();
    const key=JSON.stringify([scope.key,args]);
    if(pending.has(key)){await pending.get(key);scope.assertCurrent();return;}
    const job=(async()=>{
      const status=await rpc('hp_ugc_terms_status',args); scope.assertCurrent();
      if(status.version!==TERMS_VERSION)throw Error('terms_version_changed');
      if(status.accepted)return;
      if(!await prompt())throw Error('terms_cancelled');
      scope.assertCurrent();
      await rpc('hp_accept_ugc_terms',{...args,p_version:TERMS_VERSION});
      scope.assertCurrent();
    })();
    pending.set(key,job);
    try{await job;}finally{if(pending.get(key)===job)pending.delete(key);}
  };
}
export function safetyError(error, fallback) {
 const text=error instanceof Error?error.message:String(error);
 if(/account_changed/.test(text))return 'Your account changed. Reopen this celebration before trying again.';
 if(/terms_cancelled/.test(text))return 'Nothing was posted. Accept the community rules when you’re ready to continue.';
 if(/terms_version_changed|terms_unavailable|terms_required/.test(text))return 'Please reopen Hatpull or update the app to review the current community rules before posting.';
 if(/content_restricted/.test(text))return 'Posting is restricted for this member. Contact support if you think this is a mistake.';
 if(/interaction_unavailable/.test(text))return 'This interaction is unavailable. Return to your celebration or review your blocks.';
 if(/slow_down|slow down/.test(text))return 'Please wait before trying again.';
 return fallback || 'Couldn’t complete that request. Check your connection and try again.';
}
