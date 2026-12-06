// SPDX-License-Identifier: MIT
//
// A tool has no output schema, so its description is the only place an
// MCP client learns what a call returns. Each of the 12 tools is called
// once through `stratos mcp serve`, against a mock CloudCDN API that answers with the
// shapes the real endpoints send (cloudcdn.pro functions/api). Every
// field of the result must be named in the tool's description: the
// top-level keys, and the keys of the objects in a returned list. Each
// description must also name a sibling tool, so a client can tell when
// to use another one instead.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const CLI = join(dirname(fileURLToPath(import.meta.url)), '..', 'stratos.mjs');

/** Body the mock API sends for each path. */
const ROUTES = {
  '/api/health': {
    status: 'ok', timestamp: '2026-12-05T10:00:00.000Z', apiVersion: '1',
    bindings: { assets: true, kv: true },
    checks: [{ name: 'ai', configured: true, healthy: true, method: 'shape', optional: true }],
  },
  '/api/purge': {
    success: true, purged: ['https://cloudcdn.pro/acme/v1/hero.webp'],
    remaining_today: 99, cloudflare: { success: true },
  },
  '/api/assets': {
    Pagination: { Page: 1, PerPage: 50, TotalItems: 1, TotalPages: 1 },
    Data: [{ name: 'hero.webp', path: 'acme/v1/hero.webp', project: 'acme', category: 'images', format: 'webp', size: 1024 }],
  },
  '/api/insights/summary': {
    Period: { Days: 7, Zone: 'all' }, TotalRequests: 10, TotalBandwidth: '1.0 KB',
    TotalBandwidthBytes: 1024, CacheHitRate: '90.0%', UniqueCountries: 2,
    DateFetched: '2026-12-05T10:00:00.000Z',
  },
  '/api/insights/top-assets': {
    Period: { Days: 7 }, Assets: [{ Path: '/acme/v1/hero.webp', Requests: 10 }],
    DateFetched: '2026-12-05T10:00:00.000Z',
  },
  '/api/ai/alt-text': {
    url: '/acme/v1/hero.webp', alt: 'A red kite', model: 'm', source: 'ai',
    degraded: false, dateGenerated: '2026-12-05T10:00:00.000Z',
  },
  '/api/ai/moderate': {
    url: '/acme/v1/hero.webp', safe: true, verdict: 'safe', categories: { nudity: 0 },
    reasoning: 'r', model: 'm', source: 'ai', degraded: false,
    dateGenerated: '2026-12-05T10:00:00.000Z',
  },
  '/api/search': {
    results: [{ name: 'logo.svg', path: 'acme/v1/logo.svg', project: 'acme', category: 'logos', format: 'svg', size: 512, score: 0.9 }],
    query: 'logo', count: 1, mode: 'vector', degraded: false,
  },
  '/api/logs': {
    Period: { Days: 1, Level: 'error' }, Count: 1, DateFetched: '2026-12-05T10:00:00.000Z',
    Entries: [{ timestamp: '2026-12-05T10:00:00.000Z', level: 'error', code: 'E', message: 'm' }],
  },
  // No /api/billing/usage: cloudcdn.pro has none, so cost and carbon
  // take their usage from the statistics totals.
  '/api/core/statistics': {
    Period: { Days: 7, Zone: 'all' },
    Summary: { TotalRequests: 1000, TotalBandwidth: 1024 ** 3, TotalBandwidthHuman: '1.00 GB', CacheHitRate: 'N/A', UniqueCountries: 0 },
    Daily: [], TopAssets: [], GeoDistribution: [],
  },
};

/** Arguments for one valid call of each tool. */
const CALLS = {
  cloudcdn_health: {},
  cloudcdn_purge: { urls: ['https://cloudcdn.pro/acme/v1/hero.webp'] },
  cloudcdn_assets: { project: 'acme' },
  cloudcdn_insights_summary: { days: 7 },
  cloudcdn_insights_top: { days: 7 },
  cloudcdn_ai_alt: { url: '/acme/v1/hero.webp' },
  cloudcdn_ai_moderate: { url: '/acme/v1/hero.webp' },
  cloudcdn_search: { q: 'logo' },
  cloudcdn_signed: { path: '/acme/v1/report.pdf', expires: 1767225600, secret: 's' },
  cloudcdn_logs_query: { level: 'error' },
  cloudcdn_cost: { days: 7 },
  cloudcdn_carbon: { days: 7, 'intensity-below': 1000 },
};

