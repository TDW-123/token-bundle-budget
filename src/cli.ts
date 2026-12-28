import { measurePaths } from './core/budget.js';
const argv = process.argv.slice(2);
if (argv.includes('--help') || argv.includes('-h')) {
  console.log('token-bundle-budget v1.0.0\nUsage: token-bundle-budget [paths...] [--estimator cl100k|o200k|claude|code-aware] [--max-tokens N] [--max-gzip-kb N] [--format markdown|json]');
  process.exit(0);
}
if (argv.includes('--version') || argv.includes('-v')) { console.log('1.0.0'); process.exit(0); }
const getFlag = (name: string, fallback: string): string => {
  const i = argv.indexOf(`--${name}`);
  return i !== -1 && argv[i + 1] !== undefined ? (argv[i + 1] ?? fallback) : fallback;
};
const skip = new Set<number>();
for (const flag of ['--estimator', '--max-tokens', '--max-gzip-kb', '--format']) {
  const i = argv.indexOf(flag);
  if (i !== -1) { skip.add(i); skip.add(i + 1); }
}
const targets = argv.filter((a, i) => !skip.has(i) && !a.startsWith('--'));
const report = measurePaths(targets.length > 0 ? targets : ['src'], {
  estimator: getFlag('estimator', 'cl100k'),
  maxTokens: Number(getFlag('max-tokens', '100000')) || 100000,
  maxGzipKb: Number(getFlag('max-gzip-kb', '250')) || 250,
});
console.log(getFlag('format', 'markdown') === 'json' ? JSON.stringify(report, null, 2) : report.markdown);
if (!report.passed) process.exit(1);
