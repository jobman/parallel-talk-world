# Memories Room (Photos & Mini Cinema)

[← Back to Features](../index.md)

**Status:** NEW

## Overview

A dedicated nostalgia room on the 2D map where we can drop photo and video assets — displayed as framed pictures on a gallery wall (walk up or click to zoom) alongside a **mini cinema with chairs** where classmates can sit together to watch throwback clips with proximity sound.

## Pros & Cons

### Pros
- Huge 15th reunion nostalgia centerpiece and natural icebreaker for arriving guests.
- Chairs in front of the screen create a fun visual cluster where people naturally gather and react together.
- Flexible enough to mix graduation photos, slideshows, and video clips in one zone.

### Cons
- Photos and videos need curation, resizing, and compression before the party.
- `public/` is open on the internet and committed to git — privacy consent and copyright matter.
- Browser autoplay rules and optional multi-viewer video sync add extra edge cases.

## Alternatives

- **Static WebP gallery + YouTube/unlisted embeds for Cinema:** Compressed images on the wall with a click-to-zoom lightbox; videos played via YouTube IFrame API with distance-based `setVolume()`. Keeps git small and Orion bandwidth low, but no true HRTF stereo panning on iframes and possible ads or embed blocks.
- **External storage/CDN (e.g., Cloudflare R2 / S3) + JSON manifest:** Drop photos and videos into a bucket and list them in a manifest file. Native `<video>` routes cleanly into Web Audio `PannerNode` for true spatial sound, ad-free, and zero git bloat — requires bucket setup + CORS.
- **Live user uploads during the event:** Fun way for classmates to share fresh photos live, but needs backend storage, upload limits, and basic moderation (heavier than a static-first MVP).

## Constraints

- **Scale (~20 users):** Show small thumbnails on the wall and lazy-load full-res images on click. Avoid streaming heavy uncompressed video straight from Orion (`20 × 2–4 Mbps` spikes egress fast) — prefer compressed WebM/MP4 on a CDN/bucket or embeds.
- **Privacy & public repo:** Everything inside `public/` is publicly accessible and lives in git history — get group OK on photos and avoid committing large or copyrighted videos into the repo.
- **Base path & assets:** Any local gallery images/thumbnails must use relative paths or the `/parallel-talk-world/` prefix.
- **Cinema UX & audio mix:** Unlock media playback on the initial "Enter" click (autoplay policy) with a fallback play/unmute control; cap cinema volume below voice level so people sitting in the chairs can still talk.
- **Chairs & sync:** Snap-to-chair seats facing the screen keep avatars organized; optional shared `{videoId, playing, positionSec, updatedAt}` sync over LiveKit data channels lets everyone watch together.
