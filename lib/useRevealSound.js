"use client";
import { useEffect, useRef, useState } from 'react';
import { createRevealAudio } from './reveal-audio.mjs';
const SOUND_KEY = 'hatpull.reveal.sound';
export function useRevealSound() {
  const audio = useRef(null);
  const [sound, setSound] = useState(true), [notice, setNotice] = useState('');
  useEffect(() => {
    let enabled = true;
    try { enabled = localStorage.getItem(SOUND_KEY) !== 'off'; } catch {}
    setSound(enabled);
    const engine = createRevealAudio({ onStatus(status) {
      setNotice(status === 'playing' ? 'Sound started. Adjust your media volume if it’s quiet.' : status === 'playing_fallback'
        ? 'Sound started. If it’s quiet, check media volume or your phone’s Silent Mode.'
        : 'Sound couldn’t start. Check your volume, then tap Test sound.');
    } });
    engine.setEnabled(enabled); engine.warm(); audio.current = engine;
    const stop = () => { if (document.hidden) engine.stop(); };
    document.addEventListener('visibilitychange', stop);
    return () => { audio.current = null; engine.dispose(); document.removeEventListener('visibilitychange', stop); };
  }, []);
  function toggle() {
    const next = !sound; audio.current?.setEnabled(next); if(next) void audio.current?.unlock(); setSound(next); setNotice('');
    try { localStorage.setItem(SOUND_KEY, next ? 'on' : 'off'); } catch {}
  }
  function testSound() { if (sound) void audio.current?.play('drum', 2400, {gesture:true}); }
  return { audio, sound, toggle, testSound, notice };
}
