# Flex Living Documentation

## Tech Stack
- **Next.js (App Router)** for full-stack React, file-based routing, and API routes.
- **React 18** with hooks for the dashboard UI and client-side property page.
- **Tailwind CSS** for rapid UI construction with consistent tokens/colors.
- **TypeScript-ready config** (tsconfig paths, Next types) though most dashboard code is JSX.
- **Lucide icons** for hero/booking affordances.

## Key Design Decisions
1. **Single source of truth via API routes**  
   - `/api/reviews/hostaway` normalizes the mock JSON and groups by property.
   - `/api/reviews/google` proxies Google Places so we can reuse React fetchers on both dashboard and public page.
2. **Local approval workflow**  
   - Approvals persist in `localStorage`, letting ops triage offline while still gating public visibility.
3. **Composable service helpers**  
   - `lib/normalizers/hostaway.ts` focuses on schema consistency.
   - `lib/googleReviews.js` provides a reusable fetch layer for frontends.
4. **Toggle-based data merging**  
   - Dashboard filters expose “Include Google Reviews” so ops can compare internal vs public sentiment without losing the Hostaway-only workflow.

## API Routes & Behaviors
| Route | Purpose | Response Highlights |
| --- | --- | --- |
| `GET /api/reviews/hostaway` | Reads `mock-data/reviews.json`, normalizes each review, groups by listing, and returns `{ properties, totalReviews, totalProperties }`. | Each review contains listing metadata, rating, categories, submitted date, guest, type, channel, and review text. |
| `GET /api/reviews/google` | Calls Google Places Details API for place `ChIJ_R7u-6QcdkgR_TvWQJZsm3k`, normalizes reviews, caches the result for 1 hour. | Returns `{ status, data: { name, averageRating, reviews[] } }`. |

## Data Normalization Approach
- **Hostaway**
  - Convert IDs to slugified `listingId`.
  - Coerce rating, category scores, timestamps, and guest names into consistent types.
  - Return review objects shaped for both dashboard and public page.
- **Google Reviews**
  - Reduce each review to `{ author, rating, text, time }`.
  - Translate UNIX timestamps to ISO strings as soon as they enter the dashboard/public components.

## Google Reviews Findings & Integration
- **Why:** Adds cost-aware external signal so ops can compare verified internal sentiment vs. public narratives.
- **Configuration:**  
  - Place ID `ChIJ_R7u-6QcdkgR_TvWQJZsm3k`  
  - API key stored as `GOOGLE_PLACES_KEY` in `.env.local`
- **Caching:** In-memory cache with 1‑hour TTL in `/api/reviews/google/route.js` to limit Google Calls.
- **UI Integration:**
  1. **Dashboard:** Fetches once on mount, optional merge toggle, source badges in the table, Google rating summary in performance card.
  2. **Public Property Page:** Adds “External Reviews (Google)” block with average rating, total review count, and top snippets.

This document plus the README ensures new engineers can install the project, understand architectural tradeoffs, and extend both datasets confidently.

