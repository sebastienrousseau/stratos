# SPDX-FileCopyrightText: 2026 Sebastien Rousseau <sebastienrousseau@users.noreply.github.com>
# SPDX-License-Identifier: Apache-2.0 OR MIT

# POSIX-compatible Makefile for @sebastienrousseau/stratos.

.PHONY: all test coverage lint man sbom clean

all:
	$(MAKE) test
	$(MAKE) coverage
	$(MAKE) lint

test:
	npm test

coverage:
	npm run coverage:check

lint:
	npm run tests:lint
	npm run docs:check
	npm run versions:check

# Generate man/stratos.1, install the packed package into an empty folder
# and show the page; it needs the npm registry and man-db.
man:
	scripts/man-check.sh

sbom:
	npm sbom --sbom-format cyclonedx --omit dev > sbom.cdx.json
	@echo 'wrote sbom.cdx.json'

clean:
	rm -rf node_modules coverage man sbom.cdx.json
