# RIVYZA gift media storage

The public gift asset bucket is `rivyza-gift-animations` on the RIVYZA Supabase project. Active and former static gift assets migrated from the repository now live under `catalog-v1/`; the currently generated Train HD WebP was also migrated as a complete file. Existing older bucket assets remain in place, including the legacy butterfly.

Use the shared `app/giftStorage.mjs` URL helper for all new gift images, animations, MP4 previews/pilots and sounds. Add new assets through Supabase Storage rather than GitHub. Upload to a new, unique filename; files under the catalog prefix are immutable and have long cache lifetime. Verify content type, bytes, publicly accessible URL, CORS, and original animation duration/alpha/audio before changing the catalog. Never store user data in this public bucket or expose service-role keys. The old /gifts URLs redirect to the new bucket temporarily (HTTP 307) for compatibility.

`gift-storage-manifest.json` documents the original paths, bytes and Git blob hashes (or SHA256 for the generated Train HD file). This is metadata only, not a backup of the media. Gift price, slot, names, animation durations and SFX stay unchanged.
