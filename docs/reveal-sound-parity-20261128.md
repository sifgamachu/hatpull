# Hat reveal and sound parity — 2026-11-28

## Scope and behavior

The published website had no reveal audio and used a text spinner in the celebration dashboard. Its public name-picker wheel also had no sound. The installed app uses a paper-slip hat reveal, so the website now uses one shared `SecretSantaReveal` component for the organizer, invited participant, and explicitly fictional public sample.

- Tap or swipe upward on the hat, or tap **Pull a name from the hat**.
- Public roster first names briefly emerge from the hat. These decorative slips do not receive the assigned recipient, do not consult exclusions, and omit child lists and the current participant. Duplicate first names are counted case-insensitively across the full public adult roster (including self) and use the full public roster name, matching the native presentation.
- The original Hatpull drumroll runs for 2.4 seconds. The reveal has a 400 ms quiet beat before the verified name, short chime, and existing 140-particle confetti burst.
- The animation and reveal request run concurrently. A fast response waits for the animation; a slow response shows a waiting state. No animation result selects or changes the assignment.
- The organizer and invited participant use the same rendering and server receipt checks. Existing authorization, account ownership, hidden assignments, and round checks are unchanged.
- The reveal is the first celebration card, before details and the participant’s own wish list. After an explicit reveal/replay, keyboard focus moves to the name heading without scrolling; the heading is not also repeated by a separate live announcement. Previously revealed page loads do not steal focus.
- A live draw opens the hat for everyone at its scheduled time. Each person taps to start sound and reveal their own match; countdown completion does not autoplay audio or call reveal automatically.
- Previously revealed matches open quietly. **Replay the moment** reuses that exact match and makes no new draw/reveal request.
- Sound starts on by default, with **Sound on/off** and **Test sound** controls. An explicit mute is saved locally and remains respected. Loading a page only preloads the audio; it never plays it.
- Audio-context resume happens inside the tap/swipe handler before asynchronous loading. Delayed loads seek into the remaining drumroll; expired, cancelled, muted, hidden-page, or unmounted cues cannot start late. A blocked audio device leaves the reveal usable and offers a visible sound-check hint.
- On supporting Safari versions, an enabled pull or **Test sound** gesture requests `navigator.audioSession.type = 'playback'` so the ringer switch does not mute Web Audio. The previous type is preserved across the drum/quiet-beat/chime sequence and restored after the chime, mute, cancel, failure, background, or unmount. Another audio owner’s later type change is not overwritten. Unsupported browsers retain normal Web Audio with a media-volume/Silent Mode hint; no looping-silence workaround is used. [WebKit’s documented iOS 17 behavior](https://bugs.webkit.org/show_bug.cgi?id=237322#c6) informed this fix.
- Reduced motion shows the server-confirmed match without the animation, sound sequence, or confetti. **Skip animation** removes presentation delay while still requiring the verified receipt. A failed/stalled request is retryable.
- The standalone public name-picker wheel also plays the original drumroll, stretched to its existing spin duration, followed by the same chime/confetti. Its selection algorithm is unchanged.

## Files and assets

The original owned Hatpull `hat.png`, `hatpull-drumroll.wav`, and `hatpull-reveal.wav` are copied from the native repository into `public/reveal/`. No third-party sound or image dependency was introduced.

`lib/reveal-audio.mjs` owns playback lifecycle; `lib/useRevealSound.js` owns the visible controls and saved mute; `lib/reveal-sequence.mjs` owns the receipt/animation gate. `components/SecretSantaReveal.jsx` and `app/reveal.css` are the shared phone-first presentation. Dashboard, sample draw, and name picker integrate these helpers.

## Verification

- `npm test`: **155 passed, 0 failed** after the reviewer adjustments, Safari session fix, and picker asset-routing follow-up. Targeted coverage includes 18 reveal/audio tests and 4 middleware-routing tests using Next's actual request/response classes.
- `npx next build`: optimized QA and production-config builds passed. The final production build uses the regular production configuration; fictional-backend previews were separate local QA runs.
- New regression suite covers gesture-time audio unlock, no page-load playback, preloading, late decode offsets, mute, cancellation, background/unmount disposal, playback expiry, nonfatal audio errors, retry, wheel timing, fast/slow receipts, skip/reduced motion, duplicate starts, timeout, and identity/round validation.
- Real isolated PGlite schema test creates a fictional owned group, reveals with the organizer token, claims and reveals a guest, and verifies the distinct authorized receiver identities. Cross-participant receipts and missing credentials are rejected.
- Browser review at 393 px used a separate fictional backend: the guest selected and explicitly confirmed Casey, tested sound, swiped upward on the hat, and received Riley. The browser displayed active audio playback for both the test cue and reveal. Replay kept Riley and did not increase the revealed count. A fresh organizer fixture used the same hat and pull button with active audio playback. A second review verified the hat appears before celebration details/the participant’s wish list, and replay focuses the result heading without changing Riley or incrementing the count. No application errors were observed; localhost-only Vercel analytics 404/preload warnings were noted.
- Both shipped WAV files are parsed as PCM and checked for audible sample energy.
- Public QA entrypoints: `/secret-santa-generator#try-a-draw` (fictional hat flow), `/name-picker` (public wheel). Private organizer and guest dashboard paths require separate fictional authorized fixtures.
- Automated audio checks validate scheduling and samples; they do not prove sound from a physical iPhone speaker or a browser/device with media volume muted. Physical-device listening and VoiceOver/gesture review remain separate verification steps.

## Release boundary

The initial website reveal changes were deployed at `127e8902774a483a9c556a54a2ab7ba17f78ee71`. The live Hatpull demo passed, but live standalone-picker testing found that its middleware redirected `/reveal/*.wav` to Hatpull, where the picker's unchanged same-origin CSP blocked the fetch. The follow-up allows only `/reveal/hat.png`, `/reveal/hatpull-drumroll.wav`, and `/reveal/hatpull-reveal.wav` to remain on the picker origin. Neighboring paths and canonical page/domain redirects remain unchanged; CSP is not relaxed. The follow-up needs deployment and live verification.

This routing follow-up is website-only and requires no native rebuild. A web deployment does not update an installed iOS or Android app. No production data, schema, credentials, assignments, or invitation tokens were changed.
