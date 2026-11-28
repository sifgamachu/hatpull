"use client";
import {useEffect,useState} from 'react';
import Link from 'next/link';
import {usePathname} from 'next/navigation';
import JourneyNav from './JourneyNav';
import {ACCOUNT_DESTINATIONS,celebrationCurrent,celebrationDestinations,celebrationSection} from '@/lib/journey-navigation.mjs';

export function JourneyPaths({active}){
  const pathname=usePathname();
  return <nav className="journey-paths" aria-label="Your Hatpull">{ACCOUNT_DESTINATIONS.map(({id,label,href})=><Link key={id} href={href} aria-current={active===id?(pathname===href?'page':'true'):undefined}>{label}</Link>)}</nav>;
}

export function JourneyHeading({eyebrow,title,children,action}){
  return <header className="journey-heading"><div><span className="holiday-heading-note" aria-hidden="true">✦ A little Christmas magic ✦</span>{eyebrow&&<p className="eyebrow">{eyebrow}</p>}<h1>{title}</h1>{children&&<div className="journey-heading-copy">{children}</div>}</div>{action}</header>;
}
export function HubNav({active='celebrations'}){
  return <JourneyNav active={active} label="Your Hatpull"><Link href="/my" aria-current={active==='celebrations'?'page':undefined}>My celebrations</Link><Link href="/wish-lists" aria-current={active==='wishes'?'page':undefined}>My wish lists</Link><Link href="/friends" aria-current={active==='friends'?'page':undefined}>People I’m gifting</Link><Link href="/gift-finder">Find gifts ↗</Link></JourneyNav>;
}
export function CelebrationNav({gid,mid,active='overview',admin=false}){
  const pathname=usePathname(),[section,setSection]=useState(active);
  useEffect(()=>{
    const sync=()=>setSection(celebrationSection({pathname:location.pathname,hash:location.hash,gid,page:active}));
    sync();
    window.addEventListener('hashchange',sync);window.addEventListener('popstate',sync);
    return()=>{window.removeEventListener('hashchange',sync);window.removeEventListener('popstate',sync);};
  },[gid,active,pathname]);
  useEffect(()=>{
    if(pathname!==`/g/${gid}`||!['people','messages'].includes(section))return;
    // The dashboard loads its sections after the route mounts. Native anchor
    // scrolling can run before those targets exist on a direct/deep link.
    const frame=requestAnimationFrame(()=>{
      const target=document.getElementById(`celebration-${section}`);
      target?.scrollIntoView({behavior:'instant',block:'start'});
      target?.querySelector('h3')?.focus({preventScroll:true});
    });
    return()=>cancelAnimationFrame(frame);
  },[gid,pathname,section]);
  return <JourneyNav active={section} label="This celebration">{celebrationDestinations({gid,mid,admin}).map(({id,label,href})=><Link key={id} href={href} aria-current={celebrationCurrent({selected:section,id,href,pathname})} onClick={e=>{if(!e.defaultPrevented&&e.button===0&&!e.metaKey&&!e.ctrlKey&&!e.shiftKey&&!e.altKey)setSection(id);}}>{label}</Link>)}</JourneyNav>;
}
export function JourneyArtwork(){
  return <div className="journey-art" aria-hidden="true"><div className="journey-orbit orbit-one"/><div className="journey-orbit orbit-two"/><span className="journey-spark spark-one">✦</span><span className="journey-spark spark-two">✧</span><div className="journey-present present-tall"><i/><b/></div><div className="journey-present present-wide"><i/><b/></div><div className="journey-art-note"><span>♡</span><div><strong>A little wish.<br/>A lovely surprise.</strong><small>Made personal with Hatpull</small></div></div></div>;
}

export function HolidayGiftBanner(){
  return <div className="holiday-gift-banner"><span aria-hidden="true">✦</span><div><strong>Little wishes. Christmas magic.</strong><p>Find something they’ll love to unwrap.</p></div><span className="holiday-gift-symbol" aria-hidden="true">🎁</span></div>;
}
