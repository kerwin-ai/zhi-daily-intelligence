# Zhi Daily Intelligence

Zhi Daily Intelligence is a local working MVP for Kerwin Ng's daily news and financial intelligence workflow. It is not a generic news site: the app ingests source items, removes duplicates, clusters stories into events, scores relevance to Malaysia and Kerwin's businesses, generates analysis, creates a CEO-style briefing, archives briefings, and raises alerts.

The current build runs without paid APIs. It uses clearly labelled demo data until approved news, market, LLM, email and database providers are connected.

## Run locally

1. Copy `.env.example` to `.env` if you want to change defaults.
2. On Windows, double-click `start-zhi.cmd`, or start it from PowerShell:

```powershell
.\start-zhi.cmd
```

3. Alternative direct command:

```powershell
npm start
```

If your terminal does not have `node` on PATH, run with the bundled Codex Node executable:

```powershell
& 'C:\Users\user\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe' src/server.js
```

4. Open `http://localhost:4141`.
5. Demo login:

```text
Email: kerwin@example.com
Password: ZhiDemo!2026
```

## Run with actual RSS news

This mode fetches real articles from configured public RSS feeds. It does not use demo headlines.

```powershell
.\start-zhi-live.cmd
```

Or seed live data first:

```powershell
& 'C:\Users\user\.cache\codex-runtimes\codex-primary-runtime\dependencies\node\bin\node.exe' scripts/seed-live.js
```

Live mode still requires you to confirm each publisher's terms before public/commercial redistribution. The app stores article metadata, short summaries and source links, not full articles.

## What is included

- Secure local login with PBKDF2 password hashing and signed HTTP-only session cookies
- Personalised dashboard for Kerwin Ng and iExpress
- Daily CEO briefing with Malaysia time verification
- Malaysia and international event pages
- Financial dashboard and economic calendar placeholders
- Source registry and admin source controls
- Watchlist with Kerwin's initial topics
- Saved items, read status, archive search and alert queue
- Ingestion, deduplication, event grouping, scoring and analysis services
- AI prompt templates and provider interfaces
- PostgreSQL/Supabase schema migration
- Basic automated tests

## Data and source integrity

Demo records are marked as demo in the UI and API. Live deployment must connect legitimate providers or approved RSS/API sources and respect publisher terms, paywalls, robots.txt and copyright restrictions. Store metadata, links and summaries rather than full copyrighted articles.

## Provider hooks

Configure these through environment variables when ready:

- `OPENAI_API_KEY` and `LLM_MODEL`
- `NEWS_API_PROVIDER` and `NEWS_API_KEY`
- `FINANCIAL_DATA_PROVIDER` and `FINANCIAL_DATA_API_KEY`
- `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`
- `EMAIL_PROVIDER` and `EMAIL_API_KEY`

## Public deployment

The repository includes `render.yaml` for Render Blueprint deployment. Set these required environment variables in Render before making the URL public:

- `DEMO_USER_EMAIL`
- `DEMO_USER_PASSWORD`
- `SESSION_SECRET` if you do not use Render's generated value

Use `DATA_MODE=live` for actual RSS news. Keep the admin login private, because this MVP still includes admin controls and local JSON storage.

## Tests

```powershell
npm test
```

The tests cover deduplication, relevance scoring and briefing generation.
