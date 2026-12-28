// src/action.ts
import { appendFileSync } from "node:fs";

// src/core/budget.ts
import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

// src/estimators/cl100k.ts
var cl100kEstimator = {
  name: "cl100k",
  description: "Approximates OpenAI cl100k_base (~4 chars/token, punctuation-aware).",
  estimate(text) {
    if (!text) return 0;
    const chunks = text.match(/[A-Za-z0-9]+|[^\sA-Za-z0-9]/g) ?? [];
    let tokens = 0;
    for (const c of chunks) tokens += c.length <= 4 ? 1 : Math.ceil(c.length / 4);
    return tokens;
  }
};

// src/estimators/claude.ts
var claudeEstimator = {
  name: "claude",
  description: "Approximates Anthropic Claude tokenizer (~3.8 chars/token).",
  estimate(text) {
    if (!text) return 0;
    return Math.max(1, Math.ceil(text.length / 3.8));
  }
};

// src/estimators/code-aware.ts
var codeAwareEstimator = {
  name: "code-aware",
  description: "Weights identifiers, operators, and indentation realistically for source code.",
  estimate(text) {
    if (!text) return 0;
    const idents = text.match(/[A-Za-z_][A-Za-z0-9_]*/g) ?? [];
    const symbols = text.match(/[{}()[\];:,.=<>!+\-*/&|?]/g) ?? [];
    const newlines = (text.match(/\n/g) ?? []).length;
    return idents.reduce((s, id) => s + Math.ceil(id.length / 5), 0) + symbols.length + newlines;
  }
};

// src/estimators/o200k.ts
var o200kEstimator = {
  name: "o200k",
  description: "Approximates OpenAI o200k_base (~4.4 chars/token, tighter whitespace/code packing).",
  estimate(text) {
    if (!text) return 0;
    return Math.max(1, Math.ceil(text.length / 4.4));
  }
};

// src/estimators/registry.ts
var ESTIMATORS = /* @__PURE__ */ new Map([
  [cl100kEstimator.name, cl100kEstimator],
  [o200kEstimator.name, o200kEstimator],
  [claudeEstimator.name, claudeEstimator],
  [codeAwareEstimator.name, codeAwareEstimator]
]);
function getEstimator(name = "cl100k") {
  const est = ESTIMATORS.get(name.toLowerCase());
  if (!est) throw new Error(`Unknown estimator "${name}". Available: ${[...ESTIMATORS.keys()].join(", ")}`);
  return est;
}

// src/core/budget.ts
function measureContents(items, options = {}) {
  const estimator = getEstimator(options.estimator ?? "cl100k");
  const maxTokens = options.maxTokens ?? 1e5;
  const maxGzipKb = options.maxGzipKb ?? 250;
  const files = items.map((item) => {
    const buf = Buffer.from(item.content, "utf8");
    return {
      path: item.path.replace(/\\/g, "/"),
      rawBytes: buf.byteLength,
      gzipBytes: gzipSync(buf).byteLength,
      tokens: estimator.estimate(item.content)
    };
  });
  files.sort((a, b) => b.tokens - a.tokens);
  const totalRawBytes = files.reduce((s, f) => s + f.rawBytes, 0);
  const totalGzipBytes = files.reduce((s, f) => s + f.gzipBytes, 0);
  const totalTokens = files.reduce((s, f) => s + f.tokens, 0);
  const violations = [];
  if (totalTokens > maxTokens) {
    violations.push(`Total tokens ${totalTokens} exceeds budget ${maxTokens}.`);
  }
  const gzipKb = totalGzipBytes / 1024;
  if (gzipKb > maxGzipKb) {
    violations.push(`Total gzip ${gzipKb.toFixed(2)} KB exceeds budget ${maxGzipKb} KB.`);
  }
  const passed = violations.length === 0;
  const lines = [
    `## token-bundle-budget \u2014 ${passed ? "PASS" : "FAIL"}`,
    `Estimator: \`${estimator.name}\` \xB7 Raw: **${(totalRawBytes / 1024).toFixed(2)} KB** \xB7 Gzip: **${gzipKb.toFixed(2)} KB** \xB7 Tokens: **${totalTokens.toLocaleString("en-US")}**`,
    "",
    "| File | Raw | Gzip | Tokens |",
    "| --- | ---: | ---: | ---: |",
    ...files.slice(0, 25).map((f) => `| \`${f.path}\` | ${(f.rawBytes / 1024).toFixed(2)} KB | ${(f.gzipBytes / 1024).toFixed(2)} KB | ${f.tokens} |`)
  ];
  if (violations.length > 0) {
    lines.push("", ...violations.map((v) => `> **Budget exceeded:** ${v}`));
  }
  return { estimator: estimator.name, files, totalRawBytes, totalGzipBytes, totalTokens, passed, violations, markdown: lines.join("\n") + "\n" };
}
function collectFiles(target, out) {
  const st = statSync(target);
  if (st.isFile()) {
    out.push(target);
    return;
  }
  for (const name of readdirSync(target)) {
    if (name === "node_modules" || name === ".git" || name === "dist") continue;
    collectFiles(join(target, name), out);
  }
}
function measurePaths(targets, options = {}) {
  const paths = [];
  for (const target of targets) collectFiles(target, paths);
  return measureContents(paths.map((p) => ({ path: p, content: readFileSync(p, "utf8") })), options);
}

// src/action.ts
var getInput = (name, fallback) => {
  const key = `INPUT_${name.replace(/[^a-zA-Z0-9]/g, "_").toUpperCase()}`;
  return process.env[key]?.trim() || fallback;
};
try {
  const targets = getInput("files", "src").split(",").map((s) => s.trim()).filter(Boolean);
  const report = measurePaths(targets, {
    estimator: getInput("estimator", "cl100k"),
    maxTokens: Number(getInput("max-tokens", "100000")) || 1e5,
    maxGzipKb: Number(getInput("max-gzip-kb", "250")) || 250
  });
  const out = process.env["GITHUB_OUTPUT"];
  if (out) {
    appendFileSync(out, `total-raw-kb=${(report.totalRawBytes / 1024).toFixed(2)}
total-gzip-kb=${(report.totalGzipBytes / 1024).toFixed(2)}
total-tokens=${report.totalTokens}
passed=${report.passed}
`, "utf8");
  }
  const summary = process.env["GITHUB_STEP_SUMMARY"];
  if (summary) appendFileSync(summary, report.markdown, "utf8");
  console.log(report.markdown);
  if (!report.passed) process.exitCode = 1;
} catch (error) {
  console.error(`::error::token-bundle-budget failed: ${error instanceof Error ? error.message : String(error)}`);
  process.exitCode = 1;
}
