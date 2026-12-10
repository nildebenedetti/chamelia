import 'server-only';

import { z } from 'zod';
import model from './agent/model.js';
import { buildChameliaPrompt } from './promptBuilder.js';

export const responseSchema = z.object({
  reply: z.string().min(1),
  mood: z.enum(['neutral', 'proud', 'wink', 'grumpy', 'curious']),
  active_mode: z.enum(['base', 'transformed']),
});

const structuredModel = model.withStructuredOutput(responseSchema);

function normalizeMessages(messages) {
  if (!Array.isArray(messages)) return [];

  return messages
    .filter(
      (message) =>
        message &&
        (message.role === 'user' || message.role === 'assistant') &&
        typeof message.content === 'string',
    )
    .map(({ role, content }) => ({ role, content }));
}

function buildFallback(activeMode) {
  return {
    reply:
      activeMode === 'base'
        ? 'The stage lights flickered for a heartbeat… *adjusts her camellia* It seems the scene was briefly lost. Shall we try that again?'
        : 'A rustle of fabric, a flicker of color… *composes herself* The disguise slipped for an instant. Ask me once more, and I shall stay in character.',
    mood: 'neutral',
    active_mode: activeMode,
  };
}

export async function runChameliaAgent({ contract = null, messages = [] } = {}) {
  const activeContract = contract ?? null;
  const expectedMode = activeContract ? 'transformed' : 'base';

  try {
    const systemPrompt = buildChameliaPrompt(activeContract);
    const raw = await structuredModel.invoke([
      { role: 'system', content: systemPrompt },
      ...normalizeMessages(messages),
    ]);

    return responseSchema.parse({
      ...raw,
      active_mode: expectedMode,
    });
  } catch (error) {
    console.error('[chameliaAgent] generation failed:', error);
    return buildFallback(expectedMode);
  }
}
