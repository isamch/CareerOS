import { createOpenAICompatible } from '@ai-sdk/openai-compatible';

const DEFAULT_MODEL = 'nvidia/nemotron-3.5-lightning:free';

export function isAgentConfigured(): boolean {
  return Boolean(process.env.OPENROUTER_API_KEY);
}

function getApiKey(): string {
  const apiKey = process.env.OPENROUTER_API_KEY;
  if (!apiKey) {
    throw new Error(
      'OPENROUTER_API_KEY is missing. Add it to .env.local to enable the AI agent.'
    );
  }
  return apiKey;
}

export function getAgentModel() {
  const openrouter = createOpenAICompatible({
    name: 'openrouter',
    baseURL: 'https://openrouter.ai/api/v1',
    apiKey: getApiKey(),
  });
  return openrouter(process.env.OPENROUTER_MODEL || DEFAULT_MODEL);
}
