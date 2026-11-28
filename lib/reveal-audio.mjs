// Resume is invoked synchronously from a tap/swipe, before fetching or awaiting.
// A late decode/resume never plays an old beat or survives cancellation/navigation.
export function createRevealAudio({
  contextFactory = () => new (window.AudioContext || window.webkitAudioContext)(),
  fetchAudio = async path => { const r = await fetch(path); if (!r.ok) throw Error('audio_unavailable'); return r.arrayBuffer(); },
  getAudioSession = () => typeof navigator === 'undefined' ? null : navigator.audioSession,
  now = () => performance.now(),
  onStatus = () => {},
} = {}) {
  let context, gain, enabled = true, disposed = false, generation = 0;
  const buffers = new Map(), sources = new Set();
  let playbackSession, previousSessionType;
  function requestPlaybackSession() {
    if (playbackSession) return true;
    try {
      const session = getAudioSession();
      if (!session || !('type' in session)) return false;
      const previous = session.type;
      session.type = 'playback';
      if (session.type !== 'playback') return false;
      playbackSession = session; previousSessionType = previous; return true;
    } catch { return false; }
  }
  function restoreSession() {
    if (!playbackSession) return;
    try { if (playbackSession.type === 'playback') playbackSession.type = previousSessionType; } catch {}
    playbackSession = null; previousSessionType = undefined;
  }
  function setup() {
    if (disposed) throw Error('audio_disposed');
    if (!context) {
      context = contextFactory(); gain = context.createGain();
      gain.gain.value = enabled ? 0.9 : 0; gain.connect(context.destination);
    }
    return context;
  }
  function load(kind) {
    if (!buffers.has(kind)) {
      const ctx = setup();
      const task = fetchAudio(`/reveal/hatpull-${kind === 'drum' ? 'drumroll' : 'reveal'}.wav`)
        .then(data => ctx.decodeAudioData(data.slice(0)));
      buffers.set(kind, task);
      task.catch(() => { if (buffers.get(kind) === task) buffers.delete(kind); });
    }
    return buffers.get(kind);
  }
  function stop({ keepSession = false } = {}) {
    generation++;
    for (const source of sources) { try { source.stop(); source.disconnect(); } catch {} }
    sources.clear();
    if (!keepSession) restoreSession();
  }
  return {
    warm() { try { void Promise.all([load('drum'), load('chime')]).catch(() => {}); } catch {} },
    setEnabled(value) { enabled = !!value; if (gain) gain.gain.value = enabled ? 0.9 : 0; if (!enabled) restoreSession(); },
    unlock() { try { return setup().resume().catch(() => {onStatus("blocked");}); } catch { onStatus("unavailable"); return Promise.resolve(); } },
    play(kind, windowMs, { stretch = false, catchUp = true, gesture = false, keepSession = false } = {}) {
      stop({keepSession:true});
      if (disposed || !enabled) return Promise.resolve(false);
      // Safari 17+ uses ambient audio by default. Request media playback only
      // from an enabled user gesture; retain it through the drum/chime handoff.
      if (gesture) requestPlaybackSession();
      const current = generation, began = now();
      let ctx, resume;
      try { ctx = setup(); resume = ctx.resume(); } catch { restoreSession(); onStatus('unavailable'); return Promise.resolve(false); }
      return Promise.all([resume, load(kind)]).then(([, buffer]) => {
        const elapsed = now() - began;
        if (disposed || !enabled || current !== generation || elapsed >= windowMs) {
          if (current === generation && !keepSession) restoreSession();
          return false;
        }
        if (ctx.state !== 'running') { restoreSession(); onStatus('blocked'); return false; }
        const rate = stretch ? buffer.duration / (windowMs / 1000) : 1;
        const offset = catchUp ? elapsed * rate / 1000 : 0;
        if (offset >= buffer.duration) { if (!keepSession) restoreSession(); return false; }
        const source = ctx.createBufferSource(); source.buffer = buffer;
        source.playbackRate.value = rate; source.connect(gain); sources.add(source);
        source.onended = () => { sources.delete(source); source.disconnect(); if (!sources.size && !keepSession && current === generation) restoreSession(); };
        source.start(0, offset); source.stop(ctx.currentTime + Math.min((buffer.duration - offset) / rate, (windowMs - elapsed) / 1000));
        onStatus(playbackSession ? 'playing' : 'playing_fallback'); return true;
      }).catch(() => { if (!disposed && current === generation) { restoreSession(); onStatus('unavailable'); } return false; });
    },
    stop,
    dispose() { disposed = true; stop(); if (context) void context.close().catch(() => {}); },
  };
}
