import { AIProvider } from './types';

// Set GEMINI_MODEL to override if this one is retired too.
const DEFAULT_MODEL = 'gemini-3.8-flash';

// Retries for transient server-side errors (503 "model overloaded", 429
// rate limit) — these are not fixed by changing the model name, Google's
// own error message says to retry later. Not retried: 404 (bad model name),
// 400 (bad key/request) — those would just fail identically again.
const RETRYABLE_STATUSES = new Set([429, 503]);
const MAX_RETRIES = 3;
const BASE_DELAY_MS = 1000;

function sleep(ms: number) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export const geminiProvider: AIProvider = {
  id: 'gemini',
  name: 'Gemini',
  isConfigured: () => !!process.env.GEMINI_API_KEY,

  async generate(prompt: string): Promise<string> {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) throw new Error('GEMINI_API_KEY is not set');

    const model = process.env.GEMINI_MODEL || DEFAULT_MODEL;
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
      apiKey
    )}`;

    let lastError: Error | null = null;

    for (let attempt = 0; attempt <= MAX_RETRIES; attempt++) {
      const response = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          contents: [
            {
              parts: [{ text: prompt }],
            },
          ],
        }),
        cache: 'no-store',
      });

      if (response.ok) {
        const data = await response.json();
        return data?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
      }

      const body = await response.text().catch(() => '');
      lastError = new Error(`Gemini API error (${response.status}): ${body.slice(0, 300)}`);

      const canRetry = RETRYABLE_STATUSES.has(response.status) && attempt < MAX_RETRIES;
      if (!canRetry) throw lastError;

      // Exponential backoff: 1s, 2s, 4s.
      await sleep(BASE_DELAY_MS * 2 ** attempt);
    }

    throw lastError ?? new Error('Gemini API error: exhausted retries');
  },
};