/**
 * Field names a client can read from one tool result: the query keys of
 * a URL, the keys of the objects in a list, or the keys of an object and
 * of the objects in its list-valued fields.
 *
 * @param {string} text - The tool's stdout.
 * @returns {string[]}
 */
function fieldsOf(text) {
  if (text.startsWith('http')) return [...new URL(text.trim()).searchParams.keys()];
  const body = JSON.parse(text);
  const rows = (v) => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object') : []);
  if (Array.isArray(body)) return rows(body).flatMap(Object.keys);
  return Object.entries(body).flatMap(([k, v]) => [k, ...rows(v).flatMap(Object.keys)]);
}

/** Whether `text` names `word` as a whole word. */
const names = (text, word) => new RegExp(`(^|[^\\w-])${word}([^\\w-]|$)`).test(text);

/**
 * Run `stratos mcp serve` against `base`, list the tools and call each
 * one once with its {@link CALLS} arguments.
 *
 * @param {string} base - Mock API origin.
 * @returns {Promise<{ tools: Array<Object>, results: Map<string, Object> }>}
 */
function serve(base) {
  return new Promise((resolve, reject) => {
    const child = spawn(process.execPath, [CLI, 'mcp', 'serve'], {
      env: {
        ...process.env, CLOUDCDN_URL: base, CLOUDCDN_ACCOUNT_KEY: 'k', CLOUDCDN_ACCESS_KEY: 'k',
        STRATOS_NO_KEYCHAIN: '1', STRATOS_CI: '0', NO_COLOR: '1',
      },
    });
    let stdout = '';
    child.stdout.on('data', (d) => { stdout += d; });
    const timer = setTimeout(() => { child.kill(); reject(new Error('timeout')); }, 15000);
    child.on('close', () => {
      clearTimeout(timer);
      const byId = new Map(stdout.trim().split('\n').map((l) => JSON.parse(l)).map((m) => [m.id, m]));
      const order = Object.keys(CALLS);
      resolve({
        tools: byId.get(0).result.tools,
        results: new Map(order.map((n, i) => [n, byId.get(i + 1).result])),
      });
    });
    const send = (m) => child.stdin.write(JSON.stringify(m) + '\n');
    send({ jsonrpc: '2.0', id: 0, method: 'tools/list', params: {} });
    Object.entries(CALLS).forEach(([name, args], i) =>
      send({ jsonrpc: '2.0', id: i + 1, method: 'tools/call', params: { name, arguments: args } }));
    child.stdin.end();
  });
}

test('mcp descriptions: every tool names its result fields and a sibling', async () => {
  let srv;
  try {
    srv = createServer((req, res) => {
      const body = ROUTES[new URL(req.url, 'http://x').pathname];
      res.writeHead(body ? 200 : 404, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify(body || { error: 'not found' }));
    });
    await new Promise((resolve) => srv.listen(0, '127.0.0.1', resolve));
    const { tools, results } = await serve(`http://127.0.0.1:${srv.address().port}`);
    assert.deepEqual(tools.map((t) => t.name).sort(), Object.keys(CALLS).sort());
    const missing = [];
    for (const tool of tools) {
      const r = results.get(tool.name);
      assert.ok(!r.isError, `${tool.name} failed: ${r.content[0].text}`);
      for (const field of new Set(fieldsOf(r.content[0].text.split('\n')[0]))) {
        if (!names(tool.description, field)) missing.push(`${tool.name}: result field "${field}"`);
      }
      const siblings = tools.filter((t) => t.name !== tool.name && tool.description.includes(t.name));
      if (siblings.length === 0) missing.push(`${tool.name}: names no sibling tool`);
    }
    assert.deepEqual(missing, []);
  } finally {
    if (srv) srv.close();
  }
});
