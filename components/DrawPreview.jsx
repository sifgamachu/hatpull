"use client";
import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { drawNames } from "@/lib/core";

const PEOPLE = ["Sam", "Alex", "Jordan", "Riley"];
const WISHES = {
  Jordan: [["A board game", "Something we can play together"], ["Coffee beans", "Whole bean, medium roast"]],
  Riley: [["A notebook", "Dotted pages, any color"], ["Warm socks", "Size medium, wool-free"]],
};

export default function DrawPreview() {
  const [recipient, setRecipient] = useState(null);
  const [showWishes, setShowWishes] = useState(false);
  const [error, setError] = useState("");
  const actionButton = useRef(null);
  const restoreFocus = useRef(false);
  useEffect(() => {
    if (!recipient && restoreFocus.current) {
      restoreFocus.current = false;
      actionButton.current?.focus();
    }
  }, [recipient]);
  function reveal() {
    try {
      const result = drawNames(PEOPLE, [{ a: "Sam", b: "Alex" }, { a: "Alex", b: "Sam" }]);
      if (!result?.Sam) throw new Error("No sample match");
      setRecipient(result.Sam); setShowWishes(false); setError("");
    } catch { setError("The sample couldn’t load. You can still explore the setup guide below."); }
  }
  function reset() { restoreFocus.current = true; setRecipient(null); setShowWishes(false); setError(""); }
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
        <div className="draw-preview-result" role="status" aria-live="polite" aria-atomic="true">
          {recipient ? <><p>Sam is getting a gift for</p><strong>{recipient}</strong><p className="small">Your match is someone else, and the couple exclusion is respected.</p></> : <><span className="draw-preview-gift" aria-hidden="true">🎁</span><p>Your sample match is ready to reveal.</p></>}
        </div>
        {error && <p className="note err" role="alert">{error}</p>}
        <button ref={actionButton} className={recipient ? "btn ghost" : "btn"} type="button"
          aria-expanded={recipient ? showWishes : undefined} aria-controls={recipient ? "sample-wishes" : undefined}
          onClick={recipient ? () => setShowWishes(v => !v) : reveal}>
          {recipient ? `${showWishes ? "Hide" : "Open"} ${recipient}’s sample wish list` : "Reveal sample match"}
        </button>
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
