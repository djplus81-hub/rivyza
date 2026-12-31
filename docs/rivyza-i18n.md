# RIVYZA internationalization

## Release 1: consistent Spanish and English

- The canonical preference is `rivyza-language`. The app, LIVE and Control Center use the shared locale helper. Legacy storage keys are recognized, but cannot override the canonical choice. Private calls use the same app language. Spanish remains the default with no explicit choice.
- The main English dictionary has 602 distinct keys; the source fixes visible interface copy, accessibility labels, feedback, dates and country names. User content and server-provided free text remain original.
- `es` and `en` are the only enabled public locales. The catalog is prepared for Simplified Chinese (`zh-Hans`) and Hebrew (`he`, RTL) but neither is advertised in the selector until the required coverage and layout checks pass.

## Staged language resources

`app/locales/zh-Hans.json` and `app/locales/he.json` contain the 1,473 exact English canonical keys in `scripts/i18n-inventory.json` from static bilingual literals, including the corrected English UI copy. The JSON files are not imported into the public bundle yet. Keep gift catalog names, gift IDs, coin prices, assets, user content, transport/API identifiers, and real-money feature flags out of translation changes. Locale identifiers and literal examples are deliberately retained.

Static inventory does **not** equal complete UI coverage. Templated messages, nested language branches, single-language labels, errors returned by services, plural forms, and disambiguation of identical English keys still need to be addressed.

## Enablement gates for new locales

1. Replace direct UI-copy locale conditionals and per-component dictionaries with shared locale-aware lookup; pass the actual locale rather than only an `es` boolean. Load each new dictionary only when selected so existing phones do not download additional locales.
2. Translate dynamic templates with explicit named placeholders and plural rules. Verify all public/authenticated surfaces and accessible labels; preserve user names, usernames, posts, in-room messages and gift branding. An opt-in user-content translator is a separate feature.
3. Use locale-sensitive number/date/time formatting. Support Hebrew RTL layout deliberately; maintain LTR spatial coordinates for game boards, video/camera controls, editors and effect playback where position matters. Ensure text direction uses auto/bidi isolation for mixed usernames and messages.
4. Test on small mobile and wide viewports in authenticated and unauthenticated states, both host and viewer, with the six games, gift tray, WARX, messages, Studio and privacy controls. Verify no purchase/recharge/withdrawal or private-directory behavior changes.
5. Enable a locale separately only after its complete coverage and layout checks, then verify the production build and actual website. Until then, show only Spanish and English in the selector.

## Regression checks

```sh
node --test scripts/test-rivyza-locale.mjs scripts/test-rivyza-static-copy.mjs scripts/test-rivyza-staged-locales.mjs
node scripts/collect-rivyza-locale-pairs.cjs
node scripts/test-live-domino.mjs
node --test scripts/test-live-chess.mjs
npm run build
```

## Stage 2 checkpoint (2026-12-31)

- Updated both staged catalogs to 1,558 canonical strings, including the new fan-club notifications, hidden posts, direct DJ LIVE, gift display names, and Amor y Amistad seasonal control.
- Connected shared `uiText`/`uiCopy` helpers to the main UI dictionary, LIVE, participation, discovery, fan club, Studio, private calls, and other modules; converted 590 paired literal expressions through a catalog-aware AST pass. Date/number formatting now uses the locale definition in several components. The language chooser is driven by the existing enabled flags.
- Browser bundles split Simplified Chinese (~83 KB uncompressed) and Hebrew (~104 KB uncompressed) into separate lazy chunks. Neither is in the initial ES/EN page manifest. Only the selected, enabled locale loads; both new locales remain disabled publicly.
- 30 regression tests passed and Next.js production build completed with placeholder Supabase settings. No authenticated real-device verification has been performed. This checkpoint is not a claim that new locales are ready.
- Next: propagate actual locale into gaming boards currently using a boolean, localize nested/dynamic templates, country/date/plural strings, all remaining hardcoded strings and branded display labels where appropriate. Verify Hebrew RTL with fixed spatial controls, test all authenticated workflows in both languages, then enable each language individually. Rebase onto current main before any production release. Never change gift identifiers, prices or payments.

## Stage 3 checkpoint (2026-12-31 evening)

- 1,643 canonical entries per staged locale. Actual locale now reaches all six game boards, the feed/OBS previews, Stories and their media editor, discovery, gifts (display only, never IDs/prices), and Control. Known game feedback and named dynamic UI templates are localized; catalog tests preserve placeholders and identifiers. Added language selection on sign-in and password recovery so new visitors can choose a language before joining.
- Stable data attributes replace translated accessibility labels in layout selectors. Hebrew layout preserves usernames and fixed LIVE/video/game coordinates, while dialog and text flow follows RTL.
- 37 local regression tests passed, including server-rendered six game boards in ES/EN/ZH/HE, known game messages, gift names without metadata mutation, and dynamic placeholder preservation. A production build with ES/EN only passed; Chromium mobile (375px) loaded sign-in in ES and EN without page errors.
- In an isolated **test-only** build with both new locale flags on and a fully mocked Supabase account, Chromium rendered sign-in, feed navigation, profile, settings and language chooser in both Simplified Chinese and Hebrew, with correct direction and no horizontal overflow. The latest staged fixes localize switch/level labels, usernames display in LTR, hidden-post settings and the previously identical “Videos/Hashtags” labels. This is not an authenticated production or real LIVE test. The full new-locale end-to-end QA is continuing.
- Main gift catalog has been reconciled with production commit 635ba7931cfbc5d511339a06712e6838ba1cf709, retaining all four newly replaced gifts, 81 total, all current slots and prices, plus current seasonal design. Real purchases remain disabled. Do not promote while a LIVE is active; new locale flags stay false until coverage and integration verification pass. Any later promotion must preserve subsequent main changes.

## Initial four-language release candidate

- ES/EN remain the existing default choices; Simplified Chinese and Hebrew can now be selected before sign-in and from settings. These are initial UI localizations, not a claim that every service message or user-authored post is translated.
- Chromium mobile at 375px with synthetic account and intercepted Supabase/API requests exercised login, persisted language switching, feed, friends, discovery, profile, privacy settings, hidden posts, creator Studio history and detail, alerts, and normal/DJ LIVE lobbies, in both new locales; Hebrew was RTL with no horizontal overflow. The LIVE start buttons were never pressed. Six game boards/known game feedback were separately tested; real authenticated device/LiveKit host and viewer sessions are still outstanding.
- The release candidate keeps language bundle loading on demand and does not alter gift prices, IDs, audio, or real payments. A pre-existing discovery opt-out test mismatch was observed on files identical to main; no discovery logic is changed here.
- Follow-up: continue checking actual authenticated phones and LIVE, translate any remaining dynamic/unmapped interface strings and service errors. Do not translate user-created text or protocol values. Use the previous production commit as the rollback point if a regression occurs.
