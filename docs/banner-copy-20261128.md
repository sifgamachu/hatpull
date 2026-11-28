# Download and Black Friday banners — November 28, 2026

The dismissible bottom download bar now says “Download the app” and “Everything you need for Secret Santa.” Its blue pill uses uppercase DOWNLOAD. It retains the direct Hatpull US App Store destination, invitation opening, session dismissal, safe-area spacing, Android/standalone exclusions, and hiding during input focus or modal dialogs. No native binary or review prompts change.

The Black Friday strip remains above the header and keeps its November 30 expiry. It now includes separate tagged destinations for the sale, regular Prime trial, and Prime for Young Adults. Copy distinguishes the regular 30-day trial from the 50% young-adult membership discount. A visible note states US eligibility, paid renewal after a trial, and affiliate links. Every external link retains sponsored/nofollow/noopener attributes through AFF_REL.

Official sources checked November 28, 2026:
- Sale through November 30: https://www.aboutamazon.com/news/retail/amazon-black-friday-cyber-monday-deals-2026
- Regular Prime 30-day trial for eligible customers: https://www.aboutamazon.com/news/retail/prime-big-deal-days-2026-best-deals-amazon
- Prime for Young Adults, ages 18–24, 50% membership pricing: https://www.aboutamazon.com/news/retail/amazon-prime-for-young-adults
- Membership renewal after trial: https://www.aboutamazon.com/news/retail/how-to-sign-up-for-a-prime-membership

No database, API, credentials, pricing, or paid advertising settings change. Revert the four component/style files from this commit to restore the previous copy.

Validation: production `npx next build` passed; `git diff --check` passed; targeted assertions verified all three Amazon destinations retain `hatpull-20` and the sale disappears at its cutoff. Chrome visual checks covered 393px and 320px widths with an explicit iPhone Safari user agent, scrolling and dismissal surviving reload. This is emulation, not a physical-iPhone Safari test. Local-only Vercel Analytics 404 warnings do not occur on the Vercel endpoint and are unrelated to these components. No new tests were added for these copy/style changes.
