# Contributing to token-bundle-budget

## First PR in 2 Minutes
1. Create `src/estimators/<name>.ts` implementing `TokenEstimator`.
2. Register it in `src/estimators/registry.ts`.
3. Add a test in `tests/budget.test.mjs`.
4. Run `npm run typecheck && npm run build && npm test`.
5. Open a PR including the rebuilt `dist/index.js`.
