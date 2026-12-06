// SPDX-License-Identifier: MIT
//
// stratos against the response shapes the cloudcdn.pro API really sends.
//
// Every mock body below is copied from the handler that serves it in
// sebastienrousseau/cloudcdn.pro (functions/api, origin/main 569aa6d).
// Earlier fixtures invented shapes (`assets`, `logs`, top-level
// `TotalPages`, a `regions` list on /api/core/statistics) that the API
// never sends, so the commands passed their tests and returned nothing
// in production.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createServer } from 'node:http';
import { createHmac } from 'node:crypto';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const CLI = join(dirname(fileURLToPath(import.meta.url)), '..', 'stratos.mjs');
const AUTH = { CLOUDCDN_ACCOUNT_KEY: 'k', CLOUDCDN_ACCESS_KEY: 'k' };

/**
 * Serve `routes` (pathname to body, or to a function of the request
 * URL returning a body) on a loopback port while `fn` runs. Unknown
 * paths answer 404 like the Pages router does.
 */
function withServer(routes, fn) {
  return new Promise((resolve, reject) => {
    const seen = [];
    const srv = createServer((req, res) => {
      const url = new URL(req.url, 'http://x');
      seen.push(url.pathname + url.search);
      const route = routes[url.pathname];
      const body = typeof route === 'function' ? route(url) : route;
      res.writeHead(body ? 200 : 404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(body || { HttpCode: 404, Message: 'Not found' }));
    });
    srv.listen(0, '127.0.0.1', async () => {
      try { const r = await fn(`http://127.0.0.1:${srv.address().port}`, seen); srv.close(); resolve(r); }
      catch (e) { srv.close(); reject(e); }
    });
  });
}

/** Run the CLI and collect its streams and exit status. */
function run(args, env = {}) {
  return new Promise((resolve) => {
    const child = spawn(process.execPath, [CLI, ...args], {
      env: { ...process.env, STRATOS_CI: '0', NO_COLOR: '1', STRATOS_NO_KEYCHAIN: '1', CLOUDCDN_RETRIES: '0', ...env },
    });
    let stdout = ''; let stderr = '';
    child.stdout.on('data', (d) => stdout += d);
    child.stderr.on('data', (d) => stderr += d);
    child.on('close', (code) => resolve({ status: code, stdout, stderr }));
  });
}

/** Call one MCP tool through `stratos mcp serve` and return its result. */
function mcpCall(base, name, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [CLI, 'mcp', 'serve'], {
      env: { ...process.env, ...AUTH, CLOUDCDN_URL: base, CLOUDCDN_RETRIES: '0', STRATOS_NO_KEYCHAIN: '1', STRATOS_CI: '0', NO_COLOR: '1' },
    });
    let stdout = '';
    child.stdout.on('data', (d) => { stdout += d; });
    const timer = setTimeout(() => { child.kill(); reject(new Error('timeout')); }, 15000);
    child.on('close', () => {
      clearTimeout(timer);
      resolve(JSON.parse(stdout.trim().split('\n').pop()).result);
    });
    child.stdin.end(JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'tools/call', params: { name, arguments: args } }) + '\n');
  });
}

// ─── 1. Signed URLs ──────────────────────────────────────────────────

/**
 * The checks functions/api/signed.js onRequestGet runs before it
 * fetches the asset, in the same order and with the same messages
 * (bot, rate-limit and fetch steps left out). Copied, not imported:
 * the API lives in another repository.
 *
 * @returns {string} 'verified' or the API's error message.
 */
function apiVerify(secret, signedUrl, nowSeconds) {
  const url = new URL(signedUrl);
  const path = url.searchParams.get('path');
  const expires = url.searchParams.get('expires');
  const sig = url.searchParams.get('sig');
  if (!path || !expires || !sig) return 'Missing required parameters: path, expires, sig';
  if (!path.startsWith('/') || path.includes('..') || path.includes('\0') || path.includes('//')) return 'Invalid path format';
  const expiresNum = parseInt(expires, 10);
  if (isNaN(expiresNum)) return 'Invalid expires parameter';
  if (nowSeconds > expiresNum) return 'URL expired';
  const expected = createHmac('sha256', secret).update(`${path}:${expires}`).digest('hex');
  if (expected.length !== sig.length) return 'Invalid signature';
  let diff = 0;
  for (let i = 0; i < expected.length; i++) diff |= expected.charCodeAt(i) ^ sig.charCodeAt(i);
  return diff === 0 ? 'verified' : 'Invalid signature';
}

