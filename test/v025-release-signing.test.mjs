// SPDX-License-Identifier: MIT
//
// v0.0.25 regression tests for the 0.0.24 release run:
//   (1) the GitHub release was titled `@sebastienrousseau/stratos 0.0.24`;
//       the release title is `stratos <version>`
//   (2) homebrew-tap and scoop-bucket require verified signatures on main,
//       and tap-bump and scoop-bump pushed an unsigned git commit, so
//       neither pull request could be merged; the jobs now commit through
//       the GraphQL createCommitOnBranch API, which GitHub signs
//   (3) Homebrew refused to load the formula from the untrusted tap, so
//       the homebrew smoke test failed before reading its version

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { fileURLToPath } from 'node:url';
import { dirname, join } from 'node:path';
import { readFile } from 'node:fs/promises';

const REPO = join(dirname(fileURLToPath(import.meta.url)), '..');
// Windows checkouts may use CRLF; the job regex anchors on `\n`.
const workflow = async () =>
  (await readFile(join(REPO, '.github', 'workflows', 'release.yml'), 'utf8')).replace(/\r\n/g, '\n');
const job = (yaml, name) => {
  const body = yaml.match(new RegExp(`^  ${name}:\\n([\\s\\S]*?)(?=^  [a-z-]+:$|(?![\\s\\S]))`, 'm'));
  assert.ok(body, `${name} job exists`);
  return body[1];
};

test('v0.0.25 fix #1: the GitHub release is titled "stratos <version>"', async () => {
  const yaml = await workflow();
  assert.match(yaml, /^\s+name: 'stratos \$\{\{ steps\.notes\.outputs\.version \}\}'$/m);
  assert.doesNotMatch(yaml, /name: '@sebastienrousseau\/stratos /);
});

for (const [name, source] of [['tap-bump', 'stratos.rb'], ['scoop-bump', 'stratos.scoop.json']]) {
  test(`v0.0.25 fix #2: ${name} makes a signed commit through the API`, async () => {
    const body = job(await workflow(), name);
    assert.match(body, /createCommitOnBranch\(input: \$input\)/);
    assert.match(body, new RegExp(`base64 -w0 ${source.replace('.', '\\.')}`));
    assert.match(body, /expectedHeadOid: \$head/);
    assert.match(body, /--jq \.commit\.verification\.verified/);
    assert.match(body, /if \[ "\$verified" != true \]; then/);
    assert.doesNotMatch(body, /^\s+git (commit|push|clone)\b/m);
  });

  test(`v0.0.25 fix #2: ${name} resets a leftover branch to main`, async () => {
    const body = job(await workflow(), name);
    assert.match(body, /gh api -X PATCH "repos\/\$\{repo\}\/git\/refs\/heads\/\$\{branch\}" \\\n\s+-f sha="\$main_sha" -F force=true/);
  });
}

test('v0.0.25 fix #3: the homebrew smoke test trusts the tap first', async () => {
  const body = job(await workflow(), 'smoke-verify');
  const tap = body.indexOf('brew tap sebastienrousseau/tap');
  const trust = body.indexOf('brew trust sebastienrousseau/tap');
  const info = body.indexOf('brew info --json=v2 sebastienrousseau/tap/stratos');
  assert.ok(tap >= 0 && trust > tap && info > trust, 'tap, then trust, then info');
});
