// SRS-031 / URS-022: post-deploy live check. Usage: npm run live-check -- <url> [--no-lighthouse] [--preview]
// Fails (exit 1) unless the deployed site serves the exact verified dist/ build with every
// required header, zero CSP violations, no injected third-party scripts, and Lighthouse >= 95.
import { createHash } from 'node:crypto';
import { execFileSync } from 'node:child_process';
import { readdirSync, readFileSync } from 'node:fs';
import { chromium } from '@playwright/test';
import { waitForDeploy } from './live-wait.mjs';
import { hasNoindex } from './seo-policy.mjs';
import { SECURITY_HEADERS, HTML_CACHE, ASSET_CACHE, ASSETS_DIR, buildAssetPaths } from '../src/lib/security-headers.mjs';

const base = process.argv.slice(2).find((a) => !a.startsWith('--'))?.replace(/\/$/, '');
if (!base) { console.error('usage: npm run live-check -- <url>'); process.exit(2); }
const failures = [];
const check = (ok, msg) => { console.log(`${ok ? 'PASS' : 'FAIL'} ${msg}`); if (!ok) failures.push(msg); };
const sha = (b) => createHash('sha256').update(b).digest('hex');
const project = readdirSync('dist/projects')[0];
const pages = ['/', `/projects/${project}/`];

// Wait for propagation (SRS-031): retry only on 404 / connection error / PREVIOUS_HASH still served.
const ready = await waitForDeploy({
  url: `${base}/`, distHash: sha(readFileSync('dist/index.html')), previousHash: process.env.PREVIOUS_HASH ?? '',
  expectedHeaders: { ...SECURITY_HEADERS, 'Cache-Control': HTML_CACHE }, log: console.log,
});
if (!ready.ok) { console.error(`FAIL propagation wait: ${ready.reason}`); process.exit(1); }
console.log(`PASS deploy is serving the dist build (attempt ${ready.attempts})`);

for (const p of pages) {
  const r = await fetch(base + p, { redirect: 'follow' });
  check(r.ok, `${p} status ${r.status}`);
  if (!process.argv.includes('--preview')) check(!hasNoindex(r.headers.get('x-robots-tag')), `${p} no X-Robots-Tag noindex in production (${JSON.stringify(r.headers.get('x-robots-tag'))})`);
  for (const [k, v] of Object.entries({ ...SECURITY_HEADERS, 'Cache-Control': HTML_CACHE })) {
    check(r.headers.get(k) === v, `${p} ${k} = ${JSON.stringify(r.headers.get(k))}`);
  }
  const body = Buffer.from(await r.arrayBuffer());
  const local = readFileSync(`dist${p}index.html`);
  check(sha(body) === sha(local), `${p} served HTML sha256 ${sha(body).slice(0, 12)} == dist ${sha(local).slice(0, 12)}`);
}
const assetResponse = (path, response) =>
  `${path} HTTP ${response.status} Cache-Control=${JSON.stringify(response.headers.get('Cache-Control'))} CF-Cache-Status=${JSON.stringify(response.headers.get('CF-Cache-Status'))}`;
for (const path of buildAssetPaths()) {
  const response = await fetch(base + path);
  check(response.ok && response.headers.get('Cache-Control') === ASSET_CACHE, assetResponse(path, response));
  const remoteHash = sha(Buffer.from(await response.arrayBuffer()));
  const localHash = sha(readFileSync(`dist${path}`));
  check(remoteHash === localHash, `${path} served sha256 ${remoteHash.slice(0, 12)} == dist ${localHash.slice(0, 12)}`);
}
const missingPath = `/${ASSETS_DIR}/__live-check-missing__.js`;
const missing = await fetch(base + missingPath);
check(missing.status === 404 && missing.headers.get('Cache-Control') === HTML_CACHE, assetResponse(missingPath, missing));
await missing.body?.cancel();

const origin = new URL(base).origin;
const browser = await chromium.launch();
try {
  for (const p of pages) {
    const page = await browser.newPage();
    const violations = [];
    const foreign = [];
    page.on('console', (m) => { if (/Content Security Policy|Refused to/i.test(m.text())) violations.push(m.text()); });
    page.on('request', (rq) => { if (rq.resourceType() === 'script' && new URL(rq.url()).origin !== origin) foreign.push(rq.url()); });
    await page.addInitScript(() => { window.__csp = []; document.addEventListener('securitypolicyviolation', (e) => window.__csp.push(`${e.violatedDirective} ${e.blockedURI}`)); });
    await page.goto(base + p, { waitUntil: 'networkidle' });
    await page.mouse.wheel(0, 4000); await page.waitForTimeout(500);
    violations.push(...(await page.evaluate(() => window.__csp)));
    const scripts = await page.$$eval('script', (s) => s.map((x) => x.src || '[inline]'));
    foreign.push(...scripts.filter((s) => s === '[inline]' || new URL(s).origin !== origin));
    check(violations.length === 0, `${p} CSP violations: ${violations.length ? violations.join(' | ') : 0}`);
    check(foreign.length === 0, `${p} injected/third-party scripts: ${foreign.length ? foreign.join(' | ') : 0}`);
    await page.close();
  }
} finally { await browser.close(); }

if (!process.argv.includes('--no-lighthouse')) {
  execFileSync('node', ['scripts/lighthouse.mjs', ...(process.argv.includes('--preview') ? ['--preview'] : [])], { stdio: 'inherit', env: { ...process.env, BASE_URL: base } });
  const summary = JSON.parse(readFileSync('lighthouse/summary.json', 'utf8'));
  for (const [k, v] of Object.entries(summary)) {
    for (const c of ['performance', 'accessibility', 'best-practices', 'seo']) check(v[c] >= 95, `Lighthouse ${k} ${c} ${v[c]} >= 95`);
  }
}
if (failures.length) { console.error(`\nLIVE CHECK FAILED (${failures.length})`); process.exit(1); }
console.log('\nLIVE CHECK PASSED');
