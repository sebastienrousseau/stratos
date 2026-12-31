#!/usr/bin/env bash
# SPDX-License-Identifier: Apache-2.0 OR MIT
#
# Fails unless every program of the package has a manual page that npm
# installs and man-db shows without a warning, and that goes away again.
# It packs the package and installs the tarball into an empty folder, so
# it needs the npm registry, and man from man-db (not the man of macOS).
#
# Usage: scripts/man-check.sh
set -euo pipefail
cd "$(dirname "${BASH_SOURCE[0]}")/.."

case "$(man --version 2>/dev/null || true)" in
  man\ 2.*) ;;
  *) echo "man-check: this needs man-db 2" >&2; exit 1 ;;
esac

work=$(mktemp -d)
trap 'rm -rf "$work"' EXIT
prefix="$work/prefix"
name=$(node -p 'require("./package.json").name')

npm pack --silent --pack-destination "$work" >/dev/null
npm install --global --prefix "$prefix" --no-audit --no-fund --silent "$work"/*.tgz

pages=()
while IFS= read -r program; do
  page="$prefix/share/man/man1/$program.1"
  [ -x "$prefix/bin/$program" ] || { echo "man-check: $program is not installed" >&2; exit 1; }
  [ -f "$page" ] || { echo "man-check: $program has no manual page" >&2; exit 1; }
  complaints=$(MANWIDTH=80 man --warnings -E UTF-8 -l -Tutf8 -Z "$page" 2>&1 >/dev/null)
  [ -z "$complaints" ] || { echo "man-check: $program.1: $complaints" >&2; exit 1; }
  pages+=("$page")
done < <(node -p 'Object.keys(require("./package.json").bin).join("\n")')

npm uninstall --global --prefix "$prefix" --silent "$name"
for page in "${pages[@]}"; do
  [ ! -L "$page" ] || { echo "man-check: $page stays after npm uninstall" >&2; exit 1; }
done

echo "man-check: ${#pages[@]} manual page(s) installed, shown without a warning, and removed"
