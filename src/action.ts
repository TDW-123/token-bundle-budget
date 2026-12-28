import { appendFileSync } from 'node:fs';
import { measurePaths } from './core/budget.js';

const getInput = (name: string, fallback: string): string => {
  const key = `INPUT_${name.replace(/[^a-zA-Z0-9]/g, '_').toUpperCase()}`;
  return process.env[key]?.trim() || fallback;
};
try {
  const targets = getInput('files', 'src').split(',').map((s) => s.trim()).filter(Boolean);
  const report = measurePaths(targets, {
    estimator: getInput('estimator', 'cl100k'),
    maxTokens: Number(getInput('max-tokens', '100000')) || 100000,
    maxGzipKb: Number(getInput('max-gzip-kb', '250')) || 250,
  });
  const out = process.env['GITHUB_OUTPUT'];
  if (out) {
    appendFileSync(out, `total-raw-kb=${(report.totalRawBytes / 1024).toFixed(2)}\ntotal-gzip-kb=${(report.totalGzipBytes / 1024).toFixed(2)}\ntotal-tokens=${report.totalTokens}\npassed=${report.passed}\n`, 'utf8');
  }
  const summary = process.env['GITHUB_STEP_SUMMARY'];
  if (summary) appendFileSync(summary, report.markdown, 'utf8');
  console.log(report.markdown);
  if (!report.passed) process.exitCode = 1;
} catch (error) {
  console.error(`::error::token-bundle-budget failed: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
}
