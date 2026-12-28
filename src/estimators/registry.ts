import { cl100kEstimator } from './cl100k.js';
import { claudeEstimator } from './claude.js';
import { codeAwareEstimator } from './code-aware.js';
import { o200kEstimator } from './o200k.js';
import type { TokenEstimator } from './types.js';

const ESTIMATORS = new Map<string, TokenEstimator>([
  [cl100kEstimator.name, cl100kEstimator],
  [o200kEstimator.name, o200kEstimator],
  [claudeEstimator.name, claudeEstimator],
  [codeAwareEstimator.name, codeAwareEstimator],
]);

export function getEstimator(name = 'cl100k'): TokenEstimator {
  const est = ESTIMATORS.get(name.toLowerCase());
  if (!est) throw new Error(`Unknown estimator "${name}". Available: ${[...ESTIMATORS.keys()].join(', ')}`);
  return est;
}

export function listEstimators(): TokenEstimator[] {
  return [...ESTIMATORS.values()];
}

export { cl100kEstimator, claudeEstimator, codeAwareEstimator, o200kEstimator };
export type { TokenEstimator } from './types.js';
