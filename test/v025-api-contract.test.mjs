// SPDX-License-Identifier: MIT
//
// stratos against what the cloudcdn.pro API really checks and sends
// (sebastienrousseau/cloudcdn.pro functions/api, origin/main 569aa6d).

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
