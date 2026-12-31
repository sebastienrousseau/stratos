#!/usr/bin/env node
// SPDX-License-Identifier: Apache-2.0 OR MIT
//
// Generate the manual page `stratos(1)` from the CLI itself: the commands
// from `stratos schema` with the text of `stratos help <command>`, the
// global options from `stratos help`, and the exit statuses from
// `stratos explain`. Only what the CLI cannot print (the description, the
// variables' meaning, the examples) is written here, and
// test/v027-man-page.test.mjs compares that with the CLI too.
//
// Usage:
//   node scripts/make-man.mjs          # to standard output
//   node scripts/make-man.mjs <file>   # to a file, folder included
//
// npm runs the second form in `prepack`, so the package installs the page.
//
// Why not pandoc / marked-man? Both work but each adds a dependency
// outside the Node standard library.

import { spawnSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { dirname, resolve } from 'node:path';

const CLI = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'stratos.mjs');
const REPOSITORY = 'https://github.com/sebastienrousseau/stratos';

const DESCRIPTION = [
  'Stratos drives the CloudCDN control plane from the command line: cache purge, '
  + 'signed URLs, the asset catalogue, traffic figures, zones, rules, tokens, webhooks, '
  + 'storage, logs, image tools, search, and a Model Context Protocol server.',
  'A setting is taken from the first place that has it: an option, an environment '
  + 'variable, the profile in the configuration file, the keychain of the system.',
  'Without a command, stratos prints its help.',
];

const ENVIRONMENT = [
  ['CLOUDCDN_URL', 'The API base URL. The default is https://cloudcdn.pro.'],
  ['CLOUDCDN_ACCOUNT_KEY', 'The key for the control plane: purge, zones, tokens, webhooks and more.'],
  ['CLOUDCDN_ACCESS_KEY', 'The key for reading: assets, insights, search.'],
  ['SIGNED_URL_SECRET', 'The HMAC secret for the signed command.'],
  ['CLOUDCDN_TIMEOUT', 'The timeout of a request in milliseconds, as --timeout.'],
  ['CLOUDCDN_RETRIES', 'The number of retries, as --retries.'],
  ['STRATOS_PROFILE', 'The profile to use, as --profile.'],
  ['STRATOS_NO_KEYCHAIN', 'Set to 1, the keychain of the system is not asked.'],
  ['STRATOS_CI', 'In a CI job stratos prints JSON and no information messages. Set to 0, it does '
    + 'not; set to 1, it always does. Without it, stratos recognises a CI job by GITHUB_ACTIONS, '
    + 'GITLAB_CI, CIRCLECI, JENKINS_URL, TF_BUILD or CI.'],
  ['NO_COLOR', 'Set to any value, the output has no colours.'],
  ['STRATOS_FORCE_TTY', 'Set to 1, the output is formatted as for a terminal.'],
  ['EDITOR, VISUAL', 'The editor that config edit opens; EDITOR goes first.'],
  ['OTEL_EXPORTER_OTLP_TRACES_ENDPOINT, OTEL_EXPORTER_OTLP_ENDPOINT', 'As --otlp-endpoint; the first goes first.'],
  ['OTEL_EXPORTER_OTLP_HEADERS', 'As --otlp-headers.'],
  ['ELECTRICITY_MAPS_TOKEN', 'The token for electricitymap.org, which the carbon command may ask.'],
  ['XDG_CONFIG_HOME', 'The folder for configuration files. The default is ~/.config.'],
];

const EXAMPLES = [
  ['See what a purge would do, without doing it:', 'stratos purge --tag news --dry-run'],
  ['Explain an exit status:', 'stratos explain 77'],
  ['Sign a URL offline, with the secret in SIGNED_URL_SECRET:', 'stratos signed /report.pdf --expires 1900000000'],
  ['List every command for another program to read:', 'stratos schema --output ndjson'],
];

/** Run the CLI without colours or CI defaults and return what it prints. */
function stratos(...args) {
  const env = { ...process.env, NO_COLOR: '1', STRATOS_CI: '0', STRATOS_FORCE_TTY: '0' };
  const r = spawnSync(process.execPath, [CLI, ...args], { encoding: 'utf8', env });
  if (r.status !== 0) {
    throw new Error(`stratos ${args.join(' ')} exited ${r.status}\n${r.stderr}`);
  }
  return r.stdout;
}

