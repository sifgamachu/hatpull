"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { drawNames } from "@/lib/core";
import SecretSantaReveal from "./SecretSantaReveal";

const PEOPLE = ["Sam", "Alex", "Jordan", "Riley"];
const WISHES = {
  Jordan: [["A board game", "Something we can play together"], ["Coffee beans", "Whole bean, medium roast"]],
  Riley: [["A notebook", "Dotted pages, any color"], ["Warm socks", "Size medium, wool-free"]],
};

export default function DrawPreview() {
  const [recipient, setRecipient] = useState(null);
  const [showWishes, setShowWishes] = useState(false);
  const [error, setError] = useState("");
  const [sampleRun, setSampleRun] = useState(0);
  const actionButton = useRef(null);
  const restoreFocus = useRef(false);
  useEffect(() => {
    if (!recipient && restoreFocus.current) {
      restoreFocus.current = false;
      actionButton.current?.querySelector(".hat-pull-target")?.focus();
    }
  }, [recipient]);
  function reveal() {
    try {
      const result = drawNames(PEOPLE, [{ a: "Sam", b: "Alex" }, { a: "Alex", b: "Sam" }]);
      if (!result?.Sam) throw new Error("No sample match");
      setShowWishes(false); setError("");
      return {id:result.Sam,name:result.Sam};
    } catch { throw Error("sample_unavailable"); }
  }
  function reset() { setSampleRun(n=>n+1); restoreFocus.current = true; setRecipient(null); setShowWishes(false); setError(""); }
  return (
    <section className="section draw-preview" id="try-a-draw" aria-labelledby="draw-preview-title">
      <div className="draw-preview-intro">
        <p className="eyebrow">Try it before you start</p>
        <h2 id="draw-preview-title">A little taste of the surprise.</h2>
        <p>You’re Sam in this sample exchange. Reveal your match, then peek at their wish list.</p>
        <details className="draw-preview-details"><summary>Meet the sample group</summary>
        <ul className="draw-preview-people" aria-label="Sample participants">{PEOPLE.map(name => <li key={name}>{name}{name === "Sam" && <span> · you in this demo</span>}</li>)}</ul>
        <p className="small muted">Fictional names. No sign-in or real celebration needed. Sam and Alex are excluded from drawing each other.</p>
        <Link className="link" href="/how-it-works">Read the full setup guide</Link>
        </details>
      </div>
      <div className="draw-preview-card" id="sample-draw-card" tabIndex={-1} role="group" aria-label="Sample Secret Santa draw">
        <p className="eyebrow">Sample celebration · $25 budget</p>
        <div ref={actionButton}><SecretSantaReveal key={sampleRun} members={PEOPLE.map(name=>({id:name,name}))} selfId="Sam" request={reveal}
          onComplete={match=>setRecipient(match.name)}
          onError={()=>setError("The sample couldn’t load. You can still explore the setup guide below.")}
          renderWishLink={match=><button type="button" className="btn" aria-expanded={showWishes} aria-controls="sample-wishes" onClick={()=>setShowWishes(v=>!v)}>{showWishes?'Hide':'Open'} {match.name}’s sample wish list</button>}/></div>
        {error && <p className="note err" role="alert">{error}</p>}
        {recipient && <>
          <div id="sample-wishes" hidden={!showWishes}>
            <ul className="draw-preview-wishes">{(WISHES[recipient] || []).map(([name, note]) => <li key={name}><strong>{name}</strong><span>{note}</span></li>)}</ul>
            <p className="tiny muted">Illustrative wishes. In your real group, each participant chooses their own gifts and adds links or preferences.</p>
          </div>
          <div className="row"><Link className="btn" href="/new?occ=0">Create my Secret Santa</Link><button className="link" type="button" onClick={reset}>Reset sample</button></div>
        </>}
      </div>
    </section>
  );
}
