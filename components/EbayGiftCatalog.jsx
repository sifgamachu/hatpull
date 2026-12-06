"use client";
import { useEffect, useId, useRef, useState } from 'react';
import Link from 'next/link';
import { rpc } from '@/lib/db';
import { getG } from '@/lib/store';
import { rid } from '@/lib/core';
import { positiveMoney } from '@/lib/gifts.mjs';
import { ebayWish } from '@/lib/ebay-products.mjs';
import { ebaySearchCache, searchKey as catalogKey, catalogLifetime } from '@/lib/ebay-search-cache.mjs';
import { ProductCard } from './GiftProducts';
import { useGiftListCart } from './GiftListCart';
import { ebayItemId } from '@/lib/ebay-products.mjs';
import GiftPreferences from './GiftPreferences';
import GiftProductPreview from './GiftProductPreview';
import { GIFT_GENDERS, GIFT_AGES, emptyGiftPreferences, giftPreferenceChips, giftPreferencesFromProfile } from '@/lib/gift-preferences.mjs';

import {giftCountryLabel} from '@/lib/gift-delivery.mjs';
import {loadGiftInspiration} from '@/lib/gift-inspiration.mjs';
import { publicSeedFits, preserveFreshCatalog } from '@/lib/public-gift-seed.mjs';
import { AFF_REL, amazonUrl } from '@/lib/core';
import { giftSearchQuery } from '@/lib/gift-preferences.mjs';

