# HK Couples Weekly Date App

A source-backed Hong Kong date recommendation app for the next Monday–Sunday week. It combines public event calendars with restaurant guides, normalises the records, removes unsafe duplicates, scores each item in three recommendation modes, and keeps the last trustworthy source snapshot when a source temporarily fails.

The app is designed for one persistent Docker instance with a writable cache volume. The default port is **1314**.

## What it does

- Collects activities from Brand Hong Kong, HKTB, LCSD, and West Kowloon.
- Collects restaurant picks from OpenRice and Foodie HK.
- Filters by date, area, budget, vibe, setting, source, and text search.
- Supports Balanced, Premium, and Budget recommendation modes.
- Records field provenance (`source`, `inferred`, or `unknown`) and a completeness score.
- Rejects invalid records before they reach scoring or the UI.
- Deduplicates using type, title, area, and date compatibility.
- Keeps per-source snapshots for up to seven days when a fetch fails.
- Switches the interface between English and Traditional Chinese with the `繁中` button.

## Quick start with Docker

Requirements:

- Docker with Compose
- Network access from the container to the public source pages

Start or rebuild the persistent app:

```sh
docker compose up --build -d
```

Open [http://localhost:1314](http://localhost:1314).

The Compose file provides the internal refresh token automatically, so no shell export is required for local use. It also mounts the `date-app-cache` volume at `/app/.cache/date-app` and restarts the container unless it is stopped manually.

Stop the app:

```sh
docker compose down
```

Remove the container and its persisted cache:

```sh
docker compose down -v
```

## Daily refresh

The app has a private endpoint for refreshing the next week:

```text
POST /api/internal/daily-refresh
Authorization: Bearer <DAILY_REFRESH_TOKEN>
```

For the included local Compose configuration, the token is `local-compose-refresh-token`. A host cron entry can run the refresh once per day:

```cron
0 5 * * * cd /absolute/path/to/My_Date && npm run docker:refresh >>/tmp/hk-date-refresh.log 2>&1
```

For a public deployment, replace the example token in `docker-compose.yml` with a long private value and use the same value in the cron request. Do not expose the internal endpoint without authentication.

## Source fetching and failures

Each adapter prefers structured source markup and applies source-specific validation. A source that returns no valid records is reported as `empty`; a transport failure is reported as `error`.

When a public page rejects ordinary server requests with HTTP 403, the fetch layer retries through the text reader fallback at `r.jina.ai`. The adapter still links users to the original official source, and records are accepted only after the same date and required-field validation. This fallback is used to recover HKTB and WestK pages that are protected by Cloudflare. If both routes fail, recent source snapshots remain available for the existing seven-day stale window.

OpenRice is parsed from `.poi-list-cell` listing cards. Photo-count links such as `+8.8K`, search links, contact links, and other utility anchors are rejected. Area, price, and detail links come from the listing metadata where available; unknown values remain unknown instead of being guessed from unrelated page text.

## API routes

| Route | Method | Purpose |
| --- | --- | --- |
| `/api/week` | `GET` | Read the next week, or pass `?start=YYYY-MM-DD&mode=balanced\|premium\|budget`. |
| `/api/refresh` | `POST` | Manually refresh a week; optional `?start=YYYY-MM-DD`. |
| `/api/internal/daily-refresh` | `POST` | Authenticated next-week refresh for cron or a scheduler. |

Example:

```sh
curl 'http://localhost:1314/api/week?mode=premium'
curl -X POST 'http://localhost:1314/api/refresh'
curl -X POST 'http://localhost:1314/api/internal/daily-refresh' \
  -H 'Authorization: Bearer local-compose-refresh-token'
```

## Local development

Install dependencies:

```sh
npm ci
```

Run the development server:

```sh
npm run dev
```

Useful commands:

```sh
npm run typecheck
npm run lint
npm test -- --run
npm run build
npm run test:e2e
```

The E2E suite uses port 1314 and requires the Playwright Chromium browser to be installed locally:

```sh
npx playwright install chromium
```

## Project structure

```text
app/                         Next.js routes and global styles
components/                  Recommendation UI and language dictionary
lib/sources/                 Source-specific adapters and parsers
lib/week-service.ts          Fetch, validate, merge, score, cache workflow
lib/item-quality.ts          Required-field and provenance validation
lib/scoring.ts               Mode scores and recommendation explanations
lib/dedupe.ts                Canonical identity and evidence-aware merging
lib/week-cache.ts            Atomic persistent cache and source health
tests/fixtures/              Golden parser fixtures
tests/                       Unit, adapter, API, and E2E tests
Dockerfile                   Production standalone image
docker-compose.yml           Persistent single-container deployment
```

## Quality rules

Activities must have valid dates before scoring. Every scored record must have a title, summary, source URL, valid source metadata, and a safe normalized shape. Unknown optional fields are allowed but do not receive positive scoring credit. Source-provided values outrank inferred values, and inferred values are marked in the item quality metadata.

Restaurant listings are intentionally undated weekly picks unless the source provides a real date. Source failures do not silently become empty data: the status panel exposes the current failure reason and the cache preserves recent trustworthy recommendations when the stale policy allows it.
