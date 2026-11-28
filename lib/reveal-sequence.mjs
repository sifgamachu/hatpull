export const REVEAL_DURATION = 2800;
export const DRUM_DURATION = 2400;
export function revealGlimpses(members, selfId) {
  const seen = new Set();
  const people = members.filter(m => !m.kid && !seen.has(m.id) && seen.add(m.id))
    .map(m => ({id:m.id,name:m.name.trim(),parts:m.name.trim().split(/\s+/u)})).filter(m => m.name);
  const firstCounts = new Map(); people.forEach(m => {const key=m.parts[0].toLowerCase();firstCounts.set(key, (firstCounts.get(key) || 0) + 1);});
  // Roster decoration is independent of assignments and exclusions. Count the
  // full public adult roster before hiding self so both platforms label alike.
  return people.filter(m => m.id !== selfId).slice(0,6).map(m => firstCounts.get(m.parts[0].toLowerCase()) === 1 ? m.parts[0] : m.name);
}
export function verifiedReveal(receipt, { groupId, round, memberId, receiverId }) {
  if (!receipt || receipt.group_id !== groupId || receipt.round !== round || receipt.member_id !== memberId ||
    receipt.receiver?.id !== receiverId || receipt.drawn !== true || typeof receipt.receiver?.name !== 'string' || !receipt.receiver.name.trim()) throw Error('draw_changed');
  return { id: receipt.receiver.id, name: receipt.receiver.name, receipt };
}
// One in-flight request. Skip only shortens presentation; it cannot invent a match.
export function createRevealSequence({ request, change, duration = REVEAL_DURATION,
  schedule = (fn, ms) => { const t = setTimeout(fn, ms); return () => clearTimeout(t); }, requestTimeoutMs = 30000 }) {
  let run = 0, active = false, disposed = false, delayDone = false, match;
  let clear = () => {}, clearRequest = () => {};
  function complete() {
    if (!active || disposed || !delayDone) return;
    if (match) { active = false; clear(); clearRequest(); change({ phase: 'revealed', match }); }
    else change({ phase: 'waiting' });
  }
  return {
    start(instant = false) {
      if (active || disposed) return false;
      active = true; const current = ++run; delayDone = instant; match = null;
      change({ phase: instant ? 'waiting' : 'pulling' });
      clearRequest = schedule(() => {
        if (!active || disposed || run !== current) return;
        active = false; clear(); change({ phase: 'error', error: Error('reveal_timeout') });
      }, requestTimeoutMs);
      if (!instant) clear = schedule(() => { delayDone = true; complete(); }, duration);
      Promise.resolve().then(() => active && !disposed && run === current ? request() : null).then(value => {
        if (!active || disposed || run !== current || !value) return;
        match = value; complete();
      }, error => {
        if (!active || disposed || run !== current) return;
        active = false; clear(); clearRequest(); change({ phase: 'error', error });
      });
      return true;
    },
    skip() { if (active) { clear(); delayDone = true; complete(); } },
    cancel() { run++; clear(); clearRequest(); if (active && !disposed) change({ phase: 'ready' }); active = false; match = null; },
    dispose() { disposed = true; run++; active = false; clear(); clearRequest(); match = null; },
  };
}