// Characters that roff would change or print as a typographic one.
const ROFF = { '\\': '\\e', '-': '\\-', "'": '\\(aq', '`': '\\(ga', '^': '\\(ha', '~': '\\(ti' };

/** Escape text for roff, a dot that starts a line included. */
function escape(text) {
  return text.replace(/[\\\-'`^~]/g, (character) => ROFF[character]).replace(/^\./gm, '\\&.');
}

/** A paragraph with a tag in bold. */
function tagged([tag, text]) {
  return ['.TP', `.B ${escape(tag)}`, escape(text)];
}

/** Text that keeps its lines, indented. */
function verbatim(text) {
  return ['.PP', '.RS 4', '.EX', escape(text.trimEnd()), '.EE', '.RE'];
}

/** The `name   description` entries of one section of the root help. */
function helpEntries(help, title) {
  const section = help.split(/\n(?=\S)/).find((part) => part.startsWith(`${title}\n`));
  if (!section) throw new Error(`stratos help has no section "${title}"`);
  const entries = [];
  for (const line of section.trimEnd().split('\n').slice(1)) {
    if (/^ {2}\S/.test(line)) {
      const [name, ...description] = line.trim().split(/\s{2,}/);
      entries.push([name, description.join(' ')]);
    } else {
      entries.at(-1)[1] += ` ${line.trim()}`;
    }
  }
  return entries;
}

/** One command: its summary, and its help text as the CLI prints it. */
function command({ name, summary }) {
  const help = stratos('help', name);
  const lead = help.includes(summary) ? [] : [escape(summary)];
  return [`.SS ${name}`, ...lead, ...verbatim(help)];
}

/** The exit statuses that the commands declare, in the words of `stratos explain`. */
function exitStatuses(commands) {
  const codes = new Set(commands.flatMap(({ exits }) => exits));
  codes.delete(0);
  const sorted = [...codes, 130].sort((a, b) => a - b);
  return sorted.map((code) => {
    const { name, cause } = JSON.parse(stratos('explain', String(code), '--json'));
    return [String(code), `${name}: ${cause.replaceAll('`', '')}`];
  });
}

/** The whole page. */
function page() {
  const { version, commands } = JSON.parse(stratos('schema', '--output', 'json'));
  const date = new Date().toISOString().slice(0, 10);
  const options = helpEntries(stratos('help'), 'Global options');
  return [
    `.TH STRATOS 1 ${date} "stratos ${version}" "User Commands"`,
    '.SH NAME', 'stratos \\- command\\-line client for CloudCDN',
    '.SH SYNOPSIS', '.B stratos', '.I command', '.RI [ subcommand ]', '.RI [ options ]',
    '.SH DESCRIPTION', DESCRIPTION.map(escape).join('\n.PP\n'),
    '.SH OPTIONS', ...options.flatMap(tagged),
    '.SH COMMANDS', ...commands.flatMap(command),
    '.SH EXIT STATUS', ...tagged(['0', 'Success.']), ...exitStatuses(commands).flatMap(tagged),
    '.SH ENVIRONMENT', ...ENVIRONMENT.flatMap(tagged),
    '.SH FILES', ...tagged(['~/.config/stratos/config.json', 'The profiles, with their keys. Only its owner can read it.']),
    '.SH EXAMPLES', ...EXAMPLES.flatMap(([text, line], i) => [...(i ? ['.PP'] : []), text, ...verbatim(line)]),
    '.SH REPORTING BUGS', 'Report bugs at', `.IR ${escape(REPOSITORY)}/issues .`,
    '.PP', 'Report a security problem as SECURITY.md in the same repository says, not in a public issue.',
    '.SH SEE ALSO', '.BR jq (1)', '.PP', escape(`The documentation is at ${REPOSITORY}#readme.`),
    '',
  ].join('\n');
}

const [file] = process.argv.slice(2);
if (file) {
  mkdirSync(dirname(resolve(file)), { recursive: true });
  writeFileSync(file, page());
} else {
  process.stdout.write(page());
}
