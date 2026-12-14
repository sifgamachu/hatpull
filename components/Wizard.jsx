"use client";
import {safetyError} from "../lib/safety/consent.mjs";
import {useEffect,useMemo,useRef,useState} from 'react';
import {useRouter,useSearchParams} from 'next/navigation';
import Link from 'next/link';
import {OCCASIONS,CURRENCIES,BUDGETS,suggestDates,iso,fmtDate,money,canDraw,isXmas} from '@/lib/core';
import {setG} from '@/lib/store';
import {toast} from '@/lib/ui';
import {syncAccount,useUser} from '@/lib/auth';
import {DRAFT_KEY,readWizardDraft} from '@/lib/wizard-draft.mjs';
import {setupSteps,nextSetupStep,setupPeople,validateSetup,setupExclusions} from '@/lib/setup-flow.mjs';
import {sb,ensureTerms,captureSession} from '@/lib/db';
import Festive from './Festive';
import SignIn from './SignIn';
import AccountScene from './AccountScene';
import {AccountGifts} from './AccountCard';
import {JourneyArtwork,JourneyPaths} from './JourneyUI';

export default function Wizard(){
  const query=useSearchParams();
  return <WizardFlow key={query.toString()}/>;
}

function WizardFlow(){
  const router=useRouter(),q=useSearchParams(),user=useUser();
  const [signIn,setSignIn]=useState(false),[draftReady,setDraftReady]=useState(false),[reviewReturn,setReviewReturn]=useState(false);
  const [st,setSt]=useState(()=>{
    const s={step:0,mode:'draw',orgName:'',includeMe:true,names:['',''],excl:{},wantExcl:false,occ:'',name:'',date:'',budget:'',cur:'$',note:''};
    if(q.get('mode')==='wish'){s.mode='wish';s.step=1;}
    const oi=q.get('occ');
    if(oi==='other'){s.occ='Other';s.step=1;}
    else if(oi!==null&&OCCASIONS[+oi]){s.occ=OCCASIONS[+oi].k;const dates=suggestDates(s.occ);s.name=`${s.occ} ${(dates[0]||iso(new Date())).slice(0,4)}`;s.date=dates.find(d=>d.endsWith('-12-25'))||dates[0]||'';s.step=1;}
    return s;
  });
  const [err,setErr]=useState(''),[busy,setBusy]=useState(false),creating=useRef(false);
  const up=patch=>setSt(s=>({...s,...patch}));
  const people=useMemo(()=>setupPeople(st),[st.names,st.includeMe,st.orgName]);
  const allExcl=useMemo(()=>setupExclusions(st,people),[st.excl,st.wantExcl,people]);
  const feasible=useMemo(()=>st.mode!=='draw'||people.length<3||canDraw(people,allExcl),[st.mode,people,allExcl]);
  useEffect(()=>{let saved;try{saved=readWizardDraft(sessionStorage,location.search)||readWizardDraft(localStorage,location.search);}catch{}if(saved)setSt(s=>({...s,...saved}));setDraftReady(true);},[]);
  useEffect(()=>{if(!draftReady)return;const draft=JSON.stringify({version:3,at:Date.now(),q:location.search,st});try{sessionStorage.setItem(DRAFT_KEY,draft);localStorage.setItem(DRAFT_KEY,draft);}catch{}},[st,draftReady]);
  useEffect(()=>{setErr('');window.scrollTo(0,0);requestAnimationFrame(()=>document.getElementById('setup-question')?.focus({preventScroll:true}));},[st.step]);
  const suggestedDates=suggestDates(st.occ), customDate=st.customDate || !suggestedDates.includes(st.date);
  const steps=setupSteps(st.mode),position=steps.findIndex(s=>s.id===st.step);
  function validateNames(){return validateSetup(st,2,iso(new Date()));}
  function advance(){const error=validateSetup(st,st.step,iso(new Date()));if(error)return setErr(error);if(st.step===3&&!feasible)return setErr('These exclusions leave no valid draw. Remove an exclusion or add more people.');if(reviewReturn){setReviewReturn(false);up({step:5});}else up({step:nextSetupStep(st)});}
  function back(){setReviewReturn(false);up({step:nextSetupStep(st,-1)});}
  function edit(step){setReviewReturn(true);up({step});}
  async function create() {
    if (creating.current) return;
    const namesError = validateNames() || [4,6,7].map(step=>validateSetup(st,step,iso(new Date()))).find(Boolean);
    if (namesError) return setErr(namesError);
    if (st.date && st.date < iso(new Date())) return setErr("That date has already passed. Go back and pick a date in the future.");
    if (!feasible) return setErr('These exclusions leave no valid draw. Edit exclusions before creating.');
    creating.current = true; setBusy(true); setErr("");
    try {
      const note = st.note || (st.mode === "draw" ? `✨ You've been invited to make a wish list and draw a name for ${st.name}!` : `✨ You've been invited to share your wish list for ${st.name}!`);
      const scope=await captureSession();
      const { data: { session } } = await sb().auth.getSession();
      if (!session || session.user.is_anonymous) { setSignIn(true); setBusy(false); creating.current = false; return; }
      await ensureTerms(); scope.assertCurrent();
      const res = await fetch("/api/create", { method: "POST", headers: { "content-type": "application/json", ...(session ? { authorization: `Bearer ${session.access_token}` } : {}) }, body: JSON.stringify({
        name: st.name, occasion: st.occ, date: st.date, budget: st.budget, cur: st.cur, note, mode: st.mode,
        orgName: st.orgName.trim(), includeMe: st.includeMe, people, exclusions: st.mode === "draw" ? allExcl : [] }) });
      let out; try { out = await res.json(); } catch { throw new Error("The server had a problem. Please try again in a moment."); }
      scope.assertCurrent();
      if (res.status === 401) setSignIn(true);
      if (!res.ok) throw new Error(out.error || "Couldn't create the celebration.");
      try { sessionStorage.removeItem(DRAFT_KEY); localStorage.removeItem(DRAFT_KEY); } catch {}
      setG(out.id, { atok: out.admin_token, code: out.join_code, mtok: out.org_token || null, mid: out.org_mid || null, name: st.name, date: st.date, role: "organizer" });
      await syncAccount();
      toast(`${st.name} created`);
      router.push(`/invite/${out.id}`);
    } catch (e) { setErr(e instanceof TypeError ? "Can't reach the server. Check your connection and try again." : safetyError(e,e.message)); setBusy(false); creating.current = false; }
  }

  let content,title,description;
  if(st.step===1){title='First, what’s your name?';description=st.mode==='wish'?'You’ll organize the group. Decide whether you’ll share your own wishes too.':'You’ll organize the celebration. Decide whether you’d like to receive a gift too.';content=<><label htmlFor="org">Your name<input id="org" autoComplete="given-name" maxLength={40} value={st.orgName} onChange={e=>up({orgName:e.target.value})} placeholder="Your first name" autoFocus/></label><label className="check setup-check"><input type="checkbox" checked={st.includeMe} onChange={e=>up({includeMe:e.target.checked})}/>Include me (the organizer) {st.mode==='draw'?'in the draw':'in the wish-list group'}</label><p className="small muted">Organizers sign in before the group is created. Participants can join with your invitation link.</p></>;}
  if(st.step===2){title='Who’s celebrating with you?';description=st.mode==='draw'?'Add at least three people in total. You can paste a whole list of names.':'Add the people who will share wishes with each other.';content=<>{st.includeMe&&<div className="setup-organizer"><span className="person-avatar">{st.orgName.slice(0,1).toUpperCase()}</span><strong>{st.orgName}</strong><span className="pill">You · organizer</span></div>}<div className="setup-names">{st.names.map((name,i)=><div className="setup-name" key={i}><label className="sr-only" htmlFor={'person-'+i}>Person {i+1}</label><span aria-hidden="true">{i+(st.includeMe?2:1)}</span><input id={'person-'+i} maxLength={40} value={name} placeholder="First name" onChange={e=>{const names=[...st.names];names[i]=e.target.value;up({names});}} onPaste={e=>{const text=e.clipboardData.getData('text');if(/[\n,;]/.test(text)){e.preventDefault();up({names:st.names.filter(Boolean).concat(text.split(/[\n,;]+/).map(x=>x.trim()).filter(Boolean)).slice(0,201)});}}}/><button type="button" className="setup-remove" aria-label={`Remove person ${i+1}`} onClick={()=>up({names:st.names.length>1?st.names.filter((_,j)=>j!==i):['']})}>×</button></div>)}</div><button type="button" className="link" onClick={()=>up({names:[...st.names,'']})}>+ Add another person</button><p className="setup-count">{people.length} {people.length===1?'person':'people'} in your {st.mode==='draw'?'draw':'group'}</p></>;}
  if(st.step===3){title='Any names to keep apart?';description='For couples, housemates, or people who exchanged gifts last time.';content=<>{people.length<4?<div className="note"><b>Exclusions require at least 4 people</b><p>This prevents someone from drawing a specific name (e.g., their spouse). Add another person to set exclusions.</p></div>:<div className="setup-options">{[[false,'Everyone can draw anyone','Except themselves, of course.'],[true,'Choose exclusions','Decide who should not draw whom.']].map(([value,label,help])=><button className="setup-option" type="button" key={label} aria-pressed={st.wantExcl===value} onClick={()=>up({wantExcl:value})}><span className="setup-selection" aria-hidden="true">{st.wantExcl===value?'✓':''}</span><span><strong>{label}</strong><small>{help}</small></span></button>)}</div>}{st.wantExcl&&people.length>=4&&<ExclusionGrid people={people} excl={st.excl} onChange={excl=>up({excl})}/>}<p className="note small">{feasible?'No one draws themselves. Every person receives one gift.':'These exclusions leave no valid draw. Remove one or add more people.'}</p></>;}
  if(st.step===4){title='What are you celebrating?';description='Choose an occasion and give your group a name.';content=<><fieldset className="setup-fieldset"><legend>What’s the occasion?</legend><div className="choices">{[...OCCASIONS.map(o=>o.k),'Other'].map(occasion=><button key={occasion} className="choice" type="button" aria-pressed={st.occ===occasion} onClick={()=>{const dates=suggestDates(occasion);up({occ:occasion,name:occasion==='Other'?st.name:`${occasion} ${(dates[0]||iso(new Date())).slice(0,4)}`,date:dates.find(d=>d.endsWith('-12-25'))||dates[0]||st.date,customDate:false});}}>{occasion}</button>)}</div></fieldset><label htmlFor="gname">Celebration name<input id="gname" maxLength={60} value={st.name} onChange={e=>up({name:e.target.value})} placeholder="Our holiday gift exchange"/></label></>;}
  if(st.step===6){title='When are you celebrating?';description='Choose a date for your gift exchange, or leave it open.';content=<><fieldset className="setup-fieldset setup-date-options"><legend>When are you celebrating {st.occ&&st.occ!=='Other'?st.occ:'together'}{suggestedDates.length?' '+suggestedDates[0].slice(0,4):''}?</legend><div className="setup-options">{suggestedDates.map(date=><button key={date} type="button" className="setup-option" aria-pressed={!customDate&&st.date===date} onClick={()=>up({date,customDate:false})}><span className="setup-selection" aria-hidden="true">{!customDate&&st.date===date?'✓':''}</span><strong>{fmtDate(date)}</strong></button>)}<button type="button" className="setup-option" aria-pressed={!!customDate} onClick={()=>up({customDate:true,date:customDate?st.date:''})}><span className="setup-selection" aria-hidden="true">{customDate?'✓':''}</span><strong>Other</strong></button></div>{customDate&&<label htmlFor="celebration-date">Your date <span className="muted">(optional)</span><input id="celebration-date" type="date" min={iso(new Date())} value={st.date} onInput={e=>up({date:e.currentTarget.value,customDate:true})} onChange={e=>up({date:e.target.value,customDate:true})} onBlur={e=>up({date:e.currentTarget.value,customDate:true})}/></label>}</fieldset></>;}
  if(st.step===7){title='How much should people spend?';description='Choose a comfortable budget per person. Shipping and tax may be extra.';content=<><label htmlFor="cur">Currency<select id="cur" value={st.cur} onChange={e=>up({cur:e.target.value})}>{CURRENCIES.map(c=><option key={c}>{c}</option>)}</select></label><fieldset className="setup-fieldset"><legend>Budget per person</legend><div className="choices">{BUDGETS.map(b=><button key={b} type="button" className="choice" aria-pressed={st.budget===String(b)} onClick={()=>up({budget:String(b)})}>{st.cur}{b}</button>)}<button type="button" className="choice" aria-pressed={!st.budget} onClick={()=>up({budget:''})}>No budget</button></div></fieldset><label htmlFor="budget">Your amount<input id="budget" inputMode="decimal" value={st.budget} onChange={e=>up({budget:e.target.value.slice(0,8)})} placeholder="Optional"/></label></>;}
  if(st.step===8){title='What’s your message for the group?';description='This message goes in the invitation you’ll share. You can keep it short and personal.';content=<><label htmlFor="invite-note">A message for everyone <span className="muted">(optional)</span><textarea id="invite-note" maxLength={400} value={st.note} onChange={e=>up({note:e.target.value})} placeholder="Let’s share some lovely surprises. Add a few wishes so your gift-giver has ideas!"/></label><p className="note small">You’ll review everything next. No invitations are sent automatically.</p></>;}
  if(st.step===5){title='Everything look right?';description='Review your group before creating it. You’ll share invitations in the next step.';content=<><div className="setup-review">{[
    ['Organizer',st.orgName+(st.includeMe?' · taking part':' · organizing only'),1],
    ['People',people.join(', '),2],
    ...(st.mode==='draw'?[['Exclusions',allExcl.length?allExcl.map(x=>`${x.a} → ${x.b}`).join(' · '):'No exclusions',3]]:[]),
    ['Celebration',st.name,4],['Date',st.date?fmtDate(st.date):'To be decided',6],['Budget',st.budget?money(st.cur,st.budget)+' per person':'No budget set',7],['Message',st.note||'Use the standard invitation message',8],
  ].map(([label,value,step])=><div key={label}><div><small>{label}</small><p>{value}</p></div><button type="button" className="link" aria-label={`Edit ${label.toLowerCase()}`} onClick={()=>edit(step)}>Edit</button></div>)}</div><p className="small muted">{user?'Saved to your organizer account. No invitations are sent automatically.':'Sign in with Google or email to create your celebration. Your setup stays saved while you sign in.'}</p></>;}
  return <div className={`journey-surface setup-page reference-setup${st.step===0?' reference-setup-choice':''}`} style={{paddingTop:32}}><Festive on={(!st.occ&&st.mode==='draw')||isXmas({occasion:st.occ,name:st.name})}/><AccountScene wishes={st.mode==='wish'}/><div className="setup-layout"><aside className="setup-sidebar"><Link href="/secret-santa-generator" className="link">← Hatpull</Link><p className="eyebrow">A little planning. A lovely surprise.</p><h1>{st.mode==='wish'?'Share everyone’s wishes.':'Let’s make a Secret Santa.'}</h1><p>{st.mode==='wish'?'One place for everyone’s wishes. Share ideas and reserve gifts without a name draw.':'People you love. Gifts they’ll love. We’ll take care of the names.'}</p><div className="setup-reassurance"><span>♡</span><p>Free to use. {st.mode==='wish'?'Shared wishes.':'Private matches.'}<br/>One invitation for your whole group.</p></div></aside><div className="setup-main">{st.step>0&&<AccountGifts/>}
    {st.step===0?<section className="setup-choice-card stack"><h1 style={{maxWidth:'12ch'}}>Create a new celebration</h1><p>Draw names and make wish lists, or create a group to share wish lists.</p><AccountGifts/><div className="setup-options">{[['draw','Start drawing names','Each person gives one gift and gets one surprise.'],['wish','Start sharing wish lists','Everyone shares wishes. No name draw.']].map(([mode,label,help])=><button className="setup-option" key={mode} onClick={()=>up({mode,step:1})}><span className="setup-option-symbol" aria-hidden="true">{mode==='draw'?'↔':'♡'}</span><span><strong>{label}</strong><small>{help}</small></span><span aria-hidden="true">→</span></button>)}</div><Link className="link" href="/my">Already part of a celebration? Open it here →</Link></section>:<form className="panel setup-card stack" onSubmit={e=>{e.preventDefault();st.step===5?create():advance();}}><div className="setup-mobile-progress"><div className="progress" role="progressbar" aria-label="Setup progress" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(((position+1)/steps.length)*100)}><span style={{width:`${((position+1)/steps.length)*100}%`}}/></div></div><header><h2 id="setup-question" tabIndex={-1}>{title}</h2><p>{description}</p></header>{content}{err&&<div role="alert" className="note err">{err}</div>}<div className="setup-footer"><button className="btn ghost" type="button" disabled={busy} onClick={back}>Back</button><button className="btn" type="submit" disabled={busy||!draftReady||(st.step===5&&user===undefined)||(st.step===3&&!feasible)}>{busy?'Creating…':st.step===5?(user?'Create celebration':'Sign in & create'):reviewReturn?'Back to review':'Continue'}<span aria-hidden="true">→</span></button></div></form>}
  </div></div>{signIn&&<SignIn required close={()=>setSignIn(false)} next={location.pathname+location.search} why="Save this celebration to your account. Your names, budget and settings are kept while you sign in." onSignedIn={()=>{setSignIn(false);create();}}/>}</div>;
}

export function ExclusionGrid({ people, excl, onChange, idName }) {
  // people: array of keys; idName maps key->label (for id-based use)
  const [both, setBoth] = useState(true);
  if (people.length < 4) return <p className="note"><b>Exclusions require at least 4 people</b><br/>This prevents someone from drawing a specific name (e.g., their spouse).</p>;
  const label = k => (idName ? idName(k) : k);
  const toggle = (a, b) => {
    const on = !(excl[a] || []).includes(b); const nx = { ...excl };
    const set = (x, y, v) => { nx[x] = (nx[x] || []).filter(n => n !== y); if (v) nx[x].push(y); };
    set(a, b, on); if (both) set(b, a, on); onChange(nx);
  };
  return (
    <div className="stack">
      <label className="check"><input type="checkbox" checked={both} onChange={e => setBoth(e.target.checked)} /> Apply both ways</label>
      {people.map(a => (
        <div key={a}><label>{label(a)} shouldn't draw</label>
          <div className="choices">{people.filter(b => b !== a).map(b => <button key={b} type="button" className="choice" aria-pressed={(excl[a] || []).includes(b)} onClick={() => toggle(a, b)}>{label(b)}</button>)}</div>
        </div>))}
    </div>
  );
}
