# WebBrief AI — AI Webpage Summarizer

Paste any URL, get a short AI-written summary. React + Vite + Tailwind frontend, Express backend, Cheerio for scraping, Google Gemini for the summary.

## Project structure

```
├── client/              # React + Vite + Tailwind
│   └── src/App.jsx      # entire UI
├── server/              # Express API
│   ├── index.js         # POST /api/summarize
│   └── .env.example     # copy to server/.env (key lives here, never committed)
├── .gitignore
├── render.yaml          # Render Blueprint (single web service)
└── package.json         # convenience scripts
```

## Prerequisites

- Node.js 18+ (20+ recommended)
- A free Gemini API key: <https://aistudio.google.com/apikey>

## Setup

```bash
git clone <your-repo-url>
cd "WebBrief AI"

# 1. Install dependencies (root helper + client + server)
npm install
npm run install:all
```

### 2. Configure the API key (required)

```bash
cd server
copy .env.example .env      # Windows
cp .env.example .env        # macOS / Linux
```

Open `server/.env` and set:

```env
GEMINI_API_KEY=your_actual_key
PORT=5000
```

The key stays on the server — the browser never sees it.

## Run locally

Both servers at once (from the project root):

```bash
npm run dev
```

- Frontend: <http://localhost:5173>
- Backend: <http://localhost:5000>

Vite proxies `/api` to the backend, so there are no CORS issues in development.

Or run them in two terminals:

```bash
# terminal 1
cd server && npm run dev

# terminal 2
cd client && npm run dev
```

## Deploy

Frontend and API run as **one Node.js web service** on the same domain. Express serves `client/dist`, and the browser calls `/api/summarize` with a relative path, so CORS is not involved.

```bash
npm run build      # builds client/dist
npm start          # serves API + frontend on 0.0.0.0:$PORT
```

The server binds to `0.0.0.0` and uses `process.env.PORT || 5000`, so it works on any host that injects `PORT`.

### Render

The repository includes `render.yaml` (a Render Blueprint). Two ways to deploy:

**Blueprint:** New → Blueprint → connect this repo. Render reads `render.yaml`, then asks for `GEMINI_API_KEY` once.

**Manual web service:** New → Web Service → connect this repo, then:

| Setting | Value |
| --- | --- |
| Runtime | Node |
| Build command | `npm run install:all && npm run build` |
| Start command | `npm start` |
| Health check path | `/api/health` |
| Environment variable | `GEMINI_API_KEY` = your key |

Render injects `PORT` automatically; do not set it. Free instances sleep when idle — the first request may take a few seconds.

To host the frontend separately (Vercel/Netlify) instead, set the build directory to `client`, the output directory to `dist`, and proxy `/api` to your backend URL.

## API

### `POST /api/summarize`

```json
{ "url": "https://example.com/article" }
```

Success `200`:

```json
{ "summary": "...", "title": "Page title", "url": "https://example.com/article" }
```

Errors return `{ "error": "message" }` with `400` (bad URL), `422` (no readable text), `500` (missing server key), or `502` (fetch/AI failure).

## How it works

1. Validates the URL (http/https only).
2. Fetches the page with Axios (10s timeout, 5 MB cap).
3. Cheerio strips scripts, styles, nav, header, footer, aside, forms, iframes, then keeps `<main>/<article>` text.
4. Text is capped at 12,000 characters to limit API usage.
5. Gemini returns a short overview plus key bullet points.

## Notes

- No auth, no database, no persistence — by design.
- Pages behind logins, bot protection, or heavy JavaScript rendering may fail to scrape.
- Model is configurable via `GEMINI_MODEL` (default `gemini-2.5-flash`).
