import { AIProvider } from './types';

export const claudeProvider: AIProvider = {
  id: 'claude',
  name: 'Claude',
  isConfigured: () => !!process.env.ANTHROPIC_API_KEY,

  async generate(prompt: string): Promise<string> {
    const apiKey = process.env.ANTHROPIC_API_KEY;
    if (!apiKey) throw new Error('ANTHROPIC_API_KEY is not set');

    const model = process.env.ANTHROPIC_MODEL || 'claude-sonnet-5';

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: {
        'content-type': 'application/json',
        'x-api-key': apiKey,
        'anthropic-version': '2023-06-01',
      },
      body: JSON.stringify({
        model,
        max_tokens: 500,
        messages: [{ role: 'user', content: prompt }],
      }),
      cache: 'no-store',
    });

    if (!response.ok) {
      const body = await response.text().catch(() => '');
      throw new Error(`Claude API error (${response.status}): ${body.slice(0, 300)}`);
    }

    const data = await response.json();
    return data?.content?.[0]?.text ?? '';
  },
};
