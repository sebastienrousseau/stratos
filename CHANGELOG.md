# Changelog

All notable changes to `stratos` are documented in this file.

The format is based on [Keep a Changelog 1.1.0](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning 2.0.0](https://semver.org/spec/v2.0.0.html).

> **Versioning policy.** Stratos increments in small `v0.0.x` steps. We
> will not bump to `v0.1.0` before `v0.0.999`, and not to `v1.0.0` before
> the project has built genuine community traction. Even substantial
> feature work is a patch-level bump at this stage.

## [0.0.28] - Unreleased

## Highlights ⭐️

* **Fewer advisories in the development tools**: `npm audit` goes from eight advisories to three. The three fixes that remain need versions that are younger than the seven days this repository waits.
* **Nothing changes for users**: stratos has no runtime dependencies, so none of these packages is installed with it.

### Security

- Move `glob` to 15.0.10 (GHSA-ph72-6qx5-m2gq, GHSA-c2rc-mfgr-7g6v, GHSA-hp5p-9wvv-f553), `minimatch` to 11.0.22 (GHSA-x3pc-7mcg-p4r2) and `semver` to 7.8.6 (GHSA-rfgr-cjwv-66j6). They come in through `c8`.
- Still open: GHSA-p9q2-3w37-w9wr (`minimatch` 11.0.25), GHSA-69rp-mmxg-f33g (`minimatch` 11.0.23) and GHSA-w4g8-mp59-hhc3 (`glob` 15.0.14).

### Changed

- `CITATION.cff` and `Makefile` name the GitHub noreply address instead of a personal one. `CITATION.cff` has no release date until 0.0.28 is released.

## [0.0.27] - 2026-12-31

## Highlights ⭐️

* **`man stratos` works after every install**: The npm package and the Homebrew formula now install the manual page, as the shell installer already did.
* **A complete page**: It has every command with its help text, every global option, every environment variable that stratos reads, and every exit status, all taken from the CLI itself.
* **A complete `stratos help`**: It lists `schema` and `passkey`, and the options `--help` and `--version`, which it left out.

### Added

- npm installs `man/stratos.1`, which `prepack` generates. The Homebrew formula installs the page of the release.
- `make man` installs the packed package into an empty folder and fails if the page is missing or man has a warning about it. CI runs it.
- `stratos help` lists `schema`, `passkey`, `--help` and `--version`.

### Changed

- `scripts/make-man.mjs` builds the page from `stratos schema`, `stratos help <command>` and `stratos explain`. The old page left out commands and options, had the variables and exit statuses twice and named one of the two licences. The new one has examples and says where to report a bug.
- Move `softprops/action-gh-release` to 3.1.1, `codeql-action` to 4.39.7 and the digest of the `node:26-alpine` base image.

## [0.0.26] - 2026-12-13

## Highlights ⭐️

* **Workflow supply-chain hardening**: Pins all GitHub Actions across `ci.yml`, `release.yml`, and `scorecard.yml` to immutable 40-character commit SHAs, scopes top-level `release.yml` permissions to `contents: read`, pins the `Dockerfile` `node:26-alpine` base image by multi-arch digest, and verifies `actionlint` v1.7.12 by SHA-256 checksum.
* **Transitive advisory floor bump**: Raises the `minimatch` override floor to `>=11.0.12 <12.0.0` in `package.json` and `package-lock.json` to clear `GHSA-3924-r96c-gp9w`.
* **Registry-ready README and documentation fixes**: Serves all four `README.md` terminal demo casts from `cloudcdn.pro` (`clients/stratos/v1/images/*-0.0.26.gif`) so they render on `npmjs.com`, updates the CLI version example and `SECURITY.md` support matrix to `0.0.26`, and adds the missing `#cdn-sync` heading anchor in `docs/release-pipeline.md`.

### Security

- Raise `minimatch` override floor to `>=11.0.12 <12.0.0` (`GHSA-3924-r96c-gp9w`).
- Scope `release.yml` default `GITHUB_TOKEN` permissions to `contents: read` with minimal per-job permissions, pin GitHub Actions and `Dockerfile` `node:26-alpine` by digest, and verify `actionlint` v1.7.12 by SHA-256.

### Fixed

- Serve `README.md` terminal demo GIFs from `https://cloudcdn.pro/stratos/v1/images/*-0.0.26.gif` instead of relative `docs/casts/*.gif` paths excluded from the npm tarball.
- Update `README.md` version output sample, `SECURITY.md` supported version table, and `docs/release-pipeline.md` `#cdn-sync` anchor.

## [0.0.25] - 2026-12-12

### Changed

- **MCP tool descriptions name every result field.** None of the 12
  tools has an output schema, so the description is where a client
  learns what a call returns. Each description now names the fields of
  its JSON result and their formats (for example `cloudcdn_ai_moderate`:
  `url`, `safe`, `verdict`, `categories`, `reasoning`, `model`,
  `source`, `degraded`, `dateGenerated`), names the sibling tool to use
  instead, says what the call stores or caches, and lists its failure
  cases with their exit codes. Parameter descriptions say where a value
  comes from, such as a `path` field from `cloudcdn_assets`. The
  wording was checked against the handlers and the CloudCDN API source,
  which corrected four claims: `cloudcdn_ai_alt` and
  `cloudcdn_ai_moderate` take a path on the CDN, because the API
  rejects absolute URLs (the `alt_text_batch` prompt said the same and
  is fixed too); `cloudcdn_assets` returns the page's files without a
  page count; `cloudcdn_health` reports `bindings` with or without
  `deep`; and `cloudcdn_cost` always prices usage from the rate card,
  whichever endpoint the usage came from. `test/v025-mcp-descriptions.test.mjs` calls every tool through
  `stratos mcp serve` and fails when a description omits a returned
  field or names no sibling.

### Fixed

- **Signed URLs now pass `/api/signed`.** `stratos signed` and
  `cloudcdn_signed` signed the length-prefixed form
  `<len>:<path>|<len>:<expires>`, but cloudcdn.pro verifies the HMAC of
  `<path>:<expires>` (`functions/api/signed.js`, and the OpenAPI
  description of `sig`), so every stratos-signed link was refused with
  403 "Invalid signature". Stratos now signs `<path>:<expires>`, and a
  test checks its URLs with the API's verification steps. *Breaking
  for anyone who built a verifier for the length-prefixed form;* the
  CloudCDN API never accepted it.
- **List commands read the lists the API sends.** `insights top`,
  `insights geo`, `logs query`, `audit`, `tokens list` and
  `webhooks list` (and the `cloudcdn_insights_top` and
  `cloudcdn_logs_query` MCP tools) looked for `assets`, `countries`,
  `logs`, `tokens` and `webhooks` keys, but the API answers with
  `Assets`, `Countries`, `Entries`, `Tokens` and `Webhooks`, so each
  returned an empty list. Table columns now use the API's field names
  (`Path`/`Requests`, `CountryCode`/`Requests`; the API reports no
  bytes per file or country).
- **`assets` reads the nested `Pagination` object.** The API puts
  `Page` and `TotalPages` under `Pagination`; stratos read them at the
  top level, so `--all` fetched one empty page past the end and the
  "page N of M" hint never printed. The table columns are now
  `path`, `format` and `size`, the fields the API sends.
- **`cost` and `carbon` work without a billing endpoint.** cloudcdn.pro
  has no `/api/billing/usage`. The CLI exited 69 on its 404 before
  the fallback ran, and the fallback read `regions`, `requests` and
  `bytes` that `/api/core/statistics` does not send, so the MCP tools
  reported zero usage. Both now project from the statistics'
  `Summary.TotalRequests` and `Summary.TotalBandwidth` as one region,
  `global`, and exit 69 with "usage unavailable" when those totals are
  missing instead of reporting zero.
- **Homebrew smoke test in the release workflow.** Homebrew now refuses
  to load a formula from a third-party tap until the tap is trusted, so
  the 0.0.24 `smoke-verify (homebrew)` job failed before it could read
  the tap's version. The job now runs `brew trust sebastienrousseau/tap`
  after tapping.
- **Tap and bucket pull requests could not be merged.** The `main`
  branches of `homebrew-tap` and `scoop-bucket` require verified
  signatures, and `tap-bump` and `scoop-bump` pushed an unsigned git
  commit, so the 0.0.24 pull requests stayed blocked until the commits
  were re-signed by hand. Both jobs now commit through the GraphQL
  `createCommitOnBranch` API, which GitHub signs, and fail if the commit
  comes back unverified.
- **GitHub release title.** The release workflow titled releases
  `@sebastienrousseau/stratos <version>`; it now uses `stratos <version>`.
  The 0.0.23 and 0.0.24 releases were renamed by hand.

## [0.0.24] — 2026-12-04

### Added

- **Glama listing manifest.** `glama.json` describes the bundled MCP server (`stratos mcp serve`) for the Glama directory: licence, npm install command, and the 12 tools, 6 resources and 4 prompts it serves. The README badge row ends with the Glama score badge.

### Changed

- **MCP tool definitions say when and how to use each tool.** Every one of the 12 tools now states what it returns, when to pick it over its neighbours (`cloudcdn_assets` against `cloudcdn_search`, `cloudcdn_cost` against `cloudcdn_carbon`), which key it needs, its limits (`days` ranges, `expires` as absolute Unix seconds) and the exit codes it fails with. Every parameter has a description, and each tool carries a `title` and MCP annotations: `cloudcdn_purge` is marked destructive, the other 11 read-only, and `cloudcdn_signed` is marked as making no network call. Glama rated the old one-line descriptions 2.3 out of 5 on average.

### Fixed

- **A failing MCP tool call stopped the server.** Commands end a failed run with `process.exit`, and inside `stratos mcp serve` that ended the whole server: the failing call and every request after it went unanswered. A usage error (`cloudcdn_search` with an empty `q`, `cloudcdn_purge` with no target) or an HTTP error response now ends only that call, which returns `isError: true` with the command's output and its exit code.
- **GitHub licence detection.** The top-level `LICENSE` file only pointed to `LICENSE-APACHE` and `LICENSE-MIT`, so GitHub reported the licence as `NOASSERTION` and Glama scored it 0. It is removed; GitHub reads the two licence texts directly. The npm package ships both files, and the winget manifest's `LicenseUrl` points to the README licence section. The licence itself, `Apache-2.0 OR MIT`, is unchanged.
- **minimatch and glob advisories in the coverage tooling.** c8's test-exclude resolved minimatch 10.2.5 and glob 13.0.6 (GHSA-g3hv-75wg-m249, GHSA-3g3m-2fjr-6pw4). npm overrides now force `minimatch ^11.0.1` and `glob ^14.0.2`, keyed by name because npm 10 ignores a range-keyed override that breaks the dependant's range; c8 still enforces 100% coverage on them.
- **cross-spawn, minimatch and glob advisories in the coverage tooling.** The earlier overrides still allowed affected releases: minimatch 11.0.3 (GHSA advisories up to 11.0.7), glob 14.0.3 (up to 14.0.5), and cross-spawn 7.0.6 through foreground-child (below 7.1.0). The overrides now set floors at the first fixed release (`minimatch >=11.0.8 <12.0.0`, `glob >=14.0.6 <15.0.0`, `cross-spawn >=7.1.2 <8.0.0`), so no affected version can resolve; Dependabot could not raise minimatch and glob itself because the old caret ranges pinned them.
- **Rerunning the tap and bucket updates.** In the 0.0.23 release, `tap-bump` and `scoop-bump` pushed their `stratos-v0.0.23` branch but could not open the pull request, and a rerun could not push the rebuilt commit onto that branch. Both jobs now replace a leftover branch that has no open pull request.
- **Release-notes version matched as a pattern.** `scripts/extract-release-notes.mjs` built a regular expression from its version argument and escaped only the dots, so `0.0.2[0-9]` printed the 0.0.24 section and `(` crashed the script (code-scanning alerts #1 and #2, found once CodeQL was switched on). It now compares the version in each `## [...]` heading as a string.
- **MCP tool count in the docs.** The README and `examples/mcp-claude-code.md` said the server exposes 10 tools; `tools/list` returns 12 since `cloudcdn_cost` and `cloudcdn_carbon` were added. Both now say 12.

## [0.0.23] — 2026-10-24

### Fixed

- **Package licences.** The Homebrew formula, Scoop manifest and winget manifest declared `MIT`; they now declare the project's licence, `Apache-2.0 OR MIT`, read from `package.json` (`license any_of: ["Apache-2.0", "MIT"]` for Homebrew, `Apache-2.0|MIT` for Scoop). The README badge and licence section said MIT as well, and now name both licences.
- **Homebrew formula style.** The formula's install step picked the binary with a `case` expression that failed `brew style` (Style/HashLikeCase, Layout/EndAlignment) in the tap's validation. It now builds the binary name from `OS.mac?` and `Hardware::CPU.arm?`.
- **Tap and bucket updates.** `sebastienrousseau/homebrew-tap` and `sebastienrousseau/scoop-bucket` now accept changes only through pull requests, so the 0.0.22 `tap-bump` and `scoop-bump` jobs failed to push. They now push a `stratos-v<version>` branch and open a pull request. `HOMEBREW_TAP_TOKEN` and `SCOOP_BUCKET_TOKEN` need Pull requests read and write in addition to Contents.

## [0.0.22] — 2026-10-22

### Changed — published as `@sebastienrousseau/stratos`

- **New npm name.** Stratos is published as `@sebastienrousseau/stratos`, alongside the author's other npm packages. Install with `npm install -g @sebastienrousseau/stratos`; the `stratos` command, the binaries, Homebrew, Scoop, winget, Docker and the installer scripts are unchanged. `@cloudcdn/stratos` stops at 0.0.21 and is deprecated in favour of the new name.
- **0.0.22 is published to npm by hand.** npm can only trust a release workflow for a package that already exists, so this first version under the new name has no npm provenance. Its GitHub release artefacts carry the usual SLSA attestation and Cosign signatures, and npm releases from 0.0.23 on are published by the workflow with provenance again. The workflow now skips the npm publish for a version npm already has.
- **GitHub Action.** The npm fallback installs `@sebastienrousseau/stratos`, or `@cloudcdn/stratos` when the pinned version is 0.0.21 or earlier. The action's default version had been left at 0.0.6; it now follows the release, and `scripts/check-versions.mjs` checks it.
- **Release title** is `@sebastienrousseau/stratos <version>` instead of `Stratos v<version>`.
- **`EX_NOPERM` hint** no longer sends you to the npm package page to check an API key's scope; it points at the CloudCDN dashboard.

### Security

- **brace-expansion** (dev-only, through c8) is constrained to `>=5.0.12 <6.0.0`, clearing GHSA-q2hr-2g5m-vwhr, GHSA-qhr7-859c-m2p7 and GHSA-6j4f-fj2g-mc7p. `npm audit` reports 0 vulnerabilities.

## [0.0.21] — 2026-06-16

### Fixed — root help and macOS symlink-path entry guard (post-v0.0.20 verification)

Two latent issues surfaced during the v0.0.20 post-release verification pass. Neither affects any supported install path; both are tightenings to keep the surface honest.

- **Root `stratos help` now lists `cost`, `carbon`, and `rules validate`.** The v0.0.20 release added the commands and shipped per-command help (`stratos help cost`, etc.), `stratos schema`, and MCP `tools/list` entries — but the top-level help index was not updated. Discoverability for the FinOps differentiator was broken at exactly the surface a first-time user reads. Adds a dedicated `Cost & sustainability` section to `HELP_ROOT` and slots `rules validate` next to its `get`/`set`/`diff` siblings.
- **Entry guard now realpath-canonicalizes `process.argv[1]`** before comparing against `fileURLToPath(import.meta.url)`. On macOS, `/tmp` is a symlink to `/private/tmp`; the ESM loader canonicalizes `import.meta.url` through realpath but `argv[1]` retains the raw path the user typed, so a direct `node /tmp/.../stratos.mjs version` silently exited 0 with no output. Same class as the v0.0.18 Bun `$bunfs` mismatch (v0.0.19 changelog). Supported install paths (npm bin shim, install.sh, brew, docker, scoop, winget) are all canonical end-to-end and were never affected; this hardens the rarely-used direct-Node-invocation path so it can't regress silently again.

### Engineering notes

- New regression test exercises both fixes end-to-end through a symlinked directory so the symlink-path bug stays caught regardless of platform (`/tmp` is a regular directory on Linux runners, so the v0.0.20 test matrix never had a chance of catching it).
- `realpathSync` is imported from `node:fs` — same module already imported for `createReadStream`. No new dependency, no new bundle weight.

## [0.0.20] — 2026-06-15

### Added — Feature Breadth tier-7 + tier-1 (the FinOps differentiator + a DX win)

Implementation plan (`~/Drop/stratos-ip.md`) Phase 3.1 + 3.2 + a Tier-1 entry.

- **`stratos cost [--days N] [--zone Z] [--projected]`** — spend breakdown by region. Reads `/api/billing/usage` when CloudCDN exposes it (some deployments don't yet); falls back to projecting from `/api/core/statistics` × the published rate card (`COST_RATES`). `--projected` forces the projection mode explicitly. Output columns: `region`, `requests`, `bandwidth_gb`, `cost_usd`. Surfaces as MCP tool `cloudcdn_cost`.
- **`stratos carbon [--days N] [--region X] [--intensity-below N]`** — energy + CO2e attribution for cached traffic. Computes `compute_kwh + transfer_kwh` per region from documented coefficients (`CARBON_DEFAULTS`), then multiplies by grid intensity. Live intensity comes from the [Electricity Maps](https://www.electricitymaps.com) public API (free tier — set `ELECTRICITY_MAPS_TOKEN` for the keyed tier); on any failure (network glitch, missing region, rate limit), falls back to documented per-region defaults so the command never hard-fails on a network blip. **`--intensity-below N`** is the carbon-aware deploy gate: exits 0 if at least one region's grid intensity is below the threshold, 69 otherwise. Use as: `stratos carbon --intensity-below 250 && stratos deploy`. Surfaces as MCP tool `cloudcdn_carbon`.
- **`stratos rules validate <_headers|_redirects> -f <file>`** — offline structural validator for the two config-as-code formats. Catches the common typos (bad URL pattern, missing colon in header, malformed redirect status, wrong token count) at PR-review time instead of at deploy time. Exits 0 on clean, 65 (EX_DATAERR) with a line-by-line issue list otherwise. No API call.

### Documentation

- **`ROADMAP.md`** — new file mapping the 8 tiers of Feature Breadth work (existing-API completion → deployments → edge compute → edge data → security → identity → FinOps → compliance) against CloudCDN's platform-side API rollout. Tiers 2, 3, 4 are CloudCDN-confirmed roadmapped; the file tracks status transitions (`planned` → `next` → `shipping` → `done`) over time. Per the rating math in the implementation plan, completing all tiers lifts Feature Breadth from v0.0.20's ~6/10 to ~9.5/10 over 12–18 months.

### Background

The implementation plan's Phase 3 called `stratos cost` + `stratos carbon` "the talkable feature that earns Console.dev / TLDR placement" — nobody else in the CDN-CLI space has shipped sustainability primitives at the terminal. The FinOps Foundation formalised Cloud Sustainability as a framework capability in 2026; Greenpixie / Opencost surface this for IaC but no CDN CLI does. v0.0.20 ships both. `stratos carbon --intensity-below` is the carbon-aware deploy gate that the [byteiota — FinOps + GreenOps 2026](https://byteiota.com/finops-meets-greenops-in-2026-cloud-costs-carbon/) writeup specifically called out as "talked about, almost no CLI implements it."

The `rules validate` addition is a Tier-1 DX gap that didn't need a platform change — it caught me out twice in the v013-branch-push tests when typo'd `_headers` lines silently passed `rules set` then exploded at edge-time. Now they fail at `validate` time, before the file ever reaches the API.

### Engineering notes

- 19 new tests (`test/v020-cost-carbon.test.mjs`) covering happy path + auth-error + threshold-gate + region-fallback + zone-flag forwarding + MCP dispatch for both new tools.
- `stratos schema` now reports **36 commands** (was 34). Both new commands carry `mcp_tool` entries; `cost` and `carbon` are also registered in `MCP_TOOLS` with proper input schemas so MCP hosts (Claude Code, Cursor) get them automatically.
- `rules` command's exits[] now includes `EX.DATAERR` (65); the manifest regression suite caught this drift on first run.
- 603 / 603 tests pass; 100 / 100 / 100 / 100 coverage held (some defensive nullish-coalesce arms wear `c8 ignore` comments with explanations).

## [0.0.19] — 2026-06-14

### Fixed

- **Windows binary entrypoint guard — second attempt.** v0.0.18 tried to detect the Bun-compiled binary context via `Bun.embeddedFiles.length > 0`, but that array is for `--embed FILE` extras (additional files passed alongside the entry script), not the main entry itself. So the check stayed `false` on Windows, `main()` never ran, and the binary remained silent. The v0.0.18 release.yml's strengthened smoke step (`assert stdout matches ^stratos v[0-9]`) caught it cleanly: the `binaries (windows-latest, …, smoke: true)` step failed with `::error::empty or malformed output: ''`, every downstream job (manifests / SLSA / tap-bump / scoop-bump / winget-submit / smoke-verify) was skipped via the `needs:` dependency chain, and **no broken Windows binary was attached to the v0.0.18 release.** npm @cloudcdn/stratos@0.0.18 and the Docker image v0.0.18 did publish (their paths don't go through the Bun binary).
- **v0.0.19's fix uses the simpler invariant:** `typeof Bun !== 'undefined'`. Stratos is a Node-only package (`engines.node >= 20`; `NON-GOALS.md` documents the no-Bun-as-library stance), so any time the Bun global exists at runtime, we're inside a `bun build --compile` artefact. Library importers under Bun aren't a supported configuration; in the unlikely case someone tries, `main()` runs eagerly — a minor surprise rather than a silent-zero-exit, which is the right side of the trade-off. The Node-entrypoint check is unchanged.
- The bug class that originally produced this — *smoke step asserts only exit code, not output* — was already fixed in v0.0.18. The strengthened assertion did its job during the v0.0.18 release: identified the silent binary, aborted the release before downstream artefacts shipped. That gate is what makes v0.0.19 a low-stakes iteration rather than a v0.0.16-style "ship and pray, fix later" cycle.

### Partial v0.0.18 state to be aware of

- ✓ `@cloudcdn/stratos@0.0.18` published to npm (the fix code is there; works for npm users — Bun binary isn't involved on that path).
- ✓ Docker image `ghcr.io/sebastienrousseau/stratos:0.0.18` published (Docker runs Node).
- ✓ GitHub Release v0.0.18 exists with canonical artefacts: `stratos.mjs`, installers, SBOM, VEX, man page, four of the five binaries (linux-x64, linux-arm64, darwin-x64, darwin-arm64) and their Cosign signatures.
- ⚠️ **No `stratos-win-x64.exe`** attached to the v0.0.18 release (the silent binary was rejected at smoke).
- ⚠️ **Homebrew tap, Scoop bucket, winget** still pointing at v0.0.17 (the `manifests` / `tap-bump` / `scoop-bump` / `winget-submit` jobs were `needs:`-blocked by the failed binaries cell).
- ⚠️ No SLSA L3 attestation bundle for v0.0.18 (same skip).

v0.0.19 will land all of the above end-to-end — assuming the new entrypoint check works (and the strengthened smoke is now the proof).

## [0.0.18] — 2026-06-14

### Fixed

- **Windows binary (`stratos-win-x64.exe`) was silent on every invocation.** v0.0.15 through v0.0.17 shipped a `bun --compile`-built Windows binary that exited `0` while producing **zero bytes of stdout** for *every* command. Discovered by reproducing `microsoft/winget-pkgs#382755` — the reviewer @stephengillie's manual validation of `stratos --version` returned empty output, and we narrowed the cause through two rounds of CI diagnostic (`diag-windows-binary.yml`, `diag-windows-binary-2.yml`).
  - **Root cause:** the script-entrypoint guard at the bottom of `stratos.mjs` used the classic Node check `fileURLToPath(import.meta.url) === process.argv[1]`. In a Bun-compiled standalone binary on Windows, `process.argv[1]` is the `.exe` path on disk (`C:\…\stratos.exe`) while `import.meta.url` resolves into Bun's virtual `$bunfs` filesystem (`file:///$bunfs/root/…`). These never match → guard false → `main()` never runs → silent zero-exit. Linux/macOS binaries happened to work because their `argv[1]`/url comparison coincidentally passes, but the codepath was just as fragile.
  - **Fix:** detect compiled-binary context explicitly via `typeof Bun !== 'undefined' && Array.isArray(Bun.embeddedFiles) && Bun.embeddedFiles.length > 0` and run `main()` if either that OR the Node entrypoint check is true. `Bun.embeddedFiles` is non-empty only inside a `bun build --compile` artefact, so importers of `stratos.mjs` as a library (Node or Bun, from source) still see `main()` *not* auto-run — the programmatic-API contract is preserved.
- **The release-pipeline binary smoke was a no-op gate.** `shell: bash, ./<binary> version` with `set -e` saw `exit 0` from the silent binary and passed. Strengthened to assert the stdout matches `^stratos v[0-9]` explicitly — any future silent-zero-exit fails the release matrix at build time.
- **`smoke-verify` matrix now includes `binary-win-x64`** alongside the existing `binary-linux-x64` and `binary-darwin-arm64` cells. Mirrors what the winget reviewer's manual test did: `curl` the `.exe` from the release and verify the version banner. Closes the post-release verification gap that let v0.0.15..v0.0.17 ship a broken Windows binary unnoticed.

### Background

PR `microsoft/winget-pkgs#382755` was closed unmerged on 2026-06-13 by the Microsoft reviewer after manual validation. CloudCDN.Stratos couldn't be auto-resubmitted because (a) it's not yet in `microsoft/winget-pkgs` (so the auto-bump action skips by design) and (b) the underlying silent-output bug would have produced an identical failure for any new submission. v0.0.18 fixes the binary; a manual first-version PR for `manifests/c/CloudCDN/Stratos/0.0.18/` (already pre-built and attached to the GitHub release as `winget-manifests.tar.gz`) is the next step to land `CloudCDN.Stratos` on winget.

### Diagnostic workflows retained

- `diag-windows-binary.yml` — round 1, walks the failure surface across shells and invocations
- `diag-windows-binary-2.yml` — round 2, discriminates Bun-build vs stratos.mjs vs stdio

Both are `workflow_dispatch` only — no auto-fire. Kept as record of the investigation and as ready-to-trigger probes if the silent-output class ever recurs.

## [0.0.17] — 2026-06-14

### Added — schema-driven regression suite (Phase 0 follow-up)

- **50 new regression tests** across three new files that pin the public surface as a contract:
  - `test/v017-regression-manifest.test.mjs` (15 tests) — schema/MCP_TOOLS/EX/error_types/exports cross-reference. Catches drift where a new command is added without updating one of the four parallel registries. Every `EX.*` code must be referenced somewhere; every `MCP_TOOLS` entry must map to a known command verb; every `error_types.retryable` bit is the documented contract.
  - `test/v017-regression-cli-smoke.test.mjs` (20 tests) — `stratos help <cmd>` and `stratos <cmd> --help` exit cleanly for every command in `KNOWN_COMMANDS`. Subcommand routers reject unknown subcommands with `EX.USAGE`. `stratos completion <shell>` renders for bash/zsh/fish/powershell. `stratos explain` works for every `EX` value, the documented symbolic aliases, and common HTTP statuses. `stratos halth` produces a Levenshtein "did you mean health" suggestion.
  - `test/v017-regression-output-matrix.test.mjs` (15 tests) — every documented `--output` format (json, ndjson, jsonl alias, yaml, csv, table) renders against a mock server for both single-object and list bodies. `--json` is verified as a shorthand for `--output json`. `--filter` jq pipeline works on single-line expressions.

### Fixed

- **`stratos help <cmd>` now works for every command** in `KNOWN_COMMANDS`, not just the ~24 with curated entries in `HELP_BY_COMMAND`. Falls back to a synthesised `stratos <cmd>\n  <summary>\n  Exit codes: <list>` from `COMMAND_META` when no hand-tuned entry exists. Closes the "stratos help stats / audit / analytics / ask / search / upgrade / logout / stream / pipeline / passkey returns EX.USAGE" surface that the regression suite caught on first run.
- **`--filter` now handles all jq output shapes.** `applyFilter()` parses each line of jq's stdout as an independent JSON value, so filters that produced pretty-printed multi-line single documents (e.g. `{status, edge}`) used to fail with "jq produced non-JSON output". Fixed by passing `-c` (compact) to jq — every line is now a complete JSON document, so single values, stream-style outputs (`.[].id`), and object projections (`{a, b}`) all work uniformly. Single-line expressions and per-line streams were already working; this just closes the multi-line gap. Discovered by the v017 regression-output-matrix suite on first run.
- Bumps `EXPECTED_SHA` in `install/install.{sh,ps1}` to match the v0.0.17 bytes.

## [0.0.16] — 2026-06-14

### Added — agent-first DevEx (Phase 1.1 + 1.2 + 1.3)

- **`stratos schema`** — new command emitting a machine-readable catalogue of every CLI verb. Drives MCP tool registration, shell completion, doc generation, and external agent introspection from a single source of truth (`COMMAND_META` × `KNOWN_COMMANDS` × `MCP_TOOLS`). Per-command shape: `{ name, summary, usage, exits[], mcp_tool?, since }`. Top-level wrapper: `{ $schema, tool, version, homepage, commands[], error_types{} }`. Deterministic — byte-identical across runs given the same source, so the output is safe to cache, hash, or attest. `stratos schema --output ndjson` streams one command per line for pipelines that don't want to buffer the array.
- **`--output ndjson` (alias `jsonl`)** — new format for emitting one JSON record per line, no surrounding array. Now the canonical agent-friendly default for list-shaped commands (`tokens list`, `assets`, `logs query`, `schema`). Single-object commands emit a single line so a downstream `while read line` loop works uniformly. Pipes cleanly into `jq -c`, DuckDB `read_ndjson`, or an LLM context window without buffering.
- **Stable typed errors** — every failure path can now carry a `type` string from the `ERROR_TYPES` registry (`usage_error`, `auth_missing_key`, `auth_invalid`, `target_not_found`, `rate_limited`, `server_error`, `request_failed`, `data_error`, `io_error`, `unavailable`, `software_error`). When a structured output flag is set, errors land on stderr as a JSON envelope an agent can parse — `{"error": {"type":"rate_limited", "message":"…", "retryable":true, "exit_code":75, "http_status":429, "body":…}}`. HTTP 401/403/404/429/5xx infer the right type via `typeForStatus()`. The retryable bit is a contract: `rate_limited`, `server_error`, `request_failed` are always `true`; everything else is `false`. Agents drive backoff loops directly from this. `stratos schema` includes the typed-error registry so a caller gets both the verb surface and the error contract in one document.

### Background

The 2026 dividing line for CLIs is agentic-first: Cloudflare is rebuilding Wrangler as `cf` specifically because "agents are the primary customer," Algolia publicly rewrote its CLI for AI agents, and Vercel/Netlify shipped first-party MCP servers. Stratos was already MCP-server-shipped; this release adds the three primitives that close the rest of the gap — a schema verb so an agent can introspect the surface without parsing `--help`, NDJSON so streaming output composes with the standard agent-pipeline toolchain, and typed errors so an agent can drive retry / surface logic without regex-matching on human strings. See `~/Drop/stratos-ip.md` (the implementation plan) for the full Phase 1 narrative.

### Fixed

- Bumps `EXPECTED_SHA` in `install/install.{sh,ps1}` to match the v0.0.16 bytes (`b76d4ef2…`).

## [0.0.15] — 2026-06-13

### Fixed

- **`check-versions` CI gate was failing on `main`** because `install/install.sh` and `install/install.ps1` still pinned the v0.0.13 `EXPECTED_SHA` (`51c70dd1…`) while `stratos.mjs` had moved on. Both installer SHAs are now refreshed to match the v0.0.15 `stratos.mjs` bytes. The drift would have aborted any release tag at preflight, so this clears the path for the next release.
- **`winget` manifests now target schema 1.12.0** (was 1.6.0). The Microsoft `winget-pkgs` repo deprecated 1.6 manifests after 2026 and new submissions on the older schema started getting rejected. Bumps `ManifestVersion` and the `$schema` URLs in the three YAMLs emitted by `scripts/make-winget.mjs`. Thanks to @DandelionSprout for the catch in [#17](https://github.com/sebastienrousseau/stratos/pull/17).
- **Windows CI matrix had been hanging for the full 6h job timeout** since the v013 branch-coverage push merged. `test/v011-branch-push.test.mjs`'s `rules diff: identical remote/local exits 0` started its mock HTTP listener *before* calling `mkdtemp(process.env.TMPDIR || '/tmp', …)`. On Windows there is no `/tmp`, so `mkdtemp` threw `ENOENT` before the `try`/`finally`, leaving the listener open — and an open server keeps the Node test process alive forever. Fixed by switching to `os.tmpdir()` and moving the server start *inside* the `try` so `srv.close()` runs even if setup throws. Also added `timeout-minutes: 15` to the `test` job so any future handle-leak fails the matrix in 15 min instead of 6 h.

## [0.0.14] — 2026-06-02

### Fixed

- **`winget-submit` no longer fails the release on a package that doesn't exist yet in `microsoft/winget-pkgs`.** `vedantmgoyal9/winget-releaser@v2` is strictly a *bump* action — it errors out on the first version. v0.0.13's run failed for exactly this reason. v0.0.14 adds a pre-check that probes `api.github.com/repos/microsoft/winget-pkgs/contents/manifests/c/CloudCDN/Stratos`: if the package isn't there yet, the step skips with a titled `::warning::` + step-summary entry pointing at the one-time manual PR workflow. Once that PR merges, subsequent releases auto-bump as designed.
- **Test isolation race between `test/v006.test.mjs` and `test/v007.test.mjs`.** Both called `scripts/make-winget.mjs` and `scripts/make-scoop.mjs` writing to `dist/winget/` and `dist/stratos.scoop.json` in the repo root. node `--test` runs files in parallel; the second write would clobber the first, and the first's assertions would fail on slower runners (Windows / Node 22 was the most frequent victim). Both scripts now accept a `--dist-dir <dir>` flag; both test files use per-test `mkdtemp` to isolate. No more flake.

### Changed

- `scripts/make-winget.mjs` and `scripts/make-scoop.mjs` gain a `--dist-dir <dir>` option. Default behaviour (write to `dist/`) unchanged; the flag is for callers that want to isolate.

## [0.0.13] — 2026-06-02

### Verified

- **First release where `tap-bump`, `scoop-bump`, and `winget-submit` actually drive the publish-side instead of skipping.** No code changes from v0.0.12 — this is a version-bump-only release whose purpose is to exercise the now-configured secrets (`HOMEBREW_TAP_TOKEN`, `SCOOP_BUCKET_TOKEN`, `WINGET_PAT`) end-to-end. Confirmation criteria: the v0.0.13 GH Release run shows actual git pushes to `sebastienrousseau/homebrew-tap` and `sebastienrousseau/scoop-bucket` and an actual PR opened against `microsoft/winget-pkgs` (instead of three `::warning::` skips).

## [0.0.12] — 2026-06-02

### Fixed

- **`smoke-verify (npm)` was the last false-failure cell.** v0.0.11's `$(npm config get prefix)/bin/stratos` returned a path that didn't actually contain the symlink on Ubuntu runners — `got:` came back empty. Rewritten to run the just-installed `stratos.mjs` directly via `node "$(npm root -g)/@cloudcdn/stratos/stratos.mjs" version`. Points at the file npm wrote to disk; no PATH / symlink dependency.
- **`install.sh` and `install.ps1` now default to the GitHub Release URL** (`https://github.com/sebastienrousseau/stratos/releases/download/v<version>/stratos.mjs`) instead of `https://cloudcdn.pro/dist/stratos/stratos.mjs`. The CDN is now opt-in via the `CLOUDCDN_URL` env var. The GH release is canonical (signed by the release workflow, immutable per-tag, SLSA L3 attested) and removes the dependency on a separate `cdn-sync` step having credentials configured. The `smoke-verify (install-sh)` fallback that worked around the stale CDN can be removed in v0.0.13.

## [0.0.11] — 2026-06-02

### Added — validation hardening

- **`actionlint` CI gate** (new `lint-workflows` job in `ci.yml`). Every PR that touches `.github/workflows/*.yml` is now parsed by `actionlint` + its embedded `shellcheck`. This would have caught the v0.0.10 / v0.0.11 ghost-tag bug (multi-line `git commit -m "…"` strings breaking YAML block-scalar indentation) at PR-review time, before any tag could fire a broken workflow.
- **`scripts/check-versions.mjs`** — single source of truth that verifies every version-bearing file agrees: `stratos.mjs VERSION`, `package.json version`, `package-lock.json version`, `install.sh VERSION`, `install.ps1 $Version`, `test/router.test.mjs` assertions, top `CHANGELOG.md` entry. Also asserts `install.sh EXPECTED_SHA` (and the PowerShell equivalent) matches the actual SHA-256 of `stratos.mjs`. Wired into a new `check-versions` CI job. This would have caught the v0.0.6 EXPECTED_SHA-drift bug and the v0.0.11 branched-off-stale-main bug.
- **`scripts/preflight-release.sh`** — mandatory pre-`git tag` checklist that runs locally: workflow YAML parses, `actionlint` clean, `check-versions` clean, working tree clean, local main is up to date with origin/main, new version is strictly greater than the latest tag, CHANGELOG has an entry for the new version, `npm test` + `coverage:check` + `docs:check` all green. Run it before every tag.

### Fixed

- **`smoke-verify` matrix bugs** that caused 3/6 channels to fail on v0.0.10:
  - **npm** smoke now uses `$(npm config get prefix)/bin/stratos` instead of bare `stratos` — bypasses the Ubuntu-runner PATH issue that returned empty `got:`.
  - **install-sh** smoke no longer depends on `cloudcdn.pro` being fresh. The smoke step downloads `stratos.mjs` from the GH release directly when the CDN's content doesn't match, so a skipped `cdn-sync` no longer breaks the smoke.
  - **homebrew** smoke first reads the tap's currently-published version and short-circuits with a `::warning::` (not a failure) if it's behind — distinguishes "tap-bump was skipped because HOMEBREW_TAP_TOKEN is unset" from "we shipped something broken".
- **Gate-skip semantics** for `tap-bump` / `scoop-bump` / `winget-submit` / `cdn-sync`. Each gated step now emits a titled `::warning::` annotation *and* a `### ⚠️ SKIPPED` section in the workflow's Job Summary. This makes the difference between "step succeeded by skipping" and "step succeeded by actually doing the work" visible at-a-glance in the GitHub Actions UI.
- **shellcheck warnings in `release.yml`** — `sha256sum *` → `sha256sum ./*` (guards against `-`-prefixed filenames), and 4 × SC2129 (grouped redirects to `$GITHUB_STEP_SUMMARY`). `actionlint` now exits 0.

## [0.0.10] — 2026-06-02

### Added

- **Five new distribution channels wired into the release pipeline.** The `release.yml` workflow now auto-bumps `sebastienrousseau/homebrew-tap` (gated on `HOMEBREW_TAP_TOKEN`), pushes to `sebastienrousseau/scoop-bucket` (gated on `SCOOP_BUCKET_TOKEN`), opens a PR against `microsoft/winget-pkgs` via `vedantmgoyal9/winget-releaser@v2` (gated on `WINGET_PAT`), and uploads `stratos.mjs` + installers to `cloudcdn.pro` (gated on `CDN_UPLOAD_URL` + `CDN_UPLOAD_TOKEN`). Every gate is graceful — missing secrets emit a `::warning::` and skip the step, leaving the core release green.
- **Post-release smoke verification job.** New `smoke-verify` matrix runs after every release, installs Stratos from npm + Homebrew + Docker + linux-x64 binary + darwin-arm64 binary + the GH-release-hosted `install.sh`, runs `stratos version`, and fails the workflow if any channel prints anything other than the expected tag. Catches "shipped but doesn't install" regressions (the class of bug that bit v0.0.7's `install.sh` on BSD-style `sha256sum`).
- **`docs/release-pipeline.md`** — full job-graph diagram, secret-by-secret setup instructions, and the bootstrapping recipe for adding new distribution channels (Arch AUR, Snap, Nix flake, etc.).

### Fixed

- **README install table fully expanded and corrected.** Eight distribution channels (npm, Homebrew, winget, Scoop, single binary, install.sh, install.ps1, from-source) instead of five. The Homebrew command uses the **fully-qualified `brew install sebastienrousseau/tap/stratos`** — bare `brew install stratos` does not find tap-only formulas, which we confirmed by smoke-testing the v0.0.9 tap end-to-end during scoping.

## [0.0.9] — 2026-06-02

### Fixed

- **README refreshed to reflect actual v0.0.9 state.** The README had stale version references and statistics carried over from much earlier releases — `Capabilities in v0.0.4`, `# → stratos v0.0.4`, `~2,669 lines`, `244 tests`, `VERSION e.g. '0.0.3'`, `100% (95/95)` functions, `90.1% (683/758)` branches. Updated every stale reference to the actual current numbers: `Capabilities in v0.0.9`, `~3,700 lines`, `385 tests`, `100% (130/130)` functions, `92.76% (988/1,065)` branches, `113 JSDoc declarations`. Also bumped the channel count from three to five (npm, single-binary, install.sh, install.ps1, Homebrew tap — Homebrew became real with v0.0.8).
- The TOC anchor `#capabilities-in-v003` was broken (the heading was `v0.0.4`); both now agree at `v0.0.9`.

## [0.0.8] — 2026-06-02

### Fixed

- **`install.sh` now works on macOS BSD-style `sha256sum`.** The previous implementation called `sha256sum -c --status` which the BSD variant (`Darwin sha256sum 1.0`) doesn't support — verification on macOS hosts that happened to have it installed fell through to "SHA-256 mismatch" regardless of whether the bytes matched. Rewritten as a compute-and-compare model that works on `shasum` (BSD/Perl) and `sha256sum` (GNU/coreutils) without relying on either's `-c` flag.
- **Homebrew Formula no longer ships with `REPLACE_WITH_*_SHA` placeholders.** Same publish-before-binaries root cause as v0.0.7's winget/Scoop fix. `scripts/make-homebrew.mjs` gains `--bin-dir <dir>` mode (mirroring `make-winget`/`make-scoop`), and the `manifests` job in `release.yml` regenerates `dist/stratos.rb` with real per-arch hashes after binaries land. Cosign-signing moves from the `publish` job to `manifests` so the signature covers the real-SHA version. A guard fails the job if any placeholder survives.

### Added

- **GitHub Action README harmonised with the main README** — same centred-header + badges + contents structure, version pinning bumped, references to `@v0.0.6` replaced with `@v0.0.8`.
- **Branch coverage push** — added `test/v008-mock-api.test.mjs`, `test/v008-otel.test.mjs`, `test/v008-flag-variants.test.mjs`, `test/v008-coverage-push.test.mjs` covering 47 new branches across API failure paths, response-shape fallbacks, OTLP export, flag-parse edge cases, init optional fields, levenshtein input lengths, and config/upgrade env-var branches. C8 ignores added for genuinely unreachable platform-specific paths (linux/win32 keychain arms, SSE tail in `logsTail`, defensive `||` fallback in `otlpExportSpan`). Branch coverage **89.43% → 92%+** with line/function/statement coverage held at 100%.

### Changed

- **SHA256SUMS scope** — now covers only artefacts whose hash is stable between `publish` and `manifests` (i.e. drops `winget-manifests.tar.gz`, `dist/stratos.scoop.json`, `dist/stratos.rb` since these are regenerated). Reduces the chance of a misleading hash in the manifest file.

## [0.0.7] — 2026-06-02

### Fixed

- **`darwin-x64` binary no longer depends on the `macos-13` runner.** Bun cross-compiles cleanly from `ubuntu-latest`, so the only thing `macos-13` was buying us was a native smoke-test of the Intel binary — and that runner pool's multi-hour queue was blocking SLSA L3 generation (and `darwin-x64` attachment) on every release. Cross-compile + skip the native smoke. SLSA L3 now finishes in minutes instead of hours.
- **`winget` and `Scoop` manifests no longer ship with `REPLACE_WITH_SHA256` placeholders.** The publish job runs before `binaries`, so it couldn't compute binary hashes at generation time. v0.0.7 adds a `manifests` job that runs after `binaries`, downloads them, recomputes SHA-256 per arch, and re-uploads the manifests with real hashes. A guard step fails the job if any placeholder survives. `--bin-dir <dir>` mode added to `scripts/make-winget.mjs` and `scripts/make-scoop.mjs` to support both passes.

### Changed

- **SLSA L3 (`hashes` → `slsa`) now depends on the `manifests` job too,** so the in-toto attestation covers the patched manifests rather than the placeholder versions.

## [0.0.6] — 2026-06-02

### Added

- **SLSA Build L3 provenance** — every release artefact (source, binaries, SBOM, VEX, Homebrew Formula, winget + scoop manifests) is now attested via the `slsa-framework/slsa-github-generator/.github/workflows/generator_generic_slsa3.yml@v2.0.0` reusable workflow. The resulting `stratos-v<version>.intoto.jsonl` is attached to every GH Release. Verifiable with `slsa-verifier`.
- **Cosign keyless signatures** on every canonical artefact (`stratos.mjs`, both installers, man page, SBOM, VEX, Homebrew Formula, every binary). `.sig` and `.crt` files attached to the GH Release; certificates logged to Rekor. Verify with `cosign verify-blob --certificate-identity-regexp "…" --certificate-oidc-issuer "…"`.
- **winget manifests** — `dist/winget/CloudCDN.Stratos.{installer,locale.en-US,}.yaml` generated per release and packaged as `winget-manifests.tar.gz`. Schema 1.6.0. PR to `microsoft/winget-pkgs` remains a one-time setup.
- **Scoop manifest** — `dist/stratos.scoop.json` (with `checkver` + `autoupdate` blocks) attached to every release. `cloudcdn/scoop-bucket` tap setup remains a one-time user step.
- **Composite GitHub Action** — `actions/stratos/action.yml` consumable as `sebastienrousseau/stratos/actions/stratos@v0.0.6`. Detects host architecture, downloads the matching prebuilt binary (or falls back to npm), runs the CLI, exposes `stdout` and `exit-code` outputs. Documented in [`actions/stratos/README.md`](actions/stratos/README.md).

### Changed

- **Docker tag prefix dropped** — image is now published as `ghcr.io/sebastienrousseau/stratos:0.0.6` (without the `v`) plus `:latest`. Matches the convention used by upstream Node, Bun, and most OSS CLIs. The `v0.0.5` tag from the previous release remains pullable.
- **Rich-text commands honour `--output`** — `stratos explain`, `stratos doctor`, `stratos bench`, and `stratos init` now route through `emit()` whenever `--output yaml | csv | json` (or `--json`) is set, instead of just on `--json`. A new `wantStructuredOutput()` helper centralises the check.

## [0.0.5] — 2026-06-01

### Added

- **`--output <fmt>`** — choose `json`, `yaml`, `csv`, or `table`. `--json` is now a shortcut for `--output json`. `csv` always renders a header row + RFC-4180-escaped cells; `yaml` uses bare scalars where safe and double-quotes anything that could be mistaken for a YAML token (`null`, `yes`, leading `-`, etc.).
- **`--filter <jq-expr>`** — pipe every body through `jq` before serialising. Multi-output jq streams collapse into an array. Missing `jq` exits `EX_CONFIG`; malformed expressions exit `EX_DATAERR`.
- **`--rate <n>[/s]`** — client-side rate limiter for bulk paths. Currently wired into `storage sync`; future commands can opt in via the exported `rateLimiter()` helper.
- **OpenTelemetry export** — `--otlp-endpoint <url>` (also `OTEL_EXPORTER_OTLP_ENDPOINT` env) emits **one OTLP/HTTP span per command** with `service.name=stratos`, `service.version=<x>`, `stratos.command`, `stratos.flags.output`, `stratos.flags.profile`. Optional `--otlp-headers k=v,k=v` (also `OTEL_EXPORTER_OTLP_HEADERS`) for auth. Best-effort: exporter failures never block the command exit.
- **Multi-arch Docker image** — `ghcr.io/sebastienrousseau/stratos:<version>` and `:latest`, built for `linux/amd64` and `linux/arm64`, published from `release.yml`. Attested via `actions/attest-build-provenance@v1`.
- **CycloneDX VEX statement** — `dist/vex.cyclonedx.json` re-issued every release. Asserts "no known affected vulnerabilities" for the current build of `@cloudcdn/stratos`. Stand-alone, valid CycloneDX 1.6.
- **Homebrew Formula** — `dist/stratos.rb` generated per release and attached to the GH Release. Setup instructions for the `homebrew-cloudcdn` tap repo live at [`examples/homebrew-tap-setup.md`](examples/homebrew-tap-setup.md).
- **`examples/migrate-from-codex.md`** — guide for teams already on OpenAI's Codex CLI who want to add CloudCDN automation via the MCP-server integration.

### Changed

- **Release notes are now extracted from `CHANGELOG.md`** by `scripts/extract-release-notes.mjs` and passed to `softprops/action-gh-release@v2` via `body_path`. Carries over from the v0.0.4 papercut where the release body landed empty and had to be `gh release edit`-d post-hoc.
- **`release.yml` now sets `name: Stratos v<version>`** explicitly so the GH Release title is populated even when the workflow re-runs.

## [0.0.4] — 2026-06-01

### Added

- **`stratos explain <code|status>`** — look up cause + fix for sysexits exit codes (`64`, `EX_NOPERM`, `EX_TEMPFAIL`, …) and HTTP statuses (`401`, `429`, …). `--json` for machine-readable output.
- **`stratos init`** — interactive first-run setup wizard. Walks through profile creation (name, CDN URL, optional keys) and writes the result to `~/.config/stratos/config.json`. Every prompt accepts a `--<key>=<value>` override so the command is fully scriptable from CI.
- **`stratos config edit`** — open `$EDITOR` / `$VISUAL` (or platform default) on the config file. Validates JSON on save; refuses to keep an invalid file.
- **MCP Resources** — `cloudcdn://{health,insights/summary,insights/top,insights/errors,zones,assets}`. MCP hosts (Claude Code, Cursor) can read these directly without invoking tools. 6 resources total.
- **MCP Prompts** — 4 ready-to-use prompt templates with named arguments: `cache_bust_after_deploy`, `triage_error_spike`, `alt_text_batch`, `audit_recent_tokens`. Renderable via `prompts/get`.
- **Single-binary distribution** — `scripts/build-binary.mjs` uses Bun's `bun build --compile` to produce static binaries for `linux-x64`, `linux-arm64`, `darwin-x64`, `darwin-arm64`, and `win-x64`. Cold start drops to ~20 ms (from ~50 ms via `node stratos.mjs`). Attached to every GitHub Release.
- **CycloneDX SBOM** in every release (`dist/sbom.cyclonedx.json`, spec 1.6). Generated via `@cyclonedx/cyclonedx-npm` in `release.yml`, attested via `actions/attest-build-provenance@v1`.
- **`man stratos`** — `scripts/make-man.mjs` generates roff from the live help text + JSDoc. `install.sh` best-effort-installs the gzipped man page into `~/.local/share/man/man1/stratos.1.gz`.

### Changed

- **MCP `initialize` capability set** now advertises `tools`, `resources`, and `prompts`.
- **`install.sh` finishes with `stratos doctor`** suggestion (alongside `version` / `help`).

### Changed (CI/release, no user-facing impact)

- **npm publishing now uses OIDC Trusted Publishers** instead of a long-lived `NPM_TOKEN` secret. `release.yml` exchanges the GitHub-Actions OIDC token for a short-lived npm publish token scoped to this repo + workflow path. The `NPM_TOKEN` repository secret is no longer consumed.
- **Release job targets the `npm` GitHub deployment environment**, enabling per-release review/approval gates if you choose to add them.
- **CI + release workflows opt every JavaScript action into Node 24** via `FORCE_JAVASCRIPT_ACTIONS_TO_NODE24: 'true'`, ahead of the GitHub-Actions Node 20 cutover on 2026-06-16.

## [0.0.3] — 2026-06-01

### Added

- **Fuzzy "did you mean?"** — unknown commands now suggest the closest match by Levenshtein distance (`stratos prge` → "Did you mean 'purge'?").
- **CI-mode auto-detect** — when `GITHUB_ACTIONS`, `GITLAB_CI`, `CIRCLECI`, `JENKINS_URL`, `TF_BUILD`, or `CI=true` is present, Stratos auto-enables `--json --quiet`. Override with `STRATOS_CI=0` or `--no-json` / `--no-quiet`.
- **GitHub Actions workflow-command framing** — fatal errors under `GITHUB_ACTIONS=true` are *also* emitted as `::error title=stratos (exit N)::…` so they surface inline on PR/run pages.
- **`--dry-run` symmetry on every destructive op** — `zones rm`, `tokens rm`, `webhooks rm`, `storage rm` now all accept `--dry-run` (matching the existing `purge` and `storage sync` behaviour).
- **Asciinema casts** — `docs/casts/{version,health,purge,signed,doctor}.{cast,gif}` rendered with [agg](https://github.com/asciinema/agg). Embedded in the README under Quick Start. Regenerate with `node scripts/make-casts.mjs --render`.

### Changed

- **MCP protocol bumped** from `2024-11-05` to the stable `2025-11-25` spec. The `2026-07-28` release candidate (Resources, Prompts, Tasks, Elicitation) is queued for v0.0.5 once it leaves RC.

## [0.0.2] — 2026-05-31

A major DX and API-coverage upgrade. Stratos now covers ~30 commands across the
full CloudCDN control plane, ships an MCP server, shell completions, profile
support, and a 56-test in-repo suite.

### Added

- **`stratos doctor`** — environment + reachability check (Node version,
  config file, OS keychain availability, credentials presence with masked
  display, live `/api/health` probe). Non-zero exit on any failure.
- **`stratos login`** — interactive prompt that stores `account_key`,
  `access_key`, and `signed_url_secret` in the OS keychain (macOS
  `security`, Linux `secret-tool` / libsecret, Windows `cmdkey`).
  Non-interactive via `--account-key=…`.  `stratos login status` shows
  the resolved config with masked values; `stratos logout` clears.
  Opt out with `STRATOS_NO_KEYCHAIN=1`.
- **`stratos bench`** — cold-start measurement + N `/api/health` latency
  samples with min/p50/p95/max summary. `--json` for ingestion.
- **`stratos rules diff <_headers|_redirects> -f <local>`** — LCS-based
  diff between the live edge file and your local copy. Exits 0 if
  identical, 69 on drift (git-style).
- **`assets --all`** — auto-paginate the asset catalog until `TotalPages`
  is reached or a page is empty. Safety cap: 1000 pages.
- **Value-taking short flags** — `-n 5` for `bench`, `-f path` for `rules`.
- **API coverage expanded from 4 → ~30 endpoints**: `insights {summary,top,asset,errors,geo}`,
  `stats`, `analytics query`, `audit`, `zones {list,create,show,rm,domains}`,
  `rules {get,set,diff}`, `tokens {list,create,rm}`, `webhooks {list,add,rm}`,
  `storage {put,get,rm,ls,sync}`, `logs {tail,query}` (SSE-streamed),
  `ai {alt,moderate,crop,bg-remove}`, `image {transform,blurhash,lqip,auto}`,
  `stream`, `pipeline submit`, `search`, `ask`, `passkey`, plus
  `assets show <path>` for single-asset metadata.
- **`stratos mcp serve`** — Model Context Protocol stdio server. Exposes 10 tools
  (`cloudcdn_health`, `cloudcdn_purge`, `cloudcdn_assets`, `cloudcdn_insights_*`,
  `cloudcdn_ai_*`, `cloudcdn_search`, `cloudcdn_signed`, `cloudcdn_logs_query`)
  so Claude Code, Cursor, and any MCP host can drive CloudCDN over JSON-RPC.
- **Shell completion** — `stratos completion <bash|zsh|fish|powershell>`.
- **Config & profiles** — `~/.config/stratos/config.json` with named profiles;
  select via `--profile <name>` or `STRATOS_PROFILE`. New `config get|set|list`
  subcommand. XDG-compliant.
- **Global flags** — `--json` (force JSON), `--quiet`/`-q`, `--verbose` (request
  tracing to stderr), `--profile`, `--url`, `--account-key`, `--access-key`,
  `--timeout <ms>` (default 15 s), `--retries <n>` (default 3, full-jitter
  backoff on 429/5xx and network errors).
- **`stratos purge --dry-run`** — preview the request body without sending.
- **`stratos purge -`** — read URLs from stdin, one per line.
- **Per-command `--help`** — `stratos purge --help`, `stratos signed --help`, etc.
- **Sysexits-style exit codes** — `0` ok, `64` usage, `69` unavailable, `75`
  tempfail (5xx/network), `77` noperm (401/403), `78` config error.
- **In-repo test suite** — 218 tests under `test/*.test.mjs` using `node --test`
  (zero runtime deps). Covers parsing, routing, HMAC, HTTP (in-process mock
  server), MCP protocol, doctor/bench/login-status, rules diff, auto-pagination,
  every command's happy + error paths, and the major fallback-chain arms in
  config resolution.
- **Coverage** — c8 dev dependency. **100% statements / lines / functions** on
  `stratos.mjs`, branch coverage 90.1%. CI gate enforces 100/100/100/85 on the
  Node 22 / Ubuntu job; full HTML report via `npm run coverage`.
- **Documentation** — **100% JSDoc coverage** on every top-level declaration
  (86/86) in `stratos.mjs`. Zero-dep `scripts/check-docs.mjs` enforces the
  gate; `npm run docs:check` runs it locally and CI gates on Node 22 / Ubuntu.
- **`--cdn-url <url>` global flag** (renamed from the original `--url`, which
  collided with `stratos webhooks add --url`).
- **CI matrix** — Node 20/22/24 × Ubuntu/macOS/Windows in `.github/workflows/ci.yml`.
- **Release workflow** — `npm publish --provenance` via Sigstore attestation
  + build-provenance attestation on tag.
- **`SECURITY.md`, `CONTRIBUTING.md`, `examples/`** — top-level docs and a
  cookbook of working recipes, including Wrangler/Fastly migration guides.

### Changed

- **Errors now go to stderr, not stdout.** A 4xx/5xx response body no longer
  pollutes `stratos … | jq …` pipelines. *Breaking for v0.0.1 scripts that
  parsed error JSON from stdout.*
- **Exit codes follow sysexits.h** instead of `0/1/2`. *Breaking for v0.0.1
  scripts that branched on exact codes 1 and 2.*
- **HMAC canonicalisation** — `signed` now signs a length-prefixed
  `<len>:<path>|<len>:<expires>` instead of `<path>|<expires>`, eliminating
  signature collisions for paths containing `|`. *Breaking: signatures
  produced by v0.0.2 differ from v0.0.1.*
- **Auth-header policy** — read-only routes now send `AccessKey` only when
  available; control-plane routes send `AccountKey + x-api-key`. Reduces
  accidental credential leakage when both env vars are set.
- **Node ≥ 20** is now required (was ≥ 18). Node 18 reaches EOL April 2026;
  Stratos uses `AbortSignal.timeout` and other Node 20+ APIs.
- **Global `--url` flag renamed to `--cdn-url`** to avoid collision with
  `stratos webhooks add --url <hook>`. Env var `CLOUDCDN_URL` is unchanged.
- **`User-Agent: stratos/<version>`** is now sent on every request.

### Fixed

- **Multi-tag purge** — `stratos purge --tag a --tag b` now sends both tags.
  v0.0.1 silently dropped all but the last because `parseFlags` overwrote
  repeated keys. (Critical bug.)
- **No fetch timeout** — added `AbortController` with `--timeout` (default 15 s);
  CI no longer hangs forever on a stalled edge.
- **No retries** — added exponential backoff with full jitter (3 attempts by
  default) on 429, 5xx, and network errors.
- **Cold start** — moved the dynamic `fileURLToPath` import inside the script-
  entrypoint guard; saves ~5 ms on every invocation.

## [0.0.1] — 2026-05-14

First public release. Extracted from the
[`cloudcdn.pro`](https://github.com/sebastienrousseau/cloudcdn.pro)
repository, where the CLI has been developed and tested since 2026-05.

> Originally tagged in-repo as `v0.1.0`; renumbered to `v0.0.1` on
> 2026-05-31 to align with the small-increment policy. No prior
> `v0.1.0` release was ever published to npm or attached to a GitHub
> release, so this renumbering has no consumer impact.

### Added

- **`stratos.mjs`** — single-file Node ≥ 18 CLI (no dependencies).
  Commands: `version`, `help`, `health [--deep]`, `purge <url> |
  --tag <tag> | --everything`, `signed <path> --expires
  <unix-seconds> [--secret <key>]`, `assets [--project=<name>]
  [--format=<ext>] [--page=<n>]`.
- **`install/install.sh`** — POSIX installer (macOS + Linux). Pinned
  SHA-256 verified via `sha256sum -c --status` / `shasum -a 256 -c
  --status`. Network resilient (`curl --connect-timeout 10 --retry
  3`). Atomic install via `install(1)`. Runtime-relative shim so the
  bin/lib pair is relocatable.
- **`install/install.ps1`** — Windows / PowerShell installer. SHA-256
  via `Get-FileHash`. Resilient (`Invoke-WebRequest -MaximumRetryCount
  3 -RetryIntervalSec 2 -TimeoutSec 30`). `try/finally` cleanup on
  partial-install failure.
- **Authentication** via environment variables: `CLOUDCDN_ACCOUNT_KEY`
  (control-plane), `CLOUDCDN_ACCESS_KEY` (read-only),
  `SIGNED_URL_SECRET` (offline HMAC for `signed`).
- **Endpoint override** via `CLOUDCDN_URL` (defaults to
  `https://cloudcdn.pro`). Lets you point Stratos at staging or
  self-hosted edges without recompiling.

[0.0.20]: https://github.com/sebastienrousseau/stratos/releases/tag/v0.0.20
[0.0.19]: https://github.com/sebastienrousseau/stratos/releases/tag/v0.0.19
[0.0.18]: https://github.com/sebastienrousseau/stratos/releases/tag/v0.0.18
[0.0.17]: https://github.com/sebastienrousseau/stratos/releases/tag/v0.0.17
[0.0.16]: https://github.com/sebastienrousseau/stratos/releases/tag/v0.0.16
[0.0.15]: https://github.com/sebastienrousseau/stratos/releases/tag/v0.0.15
[0.0.14]: https://github.com/sebastienrousseau/stratos/releases/tag/v0.0.14
[0.0.13]: https://github.com/sebastienrousseau/stratos/releases/tag/v0.0.13
[0.0.12]: https://github.com/sebastienrousseau/stratos/releases/tag/v0.0.12
[0.0.11]: https://github.com/sebastienrousseau/stratos/releases/tag/v0.0.11
[0.0.10]: https://github.com/sebastienrousseau/stratos/releases/tag/v0.0.10
[0.0.9]: https://github.com/sebastienrousseau/stratos/releases/tag/v0.0.9
[0.0.8]: https://github.com/sebastienrousseau/stratos/releases/tag/v0.0.8
[0.0.7]: https://github.com/sebastienrousseau/stratos/releases/tag/v0.0.7
[0.0.6]: https://github.com/sebastienrousseau/stratos/releases/tag/v0.0.6
[0.0.5]: https://github.com/sebastienrousseau/stratos/releases/tag/v0.0.5
[0.0.4]: https://github.com/sebastienrousseau/stratos/releases/tag/v0.0.4
[0.0.3]: https://github.com/sebastienrousseau/stratos/releases/tag/v0.0.3
[0.0.2]: https://github.com/sebastienrousseau/stratos/releases/tag/v0.0.2
[0.0.1]: https://github.com/sebastienrousseau/stratos/releases/tag/v0.0.1
