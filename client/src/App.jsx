import { useState } from 'react';

export default function App() {
  const [url, setUrl] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [result, setResult] = useState(null);

  async function handleSubmit(e) {
    e.preventDefault();
    if (loading) return;

    setError('');
    setResult(null);
    setLoading(true);

    try {
      const res = await fetch('/api/summarize', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ url }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) throw new Error(data.error || 'Something went wrong. Please try again.');
      setResult(data);
    } catch (err) {
      setError(err.message || 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <div
        aria-hidden="true"
        className="pointer-events-none fixed inset-x-0 top-0 h-72 bg-gradient-to-b from-indigo-100/70 via-sky-50/40 to-transparent"
      />

      <main className="relative mx-auto flex w-full max-w-2xl flex-col px-5 py-14 sm:py-20">
        <header className="mb-10 text-center">
          <span className="mb-5 inline-flex items-center gap-2 rounded-full border border-slate-200 bg-white px-3 py-1 text-xs font-medium text-slate-600 shadow-sm">
            <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
            Powered by Gemini
          </span>
          <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">
            WebBrief <span className="text-indigo-600">AI</span>
          </h1>
          <p className="mx-auto mt-3 max-w-md text-sm leading-relaxed text-slate-500 sm:text-base">
            Paste a link. Get a clean summary of the page in seconds — no sign-up, no clutter.
          </p>
        </header>

        <form
          onSubmit={handleSubmit}
          className="rounded-2xl border border-slate-200 bg-white p-2 shadow-sm shadow-slate-200/60 transition focus-within:border-indigo-300 focus-within:ring-4 focus-within:ring-indigo-100"
        >
          <div className="flex flex-col gap-2 sm:flex-row">
            <label htmlFor="url" className="sr-only">
              Webpage URL
            </label>
            <input
              id="url"
              type="url"
              required
              inputMode="url"
              autoComplete="url"
              placeholder="https://example.com/article"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              disabled={loading}
              className="min-w-0 flex-1 rounded-xl bg-transparent px-4 py-3 text-sm text-slate-900 placeholder:text-slate-400 focus:outline-none disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={loading || !url.trim()}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-5 py-3 text-sm font-medium text-white transition hover:bg-slate-800 focus:outline-none focus-visible:ring-4 focus-visible:ring-indigo-100 disabled:cursor-not-allowed disabled:opacity-50"
            >
              {loading ? (
                <>
                  <Spinner />
                  Summarizing…
                </>
              ) : (
                'Summarize'
              )}
            </button>
          </div>
        </form>

        {error && (
          <div
            role="alert"
            className="mt-4 flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700"
          >
            <span aria-hidden="true" className="mt-0.5 font-semibold">
              !
            </span>
            <p>{error}</p>
          </div>
        )}

        {loading && <SummarySkeleton />}

        {!loading && result && (
          <section className="mt-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm shadow-slate-200/60 sm:p-8">
            <div className="mb-5 flex items-start justify-between gap-4 border-b border-slate-100 pb-4">
              <div className="min-w-0">
                <h2 className="truncate text-base font-semibold text-slate-900">
                  {result.title || 'Summary'}
                </h2>
                <a
                  href={result.url}
                  target="_blank"
                  rel="noreferrer noopener"
                  className="mt-0.5 block truncate text-xs text-indigo-600 hover:underline"
                >
                  {result.url}
                </a>
              </div>
              <button
                onClick={() => {
                  setResult(null);
                  setUrl('');
                }}
                className="shrink-0 rounded-lg px-2 py-1 text-xs font-medium text-slate-500 transition hover:bg-slate-100 hover:text-slate-700"
              >
                New
              </button>
            </div>
            <div className="whitespace-pre-wrap text-[15px] leading-7 text-slate-700">
              {result.summary}
            </div>
          </section>
        )}

        <footer className="mt-14 text-center text-xs text-slate-400">
          WebBrief AI · Summaries may be inaccurate. Always check the source.
        </footer>
      </main>
    </div>
  );
}

function Spinner() {
  return (
    <svg className="h-4 w-4 animate-spin" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <circle cx="12" cy="12" r="10" stroke="currentColor" strokeOpacity="0.25" strokeWidth="4" />
      <path d="M22 12a10 10 0 0 0-10-10" stroke="currentColor" strokeWidth="4" strokeLinecap="round" />
    </svg>
  );
}

function SummarySkeleton() {
  return (
    <div
      aria-busy="true"
      aria-label="Generating summary"
      className="mt-6 animate-pulse rounded-2xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8"
    >
      <div className="mb-5 border-b border-slate-100 pb-4">
        <div className="h-4 w-2/5 rounded bg-slate-200" />
        <div className="mt-2 h-3 w-3/5 rounded bg-slate-100" />
      </div>
      <div className="space-y-3">
        <div className="h-3 w-full rounded bg-slate-100" />
        <div className="h-3 w-11/12 rounded bg-slate-100" />
        <div className="h-3 w-4/5 rounded bg-slate-100" />
        <div className="h-3 w-full rounded bg-slate-100" />
        <div className="h-3 w-2/3 rounded bg-slate-100" />
      </div>
    </div>
  );
}
