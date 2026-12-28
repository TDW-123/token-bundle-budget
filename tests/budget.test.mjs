import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
import test from 'node:test';
import { listEstimators, measureContents } from '../dist/index.mjs';

const require = createRequire(import.meta.url);

test('measures raw, gzip, and token budgets across all 4 estimators', () => {
  const sample = [{ path: 'src/a.ts', content: 'export const greeting = "hello world from token bundle budget";\n'.repeat(20) }];
  for (const est of listEstimators()) {
    const r = measureContents(sample, { estimator: est.name, maxTokens: 50000, maxGzipKb: 50 });
    assert.equal(r.passed, true);
    assert.ok(r.totalRawBytes > r.totalGzipBytes);
    assert.ok(r.totalTokens > 0);
  }
});

test('fails when token budget exceeded and supports CJS', () => {
  const cjs = require('../dist/index.cjs');
  const r = cjs.measureContents([{ path: 'big.md', content: 'word '.repeat(500) }], { maxTokens: 100 });
  assert.equal(r.passed, false);
  assert.equal(r.violations.length, 1);
  assert.match(r.markdown, /Budget exceeded/);
});
