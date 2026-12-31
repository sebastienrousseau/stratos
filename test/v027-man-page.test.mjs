// SPDX-License-Identifier: Apache-2.0 OR MIT
//
// The manual page that scripts/make-man.mjs generates: it has the
// commands, options and variables of stratos.mjs and no others, and every
// package installs it.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..');
const read = (path) => readFileSync(join(REPO, path), 'utf8');

/** What a script of this repository prints; a failure is an error. */
function run(...args) {
  const env = { ...process.env, STRATOS_CI: '0', NO_COLOR: '1', STRATOS_NO_KEYCHAIN: '1' };
  const r = spawnSync(process.execPath, args, { cwd: REPO, encoding: 'utf8', env });
  assert.equal(r.status, 0, r.stderr);
  return r.stdout;
}

const page = run('scripts/make-man.mjs').replaceAll('\\-', '-');
const help = run('stratos.mjs', 'help');
const schema = JSON.parse(run('stratos.mjs', 'schema', '--output', 'json'));

/** The part of the page under one `.SH` heading. */
const section = (title) => page.split('\n.SH ').find((part) => part.startsWith(`${title}\n`));
/** The tags (`.TP`) of a section. */
const tags = (title) => [...section(title).matchAll(/^\.TP\n\.B (.*)$/gm)].map((m) => m[1]);
const sorted = (values) => [...new Set(values)].sort();

test('v0.0.27: the page names the version it was made for', () => {
  const { version } = JSON.parse(read('package.json'));
  assert.match(page, new RegExp(`^\\.TH STRATOS 1 \\S+ "stratos ${version.replaceAll('.', '\\.')}"`));
});

test('v0.0.27: the page and the root help have every command', () => {
  const names = schema.commands.map(({ name }) => name);
  const described = [...section('COMMANDS').matchAll(/^\.SS (.*)$/gm)].map((m) => m[1]);
  assert.deepEqual(sorted(described), sorted(names));
  const listed = [...help.matchAll(/^ {2}([a-z]+)\b/gm)].map((m) => m[1]);
  assert.deepEqual(sorted(listed), sorted(names));
});

test('v0.0.27: OPTIONS has the global options of --help, and no others', () => {
  const global = help.split('Global options\n')[1].split('\n\n')[0];
  const listed = [...global.matchAll(/^ {2}(--?.*?)(?: {2}|$)/gm)].map((m) => m[1]);
  assert.ok(listed.includes('--help | -h'));
  assert.deepEqual(sorted(tags('OPTIONS')), sorted(listed));
});

test('v0.0.27: ENVIRONMENT has the variables that stratos reads, and no others', () => {
  const used = [...read('stratos.mjs').matchAll(/process\.env\.([A-Z_]+)/g)].map((m) => m[1]);
  const named = section('ENVIRONMENT').match(/\b(?:CI|CIRCLECI|EDITOR|VISUAL|[A-Z]+(?:_[A-Z]+)+)\b/g);
  assert.deepEqual(sorted(named), sorted(used));
});

test('v0.0.27: EXIT STATUS has every status that a command declares', () => {
  const declared = schema.commands.flatMap(({ exits }) => exits.map(String));
  assert.deepEqual(sorted(tags('EXIT STATUS')), sorted([...declared, '130']));
});

test('v0.0.27: npm and Homebrew install the page', () => {
  const { man, files, scripts } = JSON.parse(read('package.json'));
  assert.deepEqual(man, ['man/stratos.1']);
  assert.ok(files.includes('man/stratos.1'));
  assert.equal(scripts.prepack, 'node scripts/make-man.mjs man/stratos.1');
  const formula = run('scripts/make-homebrew.mjs', '0.0.27');
  assert.match(formula, /url ".*\/v0\.0\.27\/stratos\.1"/);
  assert.match(formula, /man1\.install "stratos\.1"/);
  // The job that writes the real checksums needs the page beside the binaries.
  assert.match(read('.github/workflows/release.yml'), /--pattern 'stratos\.1'/);
});
