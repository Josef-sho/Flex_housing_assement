# Flex Living Reviews Dashboard

Operational toolkit for inspecting Hostaway review data, layering in public Google feedback, and controlling what gets surfaced on the public property page.

## Installation

```bash
git clone <repo-url>
cd flex-living
npm install
```

## Environment Variables

Create `.env.local` (Next.js automatically loads it):

```bash
GOOGLE_PLACES_KEY=YOUR_GOOGLE_PLACES_API_KEY
```

We already use `ChIJ_R7u-6QcdkgR_TvWQJZsm3k` as the target place ID for the demo, so only the API key is required.

## Running the Project

```bash
npm run dev        # start Next.js in dev mode (http://localhost:3000)
npm run build      # production build
npm run start      # serve the production build
```

> **Note:** The dashboard writes approvals into `localStorage`, so use the same browser to see the public property page update instantly.

