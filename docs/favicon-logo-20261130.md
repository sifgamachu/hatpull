# Hatpull search favicon — November 30, 2026

## Change and release boundary

Prepared on `codex/favicon-logo` from published repository base `af0f73c5b401f3387b82532602efe470a81767fe`. The owner requested the existing simple website logo after a Google result for `hatpull.com/app` continued to show the generic globe. The earlier decision to keep the configuration was superseded by this specific implementation request. Public release still requires separate owner approval.

`app/layout.js` now explicitly declares the existing `/icons/hatpull-192.png` as the regular and shortcut favicon, with PNG type and 192×192 size on the regular icon. Its URL is stable, with no query-string version. Existing framework-generated ICO and Apple touch icon remain available. No logo artwork, dependencies, page content, robots rules, DNS, account data or application workflows changed.

Asset SHA-256: `d18a806b86aa697fd146e16aecd45291d9005d73268ee8c07ac913ed0806449a`. Dimensions: 192×192; size: 3,639 bytes. The image was visually checked as the existing red Santa hat and matches the public asset audited earlier today.

## Validation

- Production `npm run build` completed successfully, including compilation, lint/type validation and all 67 static pages.
- Parsed the generated homepage and `/app` HTML: both explicitly declare the 192×192 PNG as `rel=icon` and use its stable URL for `rel=shortcut icon`.
- Local production server passed 11 HTTP checks. `/`, `/app` and `/gift-finder` returned HTTP 200 and the correct declarations for browser and Googlebot user-agent strings, using the production Host header.
- The PNG, legacy ICO and Apple touch icon returned HTTP 200, image content types and no `X-Robots-Tag` restriction. PNG dimensions and digest matched the unchanged source asset.
- Hatpull's existing production-host robots rules permit the homepage and PNG. Its existing localhost/preview crawl block remains intact. An initial check without the production Host header correctly encountered that preview block; the corrected host-specific checks passed.
- `git diff --check` passed. No new regression tests were added for this metadata-only change.

These checks validate the candidate's responses, not a request originating from Google's crawler IPs or Google's eventual icon selection. They do not certify that Google's search results have updated.

## Web/native parity

Reviewed `hatpull-ios/docs/native-web-parity-20261128.md` and the native `app.config.ts` icon declarations. This change affects the favicon Google reads from the website hostname, including its `/app` page. Installed iOS/Android launcher and App Store icons are separate OS assets; native source, behavior and signing configuration are unchanged. No new native exports, signed builds, store submissions or app releases are required for this metadata-only change.

## Publication and Google refresh

Status: tested local candidate; not pushed or deployed. No Search Console indexing request has been made by this task. This candidate excludes the separate, unpublished privacy changes.

After owner approval: publish only this favicon candidate, verify the production homepage and `/app` declarations and PNG response, then request a homepage recrawl in Search Console if authorized and accessible. Do not promise immediate replacement of Google's globe. Google says recrawling can take days to weeks and favicon display is not guaranteed even when the guidelines are met.

Reference: https://developers.google.com/search/docs/appearance/favicon-in-search
