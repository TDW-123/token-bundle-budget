import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';
import { getEstimator } from '../estimators/registry.js';

export interface FileMeasurement {
  readonly path: string;
  readonly rawBytes: number;
  readonly gzipBytes: number;
  readonly tokens: number;
}

export interface BudgetReport {
  readonly estimator: string;
  readonly files: readonly FileMeasurement[];
  readonly totalRawBytes: number;
  readonly totalGzipBytes: number;
  readonly totalTokens: number;
  readonly passed: boolean;
  readonly violations: readonly string[];
  readonly markdown: string;
}

export interface BudgetOptions {
  readonly estimator?: string | undefined;
  readonly maxTokens?: number | undefined;
  readonly maxGzipKb?: number | undefined;
}

export function measureContents(
  items: readonly { readonly path: string; readonly content: string }[],
  options: BudgetOptions = {},
): BudgetReport {
  const estimator = getEstimator(options.estimator ?? 'cl100k');
  const maxTokens = options.maxTokens ?? 100_000;
  const maxGzipKb = options.maxGzipKb ?? 250;

  const files: FileMeasurement[] = items.map((item) => {
    const buf = Buffer.from(item.content, 'utf8');
    return {
      path: item.path.replace(/\\/g, '/'),
      rawBytes: buf.byteLength,
      gzipBytes: gzipSync(buf).byteLength,
      tokens: estimator.estimate(item.content),
    };
  });

  files.sort((a, b) => b.tokens - a.tokens);
  const totalRawBytes = files.reduce((s, f) => s + f.rawBytes, 0);
  const totalGzipBytes = files.reduce((s, f) => s + f.gzipBytes, 0);
  const totalTokens = files.reduce((s, f) => s + f.tokens, 0);

  const violations: string[] = [];
  if (totalTokens > maxTokens) {
    violations.push(`Total tokens ${totalTokens} exceeds budget ${maxTokens}.`);
  }
  const gzipKb = totalGzipBytes / 1024;
  if (gzipKb > maxGzipKb) {
    violations.push(`Total gzip ${gzipKb.toFixed(2)} KB exceeds budget ${maxGzipKb} KB.`);
  }
  const passed = violations.length === 0;

  const lines = [
    `## token-bundle-budget — ${passed ? 'PASS' : 'FAIL'}`,
    `Estimator: \`${estimator.name}\` · Raw: **${(totalRawBytes / 1024).toFixed(2)} KB** · Gzip: **${gzipKb.toFixed(2)} KB** · Tokens: **${totalTokens.toLocaleString('en-US')}**`,
    '',
    '| File | Raw | Gzip | Tokens |',
    '| --- | ---: | ---: | ---: |',
    ...files.slice(0, 25).map((f) => `| \`${f.path}\` | ${(f.rawBytes / 1024).toFixed(2)} KB | ${(f.gzipBytes / 1024).toFixed(2)} KB | ${f.tokens} |`),
  ];
  if (violations.length > 0) {
    lines.push('', ...violations.map((v) => `> **Budget exceeded:** ${v}`));
  }
  return { estimator: estimator.name, files, totalRawBytes, totalGzipBytes, totalTokens, passed, violations, markdown: lines.join('\n') + '\n' };
}

function collectFiles(target: string, out: string[]): void {
  const st = statSync(target);
  if (st.isFile()) { out.push(target); return; }
  for (const name of readdirSync(target)) {
    if (name === 'node_modules' || name === '.git' || name === 'dist') continue;
    collectFiles(join(target, name), out);
  }
}

export function measurePaths(targets: readonly string[], options: BudgetOptions = {}): BudgetReport {
  const paths: string[] = [];
  for (const target of targets) collectFiles(target, paths);
  return measureContents(paths.map((p) => ({ path: p, content: readFileSync(p, 'utf8') })), options);
}
