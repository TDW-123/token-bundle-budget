import { performance } from 'node:perf_hooks';
import { measureContents } from '../dist/index.mjs';
const items = Array.from({ length: 10 }, (_, i) => ({
  path: `src/mod-${i}.ts`,
  content: `export function fn${i}(x: number): number { return x * ${i + 1}; }\n`.repeat(40),
}));
const iterations = 100;
const start = performance.now();
for (let i = 0; i < iterations; i += 1) measureContents(items, { estimator: 'cl100k' });
const elapsedMs = performance.now() - start;
console.log(JSON.stringify({ workload: '10 TS modules (gzip + tokens) x 100 runs', elapsedMs: Number(elapsedMs.toFixed(2)), runsPerSec: Math.round((iterations / elapsedMs) * 1000) }, null, 2));
