import { AIProvider } from './types';

// gemini-1.5-pro (and the rest of the 1.5 line) has been retired by Google —
// requests to it now 404. Try the fast 2.0 model first, then fall back to
// 1.5-flash in case 2.0 isn't available on a given API key/region either.
// Set GEMINI_MODEL to pin a specific model and skip this fallback chain —
// check Google's current model list if both of these ever stop working too.
const FALLBACK_MODELS = ['gemini-2.0-flash', 'gemini-1.5-flash'];

export const geminiProvider: AIProvider = {
  id: 'gemini',
  name: 'Gemini',
  isConfigured: () => !!process.env.GEMINI_API_KEY,

  async generate(prompt: string): Promise<string> {
    const apiKey = process.env.GEMINI_API_KEY;
    if (!apiKey) throw new Error('GEMINI_API_KEY is not set');

    const pinnedModel = process.env.GEMINI_MODEL;
    const modelsToTry = pinnedModel ? [pinnedModel] : FALLBACK_MODELS;

    let lastError: Error | null = null;

    for (const model of modelsToTry) {
      const url = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(
        apiKey
      )}`;

      const response = await fetch(url, {
        method: 'POST',
        headers: { 'content-type': 'application/json' },
        body: JSON.stringify({
          contents: [{ parts: [{ text: prompt }] }],
        }),
        cache: 'no-store',
      });

      if (response.ok) {
        const data = await response.json();
        return data?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
      }

      const body = await response.text().catch(() => '');
      lastError = new Error(`Gemini API error for model "${model}" (${response.status}): ${body.slice(0, 300)}`);

      // Only a missing/retired model is worth retrying with the next
      // candidate — a bad key or rate limit would fail identically again.
      if (response.status !== 404) break;
    }

    throw lastError ?? new Error('Gemini API error: no model could be reached');
  },
};