const categories = [['','All gifts'],['camp mug','Drinkware'],['portable tire inflator','Car & travel'],['socket set','Tools & DIY'],['bluetooth speaker','Electronics'],['board game','Games'],['throw blanket','Home & cozy'],['art supplies','Arts & crafts'],['push up board','Fitness'],['camping lantern','Outdoors'],['skin care gift set','Self-care']];
export default function EbayGiftCatalog({ initialCatalog=null, compact=false, onWizard, onChooseShop, target, budget, currency = '$', disabled = false, active = true, onBusy, onSaved, profile, showPreferences = true, onPreferencesChange }) {
  const formId = useId(), writing = useRef(false), cart = useGiftListCart();
  const cap = (!currency || currency === '$') ? positiveMoney(budget) : null;
  const [term,setTerm] = useState(''), [query,setQuery] = useState(''), [maximum,setMaximum] = useState(cap ? String(cap) : compact?'':'50'), [appliedMaximum,setAppliedMaximum]=useState(cap ? String(cap) : compact?'':'50'), [sort,setSort] = useState('recommended'), [page,setPage] = useState(1), [retry,setRetry] = useState(0);
  const [result,setResult] = useState(null), [busy,setBusy] = useState(false), [saved,setSaved] = useState({}), [message,setMessage] = useState(null), [error,setError] = useState('');
  const [overrides,setOverrides] = useState(null), [preview,setPreview] = useState(null);
  const context = (target?.gid || '') + ':' + (target?.mid || '');
  const baseline = giftPreferencesFromProfile(profile ?? cart?.profile), profileKey = JSON.stringify(baseline);
  const preferences = overrides?.context===context && overrides?.profileKey===profileKey ? overrides.value : baseline;
  const waitingProfile = !!target && profile===undefined && cart && !cart.profileReady;
  const max = positiveMoney(appliedMaximum), effectiveMax = cap ? Math.min(max || cap,cap) : max || 0;
  const inspiration = !query, preferenceKey = JSON.stringify(preferences);
  const suggestedQuery = query, personalized = giftPreferenceChips(preferences).length > 0;
  const searchKey = inspiration ? 'ideas:'+JSON.stringify([preferenceKey,effectiveMax,sort,page]) : catalogKey({q:suggestedQuery,max:effectiveMax,sort,page,country:preferences.country});
  const publicSeed = publicSeedFits({target,preferences,max:effectiveMax,sort,page,query}) && catalogLifetime(initialCatalog) ? initialCatalog : null;
  useEffect(()=>{setMaximum(cap ? String(cap) : compact?'':'50');setAppliedMaximum(cap ? String(cap) : compact?'':'50');setPage(1);},[cap]);
  useEffect(()=>{setSaved({});setMessage(null);setError('');setPreview(null);setOverrides(null);setPage(1);},[context]);
  useEffect(()=>{setPage(1);},[profileKey]);
  useEffect(()=>{onBusy?.(busy);return()=>onBusy?.(false);},[busy,onBusy]);
  useEffect(()=>{
    if (!active || waitingProfile) return;
    let live=true, timer;
    if (publicSeed && retry === 0) {
      timer=setTimeout(()=>setRetry(x=>x+1),Math.max(50,catalogLifetime(publicSeed)));
      return()=>clearTimeout(timer);
    }
    // Capture the previous request's result once; publishing must not restart the effect.
    const publish = data => {
      if (!live) return;
      const next = preserveFreshCatalog(result, data, searchKey);
      setResult(next);
      clearTimeout(timer);
      // Retained results still expire even if every refresh request failed.
      if (!next.loadingMore && next.status === 'ready')
        timer=setTimeout(()=>setRetry(x=>x+1),Math.max(50,catalogLifetime(next)));
    };
    if(inspiration){
      loadGiftInspiration({preferences,page,max:effectiveMax,sort,load:ebaySearchCache.load,isCurrent:()=>live,onUpdate:publish});
    } else {
      ebaySearchCache.load(searchKey).then(publish).catch(()=>publish({status:'unavailable',items:[]}));
    }
    return()=>{live=false;clearTimeout(timer);};
  },[searchKey,retry,active,waitingProfile,initialCatalog]);
  function applyBudget(value) {
    const amount=positiveMoney(value), next=cap?Math.min(amount||cap,cap):amount||0;
    setMaximum(next?String(next):'');setAppliedMaximum(String(next));setPage(1);
  }
  function category(q) {setTerm(q);setQuery(q);setPage(1);}
  function changePreferences(value) {if(onPreferencesChange)onPreferencesChange(value);else setOverrides({context,profileKey,value});setPage(1);}
  const isSaved = product => cart?.items ? cart.items.some(w=>ebayItemId(w.u)===product.itemId) : !!saved[product.itemId];
  function showPreview(product) {setError('');setPreview(product);}
  function showList() {setPreview(null);cart?.show();}
  async function save(product) {
    if(!target?.mid){cart?.show();return;}
    if(disabled || cart?.busy || writing.current)return;
    const destination=target; writing.current=true;setBusy(true);setError('');setMessage(null);
    try {
      const wish=ebayWish(product,rid(6)), tokens=getG(destination.gid);
      const value=await rpc('hp_add_wish',{p_gid:destination.gid,p_mtok:tokens?.mtok||null,p_target:destination.mid,p_wish:wish,p_source:'catalog'});
      cart?.saved(value,product);setSaved(v=>({...v,[product.itemId]:true}));setMessage({title:product.title,target:destination,id:value.wish.id});await onSaved?.(value);
    } catch(e) {setError(/forbidden/.test(e.message)?'Open your participant invitation or sign in again to save to this wish list.':/wish_list_full|too large/.test(e.message)?'Your wish list is full. Remove a gift before adding another.':'Couldn’t save that gift. Please try again.');}
    finally {writing.current=false;setBusy(false);}
  }
  const cached=inspiration?null:ebaySearchCache.peek(searchKey);
  const current=cached || (result?.key===searchKey && (result.status!=='ready' || catalogLifetime(result)) ? result : publicSeed ? {...publicSeed,key:searchKey} : null);
  const ready=!!target?.mid&&!disabled, loading=waitingProfile||!current||(current.loadingMore&&!current.items.length);
  const department=categories.some(([q])=>q===query)?query:'';
  return <section className="ebay-catalog" aria-label="Find gifts on eBay">
    <div className="store-search-header">
      <form className="store-search" role="search" aria-label="Search eBay gifts" onSubmit={e=>{e.preventDefault();setQuery(term.trim());applyBudget(maximum);setRetry(x=>x+1);}}>
        <label className="sr-only" htmlFor={formId+'-department'}>Gift department</label>
        <select id={formId+'-department'} className="store-department" value={department} onChange={e=>category(e.target.value)}>{categories.map(([q,label])=><option key={q} value={q}>{label}</option>)}</select>
        <label className="sr-only" htmlFor={formId+'-search'}>Search gifts on eBay</label>
        <input id={formId+'-search'} type="search" maxLength={50} value={term} onChange={e=>setTerm(e.target.value)} placeholder={compact?"Search in Gift Finder":"Search for anything on eBay"} autoComplete="off"/>
        <button className="store-search-button" type="submit" aria-label="Search gifts"><svg viewBox="0 0 24 24" width="25" height="25" fill="none" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5" stroke="currentColor" strokeWidth="2.5"/><path d="m16 16 5 5" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"/></svg><span>Search</span></button>
      </form>
      {compact&&<div className="reference-gift-filters" aria-label="Filter gifts"><button type="button" onClick={onWizard}>Gift Wizard ✦</button><label><span className="sr-only">Gender</span><select aria-label="Gender" value={preferences.gender} onChange={e=>changePreferences({...preferences,gender:e.target.value})}>{GIFT_GENDERS.map(([key,label])=><option key={key} value={key}>{key==='any'?'Gender':label}</option>)}</select></label><label><span className="sr-only">Age</span><select aria-label="Age" value={preferences.age} onChange={e=>changePreferences({...preferences,age:e.target.value})}>{GIFT_AGES.map(([key,label])=><option key={key} value={key}>{key==='any'?'Age':label}</option>)}{!GIFT_AGES.some(([key])=>key===preferences.age)&&<option value={preferences.age}>{preferences.age} years</option>}</select></label><label><span className="sr-only">Price</span><select aria-label="Price" value={effectiveMax} onChange={e=>applyBudget(e.target.value)}><option value={cap||0}>{cap?'Full budget':'Any price'}</option>{[15,25,50,100].filter(v=>!cap||v<cap).map(v=><option key={v} value={v}>Under ${v}</option>)}{effectiveMax>0&&![15,25,50,100,cap].includes(effectiveMax)&&<option value={effectiveMax}>Under ${effectiveMax}</option>}</select></label><label><span className="sr-only">Category</span><select aria-label="Category" value={department} onChange={e=>category(e.target.value)}>{categories.map(([q,label])=><option key={q} value={q}>{q?label:'Category'}</option>)}</select></label><button type="button" onClick={onChooseShop}>Shop ▾</button></div>}
      <div className="store-categories" aria-label="Gift categories">{categories.map(([q,label])=><button key={q} aria-pressed={query===q} onClick={()=>category(q)}>{label}</button>)}</div>
      {showPreferences && !compact && <GiftPreferences key={context} value={preferences} onChange={changePreferences} budget={effectiveMax} disabled={busy} />}
    </div>
    <div className="store-results-layout">
      <aside className="store-filters" aria-label="Gift price filters">
        <div><h3>Price</h3><p className="small">{cap?'Celebration budget: $'+cap:'Find something in your budget.'}</p>
          <div className="store-price-shortcuts">{[15,25,50,100].filter(v=>!cap||v<=cap).map(v=><button key={v} aria-pressed={effectiveMax===v} onClick={()=>applyBudget(String(v))}>Under ${v}</button>)}<button aria-pressed={effectiveMax===(cap||0)} onClick={()=>applyBudget(cap?String(cap):'')}>{cap?'Full budget':'Any price'}</button></div>
          <form className="store-budget-form" onSubmit={e=>{e.preventDefault();applyBudget(maximum);}}><label htmlFor={formId+'-max'}>Maximum (US$)</label><div><input id={formId+'-max'} type="number" min="0.01" max={cap||10000} step="0.01" value={maximum} onChange={e=>setMaximum(e.target.value)} placeholder="Any price"/><button type="submit">Go</button></div></form>
        </div>
        <div className="store-shopping-notes"><h3>Shopping on eBay</h3><p>New items · Buy It Now</p><p>Save a wish here. Buy on eBay.</p><p>Ships to {giftCountryLabel(preferences.country)}. Confirm delivery on eBay.</p><p>Shipping and tax may be extra.</p>{currency&&currency!=='$'&&<p>Your celebration uses {currency}. Prices here are US dollars; compare currencies before buying.</p>}<p>Hatpull may earn a commission from eBay purchases.</p></div>
      </aside>
      <div className="store-results">
        <div className="store-results-toolbar"><div><h2>{!showPreferences?'Gift ideas for your wish list':personalized?'Gift ideas around your choices':'Gifts for every kind of person'}</h2><p role="status">{loading?'Finding gift ideas…':current.status==='ready'?(current.items.length?current.items.length+(inspiration?' gift ideas':' results for “'+query+'”'):'No matching gifts yet'):'Browse more ways to find a gift'}{effectiveMax>0&&<span> · Up to ${effectiveMax}</span>}</p></div><div className="store-sort"><label htmlFor={formId+'-sort'}>Sort by</label><select id={formId+'-sort'} value={sort} onChange={e=>{setSort(e.target.value);setPage(1);}}><option value="recommended">Best match</option><option value="low">{preferences.country==='US'?'Lowest cost':'Lowest item price'}</option><option value="high">{preferences.country==='US'?'Highest cost':'Highest item price'}</option></select></div></div>
        {personalized&&<p className="store-catalog-note">Suggestions follow your choices. Check the listing’s age guidance, size and details before buying.</p>}
        <p className="store-catalog-note">New Buy It Now items · Ships to {giftCountryLabel(preferences.country)} · Prices in US dollars. Confirm delivery on eBay; shipping and tax may be extra. Hatpull may earn a commission from eBay purchases.</p>
        {currency&&currency!=='$'&&<p className="store-catalog-note">Your celebration uses {currency}; compare currencies before buying.</p>}
        {sort!=='recommended'&&<p className="tiny muted store-sort-note">{inspiration?'These ideas are sorted':'Results are sorted'} by {preferences.country==='US'?'item price + listed shipping':'price; shipping is checked at the store'}. Final delivery charges may differ.</p>}
        {!ready&&<p className="store-save-hint">{disabled?'Checking your wish list…':compact?'Browse freely. Choose a wish list when you save a gift.':'Choose your celebration above to save favorites. You can browse first.'}</p>}
        {error&&<p className="note err" role="alert">{error}</p>}
        {message&&!cart&&<div className="quick-saved" role="status"><b>✓ Saved to {message.target.person}’s wish list</b><span>{message.title}</span><Link className="link" href={'/g/'+message.target.gid+'/w/'+message.target.mid+'?edit='+encodeURIComponent(message.id)}>View gift or add size & color →</Link></div>}
        <div aria-busy={loading} data-search-key={searchKey} data-search-state={loading?'loading':current.status}>
          {loading?<div className="product-grid ebay-product-grid store-skeletons" aria-hidden="true">{Array.from({length:6},(_,i)=><div className="product-card store-skeleton" key={i}><div className="skeleton-photo"/><div className="skeleton-line"/><div className="skeleton-line short"/><div className="skeleton-price"/></div>)}</div>:current.status!=='ready'?<div className="store-empty gift-catalog-recovery"><h3>Keep finding your gift</h3><p>Live eBay results aren’t available right now. Browse Amazon with your search and preferences, or save a product link from any store.</p><div className="row"><a className="btn small" href={amazonUrl(giftSearchQuery(query||'gift ideas',preferences),0,effectiveMax)} target="_blank" rel={AFF_REL}>Browse gifts on Amazon ↗</a><button className="btn small ghost" onClick={()=>{setResult(null);setRetry(x=>x+1);}}>Try eBay again</button></div><p className="small">Copy the product’s link, paste it into your Hatpull gift list, and add the size or color you want. Your gift-giver can open the exact item.</p>{cart&&<button className="link" onClick={()=>cart.show()}>Paste a product link →</button>}</div>:!current.items.length?<div className="store-empty"><h3>No gifts matched this search.</h3><p>Try a different phrase or adjust your preferences and price filter.</p>{personalized&&showPreferences&&<button type="button" className="btn small ghost" onClick={()=>changePreferences({...emptyGiftPreferences(),country:preferences.country})}>Clear preferences · keep budget</button>}</div>:<>
            <div className="product-grid ebay-product-grid inspiration-grid">{current.items.map((product,index)=><ProductCard compact reference={compact} key={product.itemId} product={product} onSelect={save} saved={isSaved(product)} onViewSaved={cart?.show} onPreview={showPreview} disabled={disabled||busy||cart?.busy||(!target&&!cart)} priorityImage={index<4}/>)}</div>
            {current.loadingMore&&<p className="small muted" role="status">Finding more kinds of gifts…</p>}{current.partial&&!current.loadingMore&&<p className="small muted">Some categories couldn’t load. <button className="link" onClick={()=>setRetry(x=>x+1)}>Try again</button></p>}{(page>1||current.hasMore)&&<div className="row store-pagination"><button className="btn small ghost" disabled={page===1} onClick={()=>setPage(p=>p-1)}>← Previous</button><span className="small">Page {page}</span><button className="btn small ghost" disabled={!current.hasMore||current.loadingMore} onClick={()=>setPage(p=>p+1)}>Next gifts →</button></div>}
          </>}
        </div>
        <p className="store-price-disclaimer">Prices and availability can change. Check the variation, seller, delivery and total on eBay. Saving a wish does not buy an item.</p>
      </div>
    </div>
    {preview&&active&&<GiftProductPreview key={preview.itemId} initial={preview} saved={isSaved(preview)} disabled={disabled||busy||cart?.busy} target={target} error={error} onClose={()=>setPreview(null)} onViewList={showList} onSave={product=>{if(!target?.mid)setPreview(null);save(product);}}/>}
  </section>;
}
