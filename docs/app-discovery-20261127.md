# App and brand discovery — November 27, 2026

The US Apple lookup endpoint now returns Hatpull (6835235603), version 1.0.0, free, minimum OS 16.4, with hatpull.com as its seller website. `/app` connects the website to that verified listing, while explaining that Android visitors can use the browser and Google Play is not released yet. Homepage, navigation, footer and About link to the new page. The homepage and app page include Apple Smart App Banner metadata.

The visible homepage brand descriptor and share artwork now say “Hatpull · Secret Santa & Wish Lists”. The existing WebSite graph retains Hatpull as the preferred name and adds “Hatpull Secret Santa” and “hatpull.com” as alternate names, following Google’s site-name guidance. No ratings, endorsements or social-account identities have been invented.

Both sitemap formats now list 23 public pages including `/app`; private routes and the picker domain remain separate. This does not resolve or claim resolution of Google Search Console’s sitemap processing failure, nor guarantee ranking or indexing.

Validation: `npx next build` (67 routes), existing search/redirect checks against the local production build, JSON-LD/metadata checks, matching XML/text URL lists, public store-link and region checks, and desktop/mobile browser review. Local Vercel Analytics script 404 is expected outside Vercel; verify it in production.

Sources: https://itunes.apple.com/lookup?id=6835235603&country=us ; https://developers.google.com/search/docs/appearance/site-names