test('signed: the API verifies a stratos-signed URL', async () => {
  for (const path of ['/clients/acme/report.pdf', '/acme/v1/Q4 report (final).pdf', '/acme/ü/é+&=?.pdf']) {
    const r = await run(['signed', path, '--expires', '2000000000'], { SIGNED_URL_SECRET: 'topsecret' });
    assert.equal(r.status, 0, r.stderr);
    assert.equal(apiVerify('topsecret', r.stdout.trim(), 1_900_000_000), 'verified', path);
    assert.equal(apiVerify('other', r.stdout.trim(), 1_900_000_000), 'Invalid signature');
    assert.equal(apiVerify('topsecret', r.stdout.trim(), 2_000_000_001), 'URL expired');
  }
});

test('signed: the MCP tool output verifies too', async () => {
  const result = await mcpCall('http://127.0.0.1:9', 'cloudcdn_signed',
    { path: '/acme/v1/report.pdf', expires: 2000000000, secret: 's' });
  assert.ok(!result.isError, result.content[0].text);
  assert.equal(apiVerify('s', result.content[0].text.trim(), 1_900_000_000), 'verified');
});

// ─── 2. insights top ─────────────────────────────────────────────────

// functions/api/insights/top-assets.js
const TOP_ASSETS = {
  Period: { Days: 7 },
  Assets: [{ Path: '/acme/v1/hero.webp', Requests: 5400 }, { Path: '/acme/v1/logo.svg', Requests: 3200 }],
  DateFetched: '2026-12-05T10:00:00.000Z',
};

test('insights top: returns the Assets the API sends', async () => {
  await withServer({ '/api/insights/top-assets': TOP_ASSETS }, async (base) => {
    const r = await run(['insights', 'top', '--json'], { ...AUTH, CLOUDCDN_URL: base });
    assert.equal(r.status, 0, r.stderr);
    assert.deepEqual(JSON.parse(r.stdout), TOP_ASSETS.Assets);
    const m = await mcpCall(base, 'cloudcdn_insights_top', { days: 7 });
    assert.deepEqual(JSON.parse(m.content[0].text), TOP_ASSETS.Assets);
  });
});

// ─── 3. logs query ───────────────────────────────────────────────────

// functions/api/logs.js queryLogs
const LOGS = {
  Period: { Days: 1, Level: 'error' },
  Entries: [{ timestamp: '2026-12-05T10:00:00.000Z', level: 'error', code: 'E_ORIGIN', message: 'origin timeout' }],
  Count: 1,
  DateFetched: '2026-12-05T10:00:01.000Z',
};

test('logs query: returns the Entries the API sends', async () => {
  await withServer({ '/api/logs': LOGS }, async (base) => {
    const r = await run(['logs', 'query', '--level', 'error', '--json'], { ...AUTH, CLOUDCDN_URL: base });
    assert.equal(r.status, 0, r.stderr);
    assert.deepEqual(JSON.parse(r.stdout), LOGS.Entries);
    const m = await mcpCall(base, 'cloudcdn_logs_query', { level: 'error' });
    assert.deepEqual(JSON.parse(m.content[0].text), LOGS.Entries);
  });
});

// ─── 4. cost and carbon ──────────────────────────────────────────────

// functions/api/core/statistics.js; there is no /api/billing/usage.
const STATISTICS = {
  Period: { Days: 7, Zone: 'all' },
  Summary: {
    TotalRequests: 10_000_000, TotalBandwidth: 500 * 1024 ** 3, TotalBandwidthHuman: '500.00 GB',
    CacheHitRate: '93.4%', UniqueCountries: 12,
  },
  Daily: [], TopAssets: [], GeoDistribution: [],
};

test('cost: without a billing endpoint, projects from the statistics totals', async () => {
  await withServer({ '/api/core/statistics': STATISTICS }, async (base, seen) => {
    const r = await run(['cost', '--days', '7', '--output', 'json'], { ...AUTH, CLOUDCDN_URL: base });
    assert.equal(r.status, 0, r.stderr);
    const body = JSON.parse(r.stdout);
    assert.equal(body.mode, 'projected');
    assert.deepEqual(body.regions, [{ region: 'global', requests: 10_000_000, bandwidth_gb: 500, cost_usd: 27 }]);
    assert.equal(body.total_usd, 27);
    assert.match(r.stderr, /billing usage unavailable \(HTTP 404\)/);
    assert.ok(seen.some((u) => u.startsWith('/api/billing/usage')));
    const m = await mcpCall(base, 'cloudcdn_cost', { days: 7 });
    assert.ok(!m.isError, m.content[0].text);
    assert.equal(JSON.parse(m.content[0].text.split('\n')[0]).regions[0].requests, 10_000_000);
  });
});

