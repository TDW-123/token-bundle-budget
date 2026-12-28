import type { TokenEstimator } from './types.js';

export const o200kEstimator: TokenEstimator = {
  name: 'o200k',
  description: 'Approximates OpenAI o200k_base (~4.4 chars/token, tighter whitespace/code packing).',
  estimate(text) {
    if (!text) return 0;
    return Math.max(1, Math.ceil(text.length / 4.4));
  },
};
