import { AIProvider } from './types';

// NOTE: check Google's current model list and set GEMINI_MODEL if the
// default below has been superseded by a newer Gemini release.
const DEFAULT_MODEL = 'gemini-1.5-pro';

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

    const response = await fetch(url, {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        contents: [{ parts: [{ text: prompt }] }],
      }),
      cache: 'no-store',
    });

    if (!response.ok) {
      const body = await response.text().catch(() => '');
      throw new Error(`Gemini API error (${response.status}): ${body.slice(0, 300)}`);
    }

    const data = await response.json();
    return data?.candidates?.[0]?.content?.parts?.[0]?.text ?? '';
  },
};
