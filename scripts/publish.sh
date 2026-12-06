#!/usr/bin/env bash
# Publishes the 7 @busly/* tarballs from .release/ in parallel with one 2FA code.
# Usage (from repo root, after prepare-publish): bash scripts/publish.sh
# - Asks for the OTP (hidden input). It is kept only in this process's memory: never written to disk.
# - Skips packages whose version is already on npm, so a rerun only retries the failed ones.
# - If some fail (for example, the code expired), asks for a fresh code and retries just those.
set -uo pipefail

usage() {
  cat <<'EOF'
Usage: bash scripts/publish.sh [-h|--help]

Publishes the 7 @busly/* packages to npm with one 2FA code.
Run after /prepare-publish (or pnpm release:pack). It never builds or packs.

Steps:
  1. Setup      Goes to the repo root, reads the version from packages/core/package.json.
  2. Checks     Stops if a tarball is missing from .release/ or you are not logged in (npm whoami).
  3. Skip       Packages already on npm at that version are skipped (cache bypassed),
                so rerunning only retries what is left.
  4. Code       Asks for the 6-digit 2FA code, hidden. Empty = quit, non-6-digit = ask again.
  5. Publish    Starts npm publish for every remaining tarball in parallel, so all use the
                code before it expires. The code goes to npm via the npm_config_otp env var:
                never in the command line, shell history, or on disk. Output goes to temp logs.
  6. Report     Prints ok / FAIL per package; on FAIL shows up to 5 "npm error" lines
                (e.g. EOTP = expired code).
  7. Retry      If any failed, asks for a fresh code and retries only those, until all are
                published or you quit.
  8. Finish     Deletes temp logs, reminds you to verify (npm view) and tag (git tag v<version>).
EOF
}

case "${1:-}" in
  -h|--help) usage; exit 0 ;;
  "") ;;
  *) echo "unknown option: $1" >&2; usage >&2; exit 2 ;;
esac

cd "$(git rev-parse --show-toplevel)"
VERSION=$(node -p 'require("./packages/core/package.json").version')
PKGS=(core events js react zustand angular ngrx)
LOGDIR=$(mktemp -d)
trap 'rm -rf "$LOGDIR"' EXIT

for p in "${PKGS[@]}"; do
  [[ -f ".release/busly-$p-$VERSION.tgz" ]] || { echo "missing .release/busly-$p-$VERSION.tgz: run pnpm release:pack"; exit 1; }
done

npm whoami >/dev/null 2>&1 || { echo "not logged in: run npm login"; exit 1; }

published() { [[ "$(npm view "@busly/$1@$VERSION" version --prefer-online 2>/dev/null)" == "$VERSION" ]]; }

pending=()
for p in "${PKGS[@]}"; do
  if published "$p"; then echo "skip @busly/$p@$VERSION (already published)"; else pending+=("$p"); fi
done

while ((${#pending[@]})); do
  echo
  echo "To publish @$VERSION: ${pending[*]}"
  read -r -s -p "OTP (empty to quit): " OTP; echo
  [[ -z "$OTP" ]] && { echo "aborted, still pending: ${pending[*]}"; exit 1; }
  [[ "$OTP" =~ ^[0-9]{6}$ ]] || { echo "OTP must be 6 digits"; continue; }

  pids=()
  for p in "${pending[@]}"; do
    npm_config_otp="$OTP" npm publish ".release/busly-$p-$VERSION.tgz" >"$LOGDIR/$p.log" 2>&1 &
    pids+=($!)
  done
  unset OTP

  failed=()
  for i in "${!pending[@]}"; do
    p=${pending[$i]}
    if wait "${pids[$i]}"; then
      echo "ok    @busly/$p@$VERSION"
    else
      echo "FAIL  @busly/$p@$VERSION"
      sed 's/^/      /' "$LOGDIR/$p.log" | grep -E 'npm error' | head -5
      failed+=("$p")
    fi
  done
  pending=("${failed[@]+"${failed[@]}"}")
done

echo
echo "All 7 published at $VERSION. Verify: npm view @busly/<pkg> version"
echo "Then tag: git tag v$VERSION && git push origin v$VERSION"
