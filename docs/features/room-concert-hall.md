# Room: Актовий зал (Concert Hall & Memories)

[← Back to Features](../index.md)

**Status:** NEW

## Overview

The first unlocked nostalgia checkpoint: a virtual school concert hall with a stage, seating, and walls lined with clickable **painting frames** showing pre-uploaded throwback photos. Features:
- **Principal Speech:** On first entry, a fictional, overly motivational Principal avatar delivers a short scripted speech.
- **Room Progress Bar:** Tracks the current state of the speech / video sequence.
- **Synced Video Screening:** Pre-uploaded reunion clips play in sync for everyone inside the hall.
- **Stage Broadcast:** Host standing on stage can override proximity falloff for announcements or toasts.

## Pros & Cons

### Pros
- Strong emotional opening anchor that brings the group together right after registration.
- Combines throwback photo gallery, synced screening, and humor (Principal speech) in one iconic room.
- Progress bar keeps everyone oriented on what's playing or coming next.

### Cons
- Photos and videos need curation, resizing, and compression before the party.
- `public/` is open on the internet and committed to git — privacy consent and copyright rules apply.
- Browser autoplay rules and multi-viewer video sync add edge cases to test before event night.

## Alternatives

- **Static WebP photo frames + YouTube unlisted embeds:** Gallery thumbnails on walls with click-to-zoom lightbox; videos via YouTube IFrame API with distance-based `setVolume()`. Keeps git small and Orion bandwidth low, though iframes can't route through Web Audio `PannerNode` and may hit ads/embed blocks.
- **Free external bucket/CDN (e.g., Cloudflare R2) + native `<video>`:** Drop compressed photos/videos into a bucket + JSON manifest. True HRTF spatial audio, ad-free, zero git bloat — needs bucket setup + CORS.
- **Host LiveKit screen-share:** Perfectly synced playback routed through LiveKit spatial audio, but consumes extra LiveKit free-tier minutes and relies on one host tab staying alive.

## Constraints

- **Scale (up to 20 viewers, ~10 typical):** Show small photo thumbnails on walls and lazy-load full-res images on click. Avoid serving heavy video straight from Orion (`20 × 2–4 Mbps` spikes egress) — prefer external CDN/bucket or embeds.
- **Privacy & public repo:** Do **not** commit large or copyrighted videos into git/`public/`; confirm group consent for photos.
- **Sync & progress bar:** Broadcast `{videoId, playing, positionSec, updatedAt}` and room progress state over LiveKit Data Channels (zero extra backend).
- **Autoplay & audio mix:** Unlock media playback during the registration click; cap clip volume below voice unless **Stage Broadcast** is active.
- **UI language:** **100% Ukrainian** labels, speech captions/dialogs, and controls.