test('carbon: without a billing endpoint, uses the statistics totals', async () => {
  await withServer({ '/api/core/statistics': STATISTICS }, async (base) => {
    const r = await run(['carbon', '--days', '7', '--no-live-intensity', '--output', 'json'], { ...AUTH, CLOUDCDN_URL: base });
    assert.equal(r.status, 0, r.stderr);
    const body = JSON.parse(r.stdout);
    assert.equal(body.regions.length, 1);
    assert.equal(body.regions[0].region, 'global');
    assert.equal(body.regions[0].requests, 10_000_000);
    // 10M × 1e-7 + 500 GB × 2e-4 = 1.1 kWh × 400 g/kWh = 440 g
    assert.equal(body.totals.total_co2e_g, 440);
    const m = await mcpCall(base, 'cloudcdn_carbon', { days: 7 });
    assert.ok(!m.isError, m.content[0].text);
    assert.equal(JSON.parse(m.content[0].text.split('\n')[0]).regions[0].requests, 10_000_000);
  });
});

test('cost and carbon: statistics without totals fail instead of reporting zero', async () => {
  await withServer({ '/api/core/statistics': { Period: { Days: 7 } } }, async (base) => {
    for (const cmd of [['cost', '--projected'], ['carbon', '--no-live-intensity']]) {
      const r = await run([...cmd, '--days', '7', '--json'], { ...AUTH, CLOUDCDN_URL: base });
      assert.equal(r.status, 69, `${cmd[0]}: ${r.stdout}`);
      assert.equal(r.stdout, '');
      assert.match(r.stderr, /usage unavailable/);
    }
  });
});

// ─── 5. assets pagination ────────────────────────────────────────────

/**
 * functions/api/assets.js: Data plus a nested Pagination object, three
 * one-item pages; a page past the last is empty, as the API's slice is.
 */
const assetsPage = (url) => {
  const page = Number(url.searchParams.get('page') || '1');
  const Data = page <= 3
    ? [{ name: `f${page}.svg`, path: `acme/f${page}.svg`, project: 'acme', category: 'logos', format: 'svg', size: page }]
    : [];
  return {
    Pagination: { Page: page, PerPage: 1, TotalItems: 3, TotalPages: 3 },
    Filters: { Project: null, Category: null, Format: null, Query: null },
    DateFetched: '2026-12-05T10:00:00.000Z',
    Data,
  };
};

test('assets --all: follows Pagination.TotalPages', async () => {
  await withServer({ '/api/assets': assetsPage }, async (base, seen) => {
    const r = await run(['assets', '--all', '--json'], { ...AUTH, CLOUDCDN_URL: base });
    assert.equal(r.status, 0, r.stderr);
    assert.deepEqual(JSON.parse(r.stdout).map((a) => a.path), ['acme/f1.svg', 'acme/f2.svg', 'acme/f3.svg']);
    assert.equal(seen.length, 3);
    assert.match(r.stderr, /3 asset\(s\) across 3 page\(s\)/);
  });
});

test('assets: prints the page N of M hint from Pagination', async () => {
  await withServer({ '/api/assets': assetsPage }, async (base) => {
    const r = await run(['assets', '--page', '2', '--json'], { ...AUTH, CLOUDCDN_URL: base });
    assert.equal(r.status, 0, r.stderr);
    assert.match(r.stderr, /page 2 of 3/);
  });
});

// ─── 6. Other list envelopes ─────────────────────────────────────────

// Each list's key and row shape as its handler sends it.
const LISTS = [
  // functions/api/insights/geography.js
  { args: ['insights', 'geo'], path: '/api/insights/geography',
    body: { Period: { Days: 7 }, Countries: [{ CountryCode: 'GB', Requests: 12 }], DateFetched: '2026-12-05T10:00:00.000Z' },
    key: 'Countries' },
  // functions/api/core/audit-logs.js
  { args: ['audit'], path: '/api/core/audit-logs',
    body: { Period: { Days: 7, Action: null, Limit: 500 }, Entries: [{ timestamp: '2026-12-05T10:00:00.000Z', action: 'purge' }], Count: 1 },
    key: 'Entries' },
  // functions/api/tokens.js
  { args: ['tokens', 'list'], path: '/api/tokens',
    body: { Tokens: [{ id: 't1', name: 'ci', prefix: 'cdn_', scopes: ['assets:read'], createdAt: '2026', expiresAt: null, lastUsedAt: null }], Count: 1 },
    key: 'Tokens' },
  // functions/api/webhooks.js
  { args: ['webhooks', 'list'], path: '/api/webhooks',
    body: { Webhooks: [{ id: 'w1', url: 'https://example.com/hook', events: ['purge'], createdAt: '2026' }], Count: 1 },
    key: 'Webhooks' },
];

for (const { args, path, body, key } of LISTS) {
  test(`${args.join(' ')}: returns the ${key} the API sends`, async () => {
    await withServer({ [path]: body }, async (base) => {
      const r = await run([...args, '--json'], { ...AUTH, CLOUDCDN_URL: base });
      assert.equal(r.status, 0, r.stderr);
      assert.deepEqual(JSON.parse(r.stdout), body[key]);
    });
  });
}
