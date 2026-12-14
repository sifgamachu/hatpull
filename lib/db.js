import { createClient } from "@supabase/supabase-js";
import { fetchWithTimeout } from "./network.mjs";

// Public connection details. The publishable key is designed to ship to browsers: every table is locked,
// and all reads/writes go through security-definer Postgres functions that check each person's private token.
// Environment variables override these if set.
const URL = process.env.NEXT_PUBLIC_SUPABASE_URL || "https://rkpglmwjpwbrxbluvsqm.supabase.co";
const KEY = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY || "sb_publishable_Y9Q8dkYGiw2iYCbKd5OTDA_PkIGjEuj";

import {createConsentBroker,createTermsGuard,termsScope} from './safety/consent.mjs';
import {createSessionScope} from './safety/session-scope.mjs';
export const consentBroker=createConsentBroker();
const sessionScope=createSessionScope(()=>consentBroker.cancel());
let client;
export function sb() {
  if (!client) {
    client=createClient(URL, KEY, { global: { fetch: fetchWithTimeout }, auth: { persistSession: typeof window !== "undefined", autoRefreshToken: typeof window !== "undefined", detectSessionInUrl: true, storageKey: "hatpull.auth" } });
    // No async SDK calls inside this callback: Supabase holds its session lock here.
    client.auth.onAuthStateChange((event,session)=>sessionScope.update(session?.user?.id||null,event==='SIGNED_OUT'));
  }
  return client;
}
export async function captureSession() {
  const sdk=sb();
  const before=sessionScope.capture();
  const {data,error}=await sdk.auth.getSession();
  if(error)throw error;
  // If initialized, never rebind work started by another account while awaiting the SDK.
  before.assertCurrent();
  sessionScope.update(data.session?.user?.id||null);
  return sessionScope.capture();
}
async function rawRpc(fn,args) {
  const scope=await captureSession();
  const {data,error}=await sb().rpc(fn,args);
  scope.assertCurrent();
  if(error)throw new Error(error.message||"Request failed");
  return data;
}
const termsGuard=createTermsGuard({rpc:rawRpc,capture:()=>sessionScope.capture(),prompt:()=>consentBroker.request()});
export async function ensureTerms(args={}) {
  const scope=await captureSession();
  await termsGuard(args);
  scope.assertCurrent();
}
export async function rpc(fn,args) {
  const scope=await captureSession();
  const consent=termsScope(fn,args);
  if(consent)await ensureTerms(consent);
  scope.assertCurrent();
  return rawRpc(fn,args);
}
