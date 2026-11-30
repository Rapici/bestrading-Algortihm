import { AIProvider } from './types';

// gemini-2.5-flash: Google's current flash model.
// Set GEMINI_MODEL to override if this one is retired too.
const DEFAULT_MODEL = 'gemini-2.5-flash';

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
        contents: [
          {
            parts: [{ text: prompt }],
          },
        ],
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
