import type { TokenEstimator } from './types.js';

export const cl100kEstimator: TokenEstimator = {
  name: 'cl100k',
  description: 'Approximates OpenAI cl100k_base (~4 chars/token, punctuation-aware).',
  estimate(text) {
    if (!text) return 0;
    const chunks = text.match(/[A-Za-z0-9]+|[^\sA-Za-z0-9]/g) ?? [];
    let tokens = 0;
    for (const c of chunks) tokens += c.length <= 4 ? 1 : Math.ceil(c.length / 4);
    return tokens;
  },
};
