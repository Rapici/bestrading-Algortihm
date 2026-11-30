import { AIProvider } from './types';
import { claudeProvider } from './claude';
import { geminiProvider } from './gemini';

// Add a new AI provider by implementing AIProvider in its own file and
// pushing it into this array — /api/analyze will pick it up automatically.
export const aiProviders: AIProvider[] = [claudeProvider, geminiProvider];
