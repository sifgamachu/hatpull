# Phone-first layout QA — 2026-11-28

## Changes

The approved phone-layout update applies shared responsive rules to the website and the native app. Website controls have phone-sized tap targets and 16px form text, tabs reveal the current selection, long content wraps, narrow product grids use one column, and dialogs fit the visual viewport. The gift cart uses less nested padding and larger action targets. A short landscape viewport and focused form fields suppress the floating gift dock.

Native shared page/card spacing, wrapping rows, form sizing, bottom navigation, keyboard avoidance, sheet scrolling and celebration tabs were updated. Gift Finder uses one product column on narrow screens or with enlarged system text. The active celebration tab scrolls into view without moving the page. Create, wish lists and hub screens use the same phone layout conventions.

## Validation completed

- Native lint and TypeScript passed; 164 tests passed, zero failures or skips.
- Website regression suite: 133 tests passed, zero failures or skips.
- Expo iOS and Android production exports succeeded.
- Browser UI walkthrough used the real components with isolated fictional organizer/guest data, never production participants.
- Native React Native Web screens exercised at 320, 393 and 430px widths: sign-in, Celebrations, group Overview, My wish list, Everyone's wishes, Messages, Invite people, Wish lists, Gift Finder/preferences/store choice, cart, Friends and the first create step. A long-title gift was saved and read back. Guest name selection and confirmation were checked separately; organizer controls stayed hidden.
- Website screens exercised at 320, 393 and 430px widths: landing page, navigation/account overlays, sign-in, creation entry, celebration overview, wish list, invitation, hubs, gift preferences, store controls, cart, app download, privacy, network help and FAQ.
- Final cart rechecked at 320 and 430px, and at 871x320 landscape. Its footer remained scrollable and reachable. Invite people's selected tab was visible immediately after navigation.
- Shared page, field, button and dialog components were audited for remaining routes. This is shared-template coverage, not a claim that every possible data state was manually visited.

## Test limits

These are responsive-browser and automated checks, not physical iPhone/Android certification. Real-device keyboard, VoiceOver/TalkBack, dynamic text and OS-specific safe-area behavior still merit a device smoke test. Native production exports/builds do not prove those behaviors.

Local fixture limitations included unavailable Vercel analytics and absent Amazon metadata, plus an intentionally small mock eBay catalog. These were local fixture responses, not production outages. No real invitations, purchases or production data deletions occurred.

## Release candidate

- iOS 1.0.1 (16): EAS d4a714e6-1996-44ca-9c11-351b136d2125, signed build completed and uploaded to App Store Connect for processing.
- Android 1.0.1 (10): EAS 270583ef-89eb-4014-adf0-baa2927c3a6d. Check final build receipt for status; this does not imply Google Play availability.
- Apple review and website deployment results are recorded separately after final verification. Build 15 predates these phone-layout changes.
