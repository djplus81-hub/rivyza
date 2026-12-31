# RIVYZA browser upgrades — 2026-12-31

Scope: no changes to mobile app, gift catalog/assets/playback timings, WARX scoring, payments, or balances. All coins remain test/demo only.

## New web features
- Discovery: secure public post/video/hashtag search; recent hashtag trends; optional browser-local signals (explicit likes, saves, hide); disabled by default and resettable. All feed tabs use RLS-aware discovery RPC and fail closed on failure.
- LIVE Events: future date/time, title, cancellation, RSVP, calendar export with 15-minute alert. Automatic push scheduling is deliberately disabled until verified and configured; no notifications are sent merely by deploying.
- RIVYZA Studio: authenticated host-only ended LIVE history, duration, likes, gift senders, test-gift counts and >=1,000 event markers. These are not videos; no capture, recording or clip publication yet.
- LIVE participation: polls + moderated Q&A in existing LIVE options, authenticated LiveKit identity, one vote/account, ephemeral session state and no payment interaction.
- Free fan clubs and opt-in video replies; creator permission enforced by SQL, linked video response and side-by-side viewer (original muted) without copying underlying media. This is not a fully composited recorded duet.
- Moderation: host-only literal filter and slow mode, verified persisted message transport, clear report/appeal feedback. No automatic account-level sanctions or new birthdate collection.

## SQL / release
Apply reviewed additive migrations in order: `RIVYZA_LIVE_EVENTS.sql`, `rivyza_free_community.sql`, `RIVYZA_DISCOVERY.sql`, `RIVYZA_LIVE_CHAT_CONTROLS.sql`. Use a test database first (isolated SQL fixtures used during implementation). Do not deploy on an active LIVE. Verify auth and cross-account permission behavior before public launch. Keep `RIVYZA_EVENTS_PUSH_ENABLED`/`NEXT_PUBLIC_RIVYZA_EVENTS_PUSH_ENABLED` unset until opt-in reminders, hosting scheduling, VAPID and delivery tests are ready. No scheduled push dispatch or charges are configured by this change.

Run `node --test tests/web-upgrade/*.test.mjs` and `npm ci && npm run build`. Validate on independent authenticated host and viewer devices. Pending: consent-gated LiveKit Egress/recording and private clip lifecycle/editor; full exported duet/recording; creator analytics beyond existing stats; age verification/minor and parent controls; account-wide safety enforcement and audit; automated push reminder delivery. No public-launch readiness implied.
