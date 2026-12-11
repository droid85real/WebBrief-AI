import 'dotenv/config';
import path from 'node:path';
import fs from 'node:fs';
import { fileURLToPath } from 'node:url';
import express from 'express';
import axios from 'axios';
import * as cheerio from 'cheerio';
import { GoogleGenAI } from '@google/genai';

const app = express();
const PORT = process.env.PORT || 5000;
const HOST = '0.0.0.0'; // required by Render and most container platforms
const MAX_TEXT_LENGTH = 12000; // keep the prompt small and cheap

// Same-origin deployment (Express serves client/dist), so CORS is not needed.
app.use(express.json({ limit: '10kb' }));

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

function normalizeUrl(value) {
  const url = new URL(value); // throws on garbage
  if (url.protocol !== 'http:' && url.protocol !== 'https:') {
    throw new Error('Only http and https URLs are supported.');
  }
  return url.href;
}

function extractText(html) {
  const $ = cheerio.load(html);
  $('script, style, noscript, iframe, svg, canvas, form, nav, header, footer, aside, [role="navigation"]').remove();

  const text = $('main, article').length
    ? $('main, article').text()
    : $('body').text();

  return text.replace(/\s+/g, ' ').trim().slice(0, MAX_TEXT_LENGTH);
}

app.post('/api/summarize', async (req, res) => {
  let url;
  try {
    url = normalizeUrl(String(req.body?.url ?? '').trim());
  } catch {
    return res.status(400).json({ error: 'Please provide a valid http(s) URL.' });
  }

  if (!process.env.GEMINI_API_KEY) {
    return res.status(500).json({ error: 'Server is missing GEMINI_API_KEY. Add it to server/.env.' });
  }

  try {
    const page = await axios.get(url, {
      timeout: 10000,
      maxContentLength: 5 * 1024 * 1024,
      responseType: 'text',
      headers: { 'User-Agent': 'Mozilla/5.0 (compatible; WebBriefAI/1.0)' },
    });

    const text = extractText(page.data);
    if (text.length < 100) {
      return res.status(422).json({ error: 'Could not find enough readable text on that page.' });
    }

    const response = await ai.models.generateContent({
      model: process.env.GEMINI_MODEL || 'gemini-2.5-flash',
      contents: [
        'Summarize the webpage content below for a reader who has not seen it.',
        'Give a 3-5 sentence overview, then 3-5 short bullet points with the key facts.',
        'Be concise, factual, and skip ads, cookie notices, and boilerplate.',
        '',
        `URL: ${url}`,
        '',
        'CONTENT:',
        text,
      ].join('\n'),
      config: { temperature: 0.3, maxOutputTokens: 800 },
    });

    const summary = response.text?.trim();
    if (!summary) {
      return res.status(502).json({ error: 'The AI returned an empty summary. Please try again.' });
    }

    res.json({ summary, url, title: getTitle(page.data) });
  } catch (err) {
    console.error('Summarize failed:', err.message);
    const message =
      err.response?.status === 404 ? 'That page was not found (404).' :
      err.code === 'ECONNABORTED' ? 'The page took too long to respond.' :
      err.response?.status === 429 ? 'AI quota exceeded. Please try again later.' :
      'Could not fetch or summarize that page. Check the URL and try again.';
    res.status(502).json({ error: message });
  }
});

function getTitle(html) {
  return cheerio.load(html)('title').first().text().trim().slice(0, 200) || '';
}

app.get('/api/health', (_req, res) => res.json({ ok: true }));

// Unknown API routes must not fall through to the SPA fallback.
app.use('/api', (_req, res) => res.status(404).json({ error: 'API route not found.' }));

// Serve the built frontend so frontend + API share one origin in production.
const clientDist = path.join(path.dirname(fileURLToPath(import.meta.url)), '../client/dist');
if (fs.existsSync(clientDist)) {
  app.use(express.static(clientDist));
  app.get('*', (_req, res) => res.sendFile(path.join(clientDist, 'index.html')));
} else {
  console.warn('client/dist not found — run "npm run build" to serve the frontend.');
}

app.listen(PORT, HOST, () => console.log(`WebBrief server listening on ${HOST}:${PORT}`));
