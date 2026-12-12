# SPDX-FileCopyrightText: 2026 Sebastien Rousseau <sebastian.rousseau@gmail.com>
# SPDX-License-Identifier: Apache-2.0 OR MIT

# POSIX-compatible Makefile for @sebastienrousseau/stratos.

.PHONY: all test coverage lint sbom clean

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

sbom:
	npm sbom --sbom-format cyclonedx --omit dev > sbom.cdx.json
	@echo 'wrote sbom.cdx.json'

clean:
	rm -rf node_modules coverage sbom.cdx.json
