'use client';
import {useEffect,useState} from 'react';
import {Sheet} from './Sheet';
import {consentBroker} from '@/lib/db';
import {TERMS_SUMMARY} from '@/lib/safety/consent.mjs';
export default function TermsConsent(){
 const [request,setRequest]=useState(null),[checked,setChecked]=useState(false);
 useEffect(()=>consentBroker.register(value=>{setChecked(false);setRequest(value);}),[]);
 if(!request)return null;
 return <Sheet onClose={()=>request.finish(false)}><h2>Before you share</h2><p>{TERMS_SUMMARY}</p><p><a href="/terms" target="_blank" rel="noopener noreferrer">Read the terms and community rules ↗</a> · <a href="/privacy" target="_blank" rel="noopener noreferrer">Privacy ↗</a></p><label className="row" style={{justifyContent:'flex-start'}}><input style={{width:24,height:24}} type="checkbox" checked={checked} onChange={e=>setChecked(e.target.checked)}/>I agree to the terms and community rules.</label><button className="btn" disabled={!checked} onClick={()=>request.finish(true)}>Agree & continue</button><button className="btn ghost" onClick={()=>request.finish(false)}>Cancel</button></Sheet>;
}
