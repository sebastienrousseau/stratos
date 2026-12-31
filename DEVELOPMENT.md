<!-- SPDX-FileCopyrightText: 2026 Sebastien Rousseau -->
<!-- SPDX-License-Identifier: Apache-2.0 OR MIT -->

# Developing @sebastienrousseau/stratos

The single entry point for working on this repository. User-facing
documentation lives in the [README](README.md) and [`docs/`](docs/);
contribution etiquette and review expectations live in
[`CONTRIBUTING.md`](CONTRIBUTING.md). This file is the *how*: toolchain,
tasks, and reproducing every CI gate locally.

## Toolchain

| What | Version | Why |
| :--- | :--- | :--- |
| Node.js | >= 20.0.0 | Runtime engine |
| npm | >= 9.0.0 | Native package manager and task runner |
| make | any recent | Task runner by convention (`Makefile`) |

```bash
git clone https://github.com/sebastienrousseau/stratos
cd stratos
make            # test + coverage + lint + docs check
```

## Task map

| Task | Command |
| :--- | :--- |
| Everything a PR needs first | `make` |
| Full test suite | `make test` |
| Coverage gate (100%) | `make coverage` |
| Docs and version checks | `make lint` |
| Generate and check the manual page | `make man` |
| Generate CycloneDX SBOM | `make sbom` |
| Clean build artifacts | `make clean` |

## Reproducing CI gates locally

Run `make` before submitting a pull request. CI executes test, 100% coverage,
test-lint, docs-check, and version consistency checks.

## Test layout

Tests reside in the `test/` directory and are executed via `npm test`.

## Release model

Versioning follows SemVer strictly incrementing by **+0.0.1** per release. All changes land via pull requests targeting the default branch.
