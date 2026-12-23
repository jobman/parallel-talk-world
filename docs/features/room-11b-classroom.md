# Room: Кабінет 11-Б (Math Classroom & Youth Book Covers)

[← Back to Features](../index.md)

**Status:** NEW

## Overview

A cozy nostalgic math classroom with a chalkboard, formulas painted on the walls, and desks where classmates can sit together to talk. Features an interactive **Youth Book Cover Gallery** — nostalgic book covers from our school years that guests can open, zoom, and reminisce about. Sitting at neighboring desks tightens spatial audio rolloff so small desk chats stay crisp.

## Pros & Cons

### Pros
- Instantly recognizable classroom vibe for 11-B alumni.
- Book covers act as effortless *"omg I read that!"* conversation starters without needing a moderator.
- Desk seating snaps avatars into neat spots so nobody piles awkwardly on top of each other.

### Cons
- Requires collecting and optimizing the book cover images before the event.
- Classroom layout needs to fit desks + walkable aisles cleanly for up to ~10–20 visitors.

## Alternatives

- **Clickable wall/shelf gallery + modal zoom (recommended):** Simple static WebP thumbnails on the wall that open full-size with a short caption/year.
- **Synced "shared look" per desk:** Clicking a book highlights or pops it up for everyone sitting at the same desk cluster.
- **Optional chalkboard doodle / quick math joke later:** Fun bonus interaction if time allows after core MVP.

## Constraints

- **UI language:** **100% Ukrainian** captions, seat prompts, and modal controls.
- **Assets & base path:** Keep book cover thumbnails compressed (WebP, lazy-load full image on click) under `/parallel-talk-world/` or a free external bucket (mind image copyright and repo size).
- **Audio tuning:** Apply tighter `rolloffFactor` / subtle desk-cluster damping when avatars sit at neighboring desks so parallel table conversations don't bleed.
- **Scale (up to 20, ~10 typical):** Keep enough desk seats + standing room for a full group drop-in while keeping walkways 2–3 avatars wide.
