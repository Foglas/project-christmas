#!/usr/bin/env bash
# Builds the Windows portable .exe (x64) inside electronuserland/builder:wine.
# Works from any host Docker can run linux/amd64 images on (Linux arm64 needs qemu binfmt).
# Output: release/Stedry-den-<version>-win.exe
#
# node_modules lives in a named Docker volume, so the host's own node_modules
# (e.g. arm64 native packages) is never touched. Electron and electron-builder
# downloads are cached in named volumes too.
set -euo pipefail

IMAGE="${BUILDER_IMAGE:-electronuserland/builder:wine}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"
NPM_VERSION="$(node -e "console.log((require(process.argv[1]).packageManager || '').split('@')[1] || '')" "$ROOT/package.json" 2>/dev/null || true)"

docker run --rm \
  --platform linux/amd64 \
  -v "$ROOT":/project \
  -v stedryden-node-modules:/project/node_modules \
  -v stedryden-electron-cache:/root/.cache/electron \
  -v stedryden-builder-cache:/root/.cache/electron-builder \
  -e NPM_VERSION="$NPM_VERSION" \
  -e HOST_UID="$(id -u)" \
  -e HOST_GID="$(id -g)" \
  -e CI=true \
  -w /project \
  "$IMAGE" \
  bash -euo pipefail -c '
    # Files created in the container belong to root; hand them back to the host user,
    # also when the build fails.
    trap "chown -R \"\$HOST_UID:\$HOST_GID\" release dist .angular 2>/dev/null || true" EXIT
    echo "node $(node --version), npm $(npm --version)"
    # Angular 22 needs Node ^24.15; the image ships Node 24.
    major="$(node -p "process.versions.node.split(\".\")[0]")"
    if [ "$major" -lt 24 ]; then
      echo "Node 24 required, found $(node --version)" >&2
      exit 1
    fi
    # Match the packageManager npm so the lockfile is read the same way.
    if [ -n "$NPM_VERSION" ] && [ "$(npm --version)" != "$NPM_VERSION" ]; then
      npm install -g --no-fund --no-audit "npm@$NPM_VERSION"
    fi
    npm ci --no-fund --no-audit
    npm run dist:win
  '

ls -lh "$ROOT"/release/*.exe
