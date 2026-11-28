"use client";
import { useEffect, useRef, useState } from 'react';
import { createRevealSequence, DRUM_DURATION, revealGlimpses } from '@/lib/reveal-sequence.mjs';
import { useRevealSound } from '@/lib/useRevealSound';
import { burst } from '@/lib/ui';

// This same component serves organizers, invitees and the labeled fictional demo.
// Decorative roster slips never receive the assigned recipient. Only the server
// receipt (or the explicit sample request) can put a name on the final card.
export default function SecretSantaReveal({ members, selfId, request, existingMatch, disabled = false,
  waitMessage, onComplete, onError, renderWishLink }) {
  const [snapshot, setSnapshot] = useState(() => existingMatch ? { phase: 'revealed', match: existingMatch } : { phase: 'ready' });
  const [reduce, setReduce] = useState(false), [slips, setSlips] = useState([]), [run, setRun] = useState(0);
  const stage = useRef(null), resultTitle = useRef(null), sequence = useRef(null), requestRef = useRef(request), completeRef = useRef(onComplete), errorRef = useRef(onError);
  const replay = useRef(null), skipParty = useRef(false), partyTimer = useRef(null), startPoint = useRef(null);
  const { audio, sound, toggle, testSound, notice } = useRevealSound();
  const working = snapshot.phase === 'pulling' || snapshot.phase === 'waiting';
  const shown = snapshot.phase === 'revealed';
  useEffect(() => { if (shown && run > 0) resultTitle.current?.focus({preventScroll:true}); }, [shown, run]);
  useEffect(() => { requestRef.current = request; completeRef.current = onComplete; errorRef.current = onError; }, [request, onComplete, onError]);
  useEffect(() => {
    const media = matchMedia('(prefers-reduced-motion: reduce)');
    const update = () => { setReduce(media.matches); if (media.matches) { skipParty.current = true; audio.current?.stop(); sequence.current?.skip(); } };
    update(); media.addEventListener('change', update); return () => media.removeEventListener('change', update);
  }, [audio]);
  useEffect(() => {
    const flow = createRevealSequence({ request: () => replay.current || requestRef.current(), change(next) {
      setSnapshot(next);
      if (next.phase === 'revealed') {
        audio.current?.stop({keepSession:!skipParty.current});
        completeRef.current?.(next.match);
        if (!skipParty.current && !document.hidden) {
          void audio.current?.play('chime', 1100, { catchUp: false });
          partyTimer.current = setTimeout(() => { if (!document.hidden) burst(stage.current); }, 150);
        }
      } else if (next.phase === 'waiting') audio.current?.stop({keepSession:!skipParty.current});
      else if (next.phase === 'error' || next.phase === 'ready') audio.current?.stop();
      if (next.phase === 'error') errorRef.current?.(next.error);
    } });
    sequence.current = flow;
    const cancel = () => { if (document.hidden) { skipParty.current = true; clearTimeout(partyTimer.current); flow.cancel(); audio.current?.stop(); } };
    document.addEventListener('visibilitychange', cancel);
    return () => { flow.dispose(); sequence.current = null; audio.current?.stop(); clearTimeout(partyTimer.current); document.removeEventListener('visibilitychange', cancel); };
  }, [audio]);
  function start(again = false) {
    if (disabled || working) return;
    clearTimeout(partyTimer.current);
    replay.current = again && shown ? snapshot.match : null;
    const instant = reduce || (!!existingMatch && !again);
    skipParty.current = instant;
    if (!sequence.current?.start(instant)) return;
    setSlips(revealGlimpses(members, selfId)); setRun(n => n + 1);
    // Important: invoke play/resume directly inside this user gesture, not in an effect.
    if (!instant) void audio.current?.play('drum', DRUM_DURATION, {gesture:true,keepSession:true});
  }
  function skip() { skipParty.current = true; audio.current?.stop(); sequence.current?.skip(); }
  return <div className={`hat-reveal ${snapshot.phase === 'pulling' ? 'hat-reveal-playing' : snapshot.phase === 'waiting' ? 'waiting' : ''}`} ref={stage}>
    <div className="hat-reveal-toolbar"><button type="button" className="hat-sound" aria-pressed={sound} onClick={toggle}>{sound ? 'Sound on ♪' : 'Sound off'}</button><button type="button" className="hat-sound-test" disabled={!sound || working} onClick={testSound}>Test sound</button></div>
    {shown ? <div className="hat-reveal-result">
      <p className="eyebrow">You’re the Secret Santa for</p><h2 ref={resultTitle} tabIndex={-1} aria-label={`Your Secret Santa match is ${snapshot.match.name}`}>{snapshot.match.name}</h2>
      <p>Keep it between you and the hat.</p>{renderWishLink(snapshot.match)}
      <button type="button" className="hat-replay" onClick={() => start(true)}>Replay the moment</button>
    </div> : <>
      <button type="button" className="hat-stage-control" disabled={disabled || working} aria-label="Tap or swipe up on the hat to reveal your match"
        onPointerDown={e => { startPoint.current = { x:e.clientX,y:e.clientY }; }}
        onPointerUp={e => { const p=startPoint.current; startPoint.current=null; if (p && p.y-e.clientY > 28 && p.y-e.clientY > Math.abs(p.x-e.clientX)*1.4) start(); }}
        onPointerCancel={() => {startPoint.current=null;}} onClick={() => start()}>
      <div className="hat-paper-stage" key={run} aria-hidden="true">
        <div className="hat-halo"/><span className="hat-star one">✦</span><span className="hat-star two">✧</span>
        {snapshot.phase === 'pulling' && slips.map((name, index) => <div key={index} className="hat-flying-slip" style={{'--flight-x':`${slips.length <= 1 ? 0 : (index / (slips.length - 1) - .5) * 180}px`,'--flight-y':`${index % 2 ? -110 : -155}px`,'--flight-tilt':`${(index % 3 - 1) * 14}deg`}}><span>{name}</span></div>)}
        <div className="hat-ready-slip">?</div><img className="hat-reveal-image" src="/reveal/hat.png" alt="" width="184" height="184"/>
        {working && <div className="hat-chosen-slip"><span>♡</span></div>}
      </div></button>
      {!working && <button type="button" className="hat-pull-target" disabled={disabled} aria-label="Pull a name from the hat"
        onPointerDown={e => { startPoint.current = { x:e.clientX,y:e.clientY }; }}
        onPointerUp={e => { const p=startPoint.current; startPoint.current=null; if (p && p.y-e.clientY > 28 && p.y-e.clientY > Math.abs(p.x-e.clientX)*1.4) start(); }}
        onPointerCancel={() => {startPoint.current=null;}} onClick={() => start()}>Pull a name from the hat ↑</button>}
      {working ? <><p className="hat-reveal-status" role="status">{snapshot.phase === 'pulling' ? sound ? 'A drumroll for your person…' : 'Your secret is almost out…' : 'Opening your match. Your match won’t change.'}</p>{snapshot.phase === 'pulling' && <button type="button" className="hat-replay" onClick={skip}>Skip animation</button>}</> : <p className="hat-reveal-hint">{waitMessage || 'Tap or swipe up. Make sure nobody’s peeking.'}</p>}
      {snapshot.phase === 'error' && <p className="hat-reveal-error" role="alert">{/draw_changed/.test(snapshot.error?.message) ? 'The organizer redrew the names. Refreshing your draw…' : 'Couldn’t open your match. Please try again.'}</p>}
    </>}
    {notice && <p className="hat-audio-note" role="status">{notice}</p>}
  </div>;
}
