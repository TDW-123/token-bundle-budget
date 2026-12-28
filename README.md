# token-bundle-budget

[![CI](https://github.com/TDW-123/token-bundle-budget/actions/workflows/ci.yml/badge.svg)](https://github.com/TDW-123/token-bundle-budget/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)
[![Dependencies](https://img.shields.io/badge/dependencies-0-brightgreen.svg)](package.json)

**Zero-dependency GitHub Action, CLI, and library that tracks raw KB, gzip KB, and LLM context-window token budgets on every pull request.**

## Why This Exists

Traditional bundle tools track bytes for browsers, not context tokens for AI coding agents and RAG pipelines. `token-bundle-budget` tracks both in a single Markdown PR table.

## Before / After

| Before | After (`token-bundle-budget`) |
| --- | --- |
| Silent prompt/docs bloat blows up LLM context costs | Every PR reports raw bytes, gzip bytes, and estimated tokens across `cl100k`, `o200k`, `claude`, and `code-aware` |

## Benchmark

Measured on Node.js (`npm run bench`):

| Workload | Total Time | Throughput |
| --- | --- | --- |
| 10 TS modules (gzip + tokens) × 100 runs | 78.09 ms | **1,281 runs/sec** |

## Quick Start

```yaml
- uses: TDW-123/token-bundle-budget@v1
  with:
    files: 'src,docs'
    estimator: 'cl100k'
    max-tokens: '100000'
    max-gzip-kb: '250'
```

```bash
npx token-bundle-budget src --estimator claude --max-tokens 50000
```

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md) to add a new estimator in `src/estimators/`.

## 15 Good First Issues

1. Add `gemini` token estimator in `src/estimators/gemini.ts`
2. Add `llama3` token estimator
3. Add `deepseek` token estimator
4. Add `brotli` compressed byte measurement alongside gzip
5. Add PR diff mode comparing base branch vs head branch deltas
6. Add per-file budget overrides via `.tokenbudget.json`
7. Add dollar cost estimate column using configurable price per 1M tokens
8. Add ignore glob patterns
9. Add SVG badge generator output
10. Add JSON lines streaming mode for huge monorepos
11. Add `markdown-aware` estimator discounting URL syntax
12. Add CSV export format for trend tracking
13. Add GitHub PR comment upsert mode
14. Add `--top N` flag limiting table rows
15. Add threshold warning percentage (e.g. warn at 85% of budget)

## License

[MIT](LICENSE) © TDW-123
