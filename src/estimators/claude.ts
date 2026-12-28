import type { TokenEstimator } from './types.js';

export const claudeEstimator: TokenEstimator = {
  name: 'claude',
  description: 'Approximates Anthropic Claude tokenizer (~3.8 chars/token).',
  estimate(text) {
    if (!text) return 0;
    return Math.max(1, Math.ceil(text.length / 3.8));
  },
};
