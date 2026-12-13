// 静的セキュリティチェック: node scripts/security-check.mjs
// - 危険なAPI（innerHTML への代入、eval、new Function、document.write、insertAdjacentHTML）を禁止
// - HTML のインラインスクリプト・インラインイベントハンドラを禁止
// - すべての HTML に CSP（script-src 'self'、object-src 'none'）があること
// - target="_blank" には rel="noopener" を必須
// - 外部スクリプトの読み込みを禁止
// - APIキーの直書き、ブラウザから Anthropic API を直接呼ぶコードを禁止（キーは server/ と functions/ の環境変数だけ）
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), '..');
const SKIP = new Set([
  'node_modules',
  '.git',
  'test-results',
  'playwright-report',
  'tests',
  'scripts',
  '_site',
]);
const files = [];
(function walk(d) {
  for (const n of readdirSync(d)) {
    if (SKIP.has(n)) continue;
    const p = join(d, n);
    if (statSync(p).isDirectory()) walk(p);
    else if (/\.(js|mjs|html)$/.test(n)) files.push(p);
  }
})(root);

const problems = [];
const JS_RULES = [
  [/\.innerHTML\s*=(?!=)/, 'innerHTML への代入（h()/textContent を使う）'],
  [/\.outerHTML\s*=(?!=)/, 'outerHTML への代入'],
  [/insertAdjacentHTML\s*\(/, 'insertAdjacentHTML'],
  [/\beval\s*\(/, 'eval'],
  [/new\s+Function\s*\(/, 'new Function'],
  [/document\.write\s*\(/, 'document.write'],
  [/setTimeout\s*\(\s*['"`]/, '文字列を渡す setTimeout'],
  [/setInterval\s*\(\s*['"`]/, '文字列を渡す setInterval'],
  [/localStorage\.setItem\([^)]*(password|token|secret)/i, '秘密情報を localStorage に保存'],
];
for (const f of files) {
  const rel = relative(root, f);
  const src = readFileSync(f, 'utf8');
  if (f.endsWith('.html')) {
    if (/<script(?![^>]*\bsrc=)[^>]*>/i.test(src)) problems.push(`${rel}: インラインスクリプト`);
    if (/\son[a-z]+\s*=\s*["']/i.test(src)) problems.push(`${rel}: インラインイベントハンドラ`);
    const csp = src.match(/http-equiv="Content-Security-Policy"\s+content="([^"]+)"/);
    if (!csp) problems.push(`${rel}: CSP がない`);
    else {
      if (!/script-src 'self'(;|$)/.test(csp[1]))
        problems.push(`${rel}: script-src が 'self' のみになっていない`);
      if (!/object-src 'none'/.test(csp[1])) problems.push(`${rel}: object-src 'none' がない`);
      if (/unsafe-(inline|eval)/.test(csp[1])) problems.push(`${rel}: CSP に unsafe-* がある`);
    }
    for (const m of src.matchAll(/<script[^>]+src="([^"]+)"/g))
      if (/^(https?:)?\/\//.test(m[1])) problems.push(`${rel}: 外部スクリプト ${m[1]}`);
    for (const m of src.matchAll(/<a\s[^>]*target="_blank"[^>]*>/g))
      if (!/rel="[^"]*noopener/.test(m[0]))
        problems.push(`${rel}: target=_blank に rel=noopener がない`);
  } else {
    const lines = src.split('\n');
    lines.forEach((line, i) => {
      for (const [re, msg] of JS_RULES) if (re.test(line)) problems.push(`${rel}:${i + 1}: ${msg}`);
      // 整形でオブジェクトのキーが別の行に分かれるので、前後3行をまとめて見る
      const near = lines.slice(Math.max(0, i - 3), i + 4).join('\n');
      if (/target:\s*'_blank'/.test(line) && !/rel:\s*'[^']*noopener/.test(near))
        problems.push(`${rel}:${i + 1}: target=_blank に rel=noopener がない`);
    });
    if (/import\s[^;]*from\s+['"]https?:/.test(src))
      problems.push(`${rel}: 外部モジュールの import`);
  }
  if (/sk-ant-[A-Za-z0-9_-]{8,}/.test(src))
    problems.push(`${rel}: APIキーらしき文字列（sk-ant-…）`);
  if (
    !/^(server|functions)\//.test(rel.replaceAll('\\', '/')) &&
    /api\.anthropic\.com|x-api-key|anthropic-dangerous-direct-browser-access/i.test(src)
  ) {
    problems.push(
      `${rel}: ブラウザ側のコードから Anthropic API を直接呼んでいる（中継サーバー経由にする）`,
    );
  }
}

if (problems.length) {
  console.error(
    `✗ セキュリティチェック: ${problems.length} 件の問題\n${problems.map((p) => `  - ${p}`).join('\n')}`,
  );
  process.exit(1);
}
console.log(`✓ セキュリティチェック: ${files.length} ファイル、問題なし`);
