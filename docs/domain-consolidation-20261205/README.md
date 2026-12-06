# Hatpull domain consolidation — December 5, 2026

The owner authorized directing the old sites to hatpull.com and explicitly confirmed moving Online Name Picker under Hatpull while retaining its tool. Other company sites are outside this migration.

## Changes

- Online Name Picker root and /name-picker permanently redirect to https://hatpull.com/name-picker. Its guide and other public paths retain their corresponding paths on Hatpull.
- Hatpull serves the picker and guide directly. Canonicals, Open Graph URLs, structured data, navigation, both sitemap formats, and public network guidance use the consolidated destination.
- The existing __hatpull_moved marker bypasses older cached reverse redirects; the existing client component removes it after arrival. URL queries are preserved.
- The exact /recover-picker-list page remains on the old picker origin, with noindex/nofollow, so users can explicitly copy browser-saved names. It reads only hatpull.picker and never writes/deletes storage or uploads names. It does not access account tokens or celebration data.
- The old Secret Santa redirects and legacy API/callback compatibility are retained. No database, DNS, email or authentication configuration changed.
- Hatpull and Online Name Picker already serve the identical 192x192 red-hat PNG, SHA-256 d18a806b86aa697fd146e16aecd45291d9005d73268ee8c07ac913ed0806449a, HTTP 200 and matching favicon declarations. No favicon artwork/configuration change is necessary. Google controls when its cached icon is refreshed.

## Checks

- 172 regression tests passed; three additional recovery-component tests passed against the actual compiled component (fictional saved text, explicit copy, wrong origin, absent/malformed/blocked storage).
- Production build passed: 68 static pages, compilation and framework lint/type validation.
- Local production HTTP checks passed: legacy and www routes, matching destinations and query strings, 25 identical XML/text sitemap URLs, canonical metadata/structured data, recovery noindex, crawler exclusions, icons/audio and native association files, legacy API reachability, security headers/fonts and social images.
- Browser QA: fictional three-name spin, winner removal, saved two-name list and setting after reload. Phone viewport 390x844 showed content width 375 without horizontal overflow; recovery explanation and link were usable. Actual audible playback on a physical phone was not retested.
- The old-origin recovery effect was verified in an isolated fixture harness. No real browser-saved names, private invitation records or user accounts were opened.
- git diff --check passed.

## Native/web boundary

Reviewed the native action matrix, RouteScreen.tsx, routing.ts and app.config.ts. The generic name-wheel tool has no native screen in the current action matrix; that pre-existing gap is not expanded by this host consolidation. It remains accessible in the browser. Both iOS association paths and Android intent paths exclude /name-picker and /random-name-picker-guide, so these pages are not claimed as native celebration screens.

Existing organizer/guest app routes, saved fields, role permissions, private draws, reservations and backend contracts are unchanged. HTTP checks use fictional group/guest paths and retain queries. No new iOS/Android source, exports, signed builds, TestFlight upload, store submission or app release is part of this website-only routing change.

## Release and Google state

Candidate prepared from origin/main 0682dc872071349bac37f40bfacc78e20ad3f66d. Publication and production verification will be recorded in the workspace release receipt.

Google Search Console secretsantageneratorapp.com -> hatpull.com is prepared but not submitted. Automatic approval review blocked VALIDATE & UPDATE and asked for exact submission approval; the owner's reply asked for an explanation, not confirmation. Do not claim migration acceptance. Online Name Picker must not be submitted before its redirects are deployed; follow Google's advice to stagger multiple domain moves if necessary. No change was made to any unrelated Search Console property.

Keep the old domains and permanent redirects for at least a year, preferably indefinitely for shared links. Do not delete browser storage or remove compatibility paths as migration cleanup.

References:
- https://support.google.com/webmasters/answer/9370220
- https://developers.google.com/search/docs/crawling-indexing/site-move-with-url-changes
- https://developers.google.com/search/docs/appearance/favicon-in-search
