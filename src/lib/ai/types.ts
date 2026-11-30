export interface AIProvider {
  id: string;
  name: string;
  isConfigured(): boolean;
  generate(prompt: string): Promise<string>;
}

export interface AIProviderResult {
  provider: string;
  name: string;
  configured: boolean;
  text?: string;
  error?: string;
}
