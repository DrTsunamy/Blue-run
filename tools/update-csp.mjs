// Re-computes the inline-script hashes in index.html's Content-Security-Policy.
// Run after editing any inline <script>:   node tools/update-csp.mjs
// Verify only (exit code 1 if stale):      node tools/update-csp.mjs --check
import { createHash } from 'node:crypto';
import { readFileSync, writeFileSync } from 'node:fs';

const file = new URL('../index.html', import.meta.url);
const html = readFileSync(file, 'utf8');
// Browsers normalise CRLF to LF before hashing, so do the same here.
const hashes = [...html.replace(/\r\n?/g, '\n').matchAll(/<script>([\s\S]*?)<\/script>/g)]
  .map(m => `'sha256-${createHash('sha256').update(m[1]).digest('base64')}'`);
const directive = ['script-src', ...hashes,
  'https://cdn.jsdelivr.net/npm/three@0.128.0/',
  'https://unpkg.com/three@0.128.0/build/three.min.js'].join(' ');

const pattern = /(http-equiv="Content-Security-Policy" content="[^"]*?)script-src [^;"]*/;
if (!hashes.length || !pattern.test(html)) throw new Error('CSP tag or inline scripts not found in index.html');
const out = html.replace(pattern, (_, head) => head + directive);

if (out === html) console.log('CSP hashes are up to date.');
else if (process.argv.includes('--check')) { console.error('CSP hashes are stale. Run: node tools/update-csp.mjs'); process.exit(1); }
else { writeFileSync(file, out); console.log(`Updated ${hashes.length} CSP script hashes.`); }
