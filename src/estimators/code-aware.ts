import type { TokenEstimator } from './types.js';

export const codeAwareEstimator: TokenEstimator = {
  name: 'code-aware',
  description: 'Weights identifiers, operators, and indentation realistically for source code.',
  estimate(text) {
    if (!text) return 0;
    const idents = text.match(/[A-Za-z_][A-Za-z0-9_]*/g) ?? [];
    const symbols = text.match(/[{}()[\];:,.=<>!+\-*/&|?]/g) ?? [];
    const newlines = (text.match(/\n/g) ?? []).length;
    return idents.reduce((s, id) => s + Math.ceil(id.length / 5), 0) + symbols.length + newlines;
  },
};
