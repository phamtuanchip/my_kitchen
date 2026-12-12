#!/usr/bin/env bash
set -euo pipefail
cd "$(dirname "$0")"
MODE="${1:-prepare}"
[[ "$MODE" == prepare || "$MODE" == publish ]] || { echo "Usage: $0 [prepare|publish]" >&2; exit 2; }
SDK="${ANDROID_SDK_ROOT:-/tmp/bep-sdk}"
BT="${ANDROID_BUILD_TOOLS:-$SDK/android-15}"
EXPECTED=4fbd62109b07b59280c4c886f9f481c76ef3f485c360d82aff0f15dd9091ed2e
VERSION="$(sed -n 's/.*android:versionName="\([^"]*\)".*/\1/p' AndroidManifest.xml)"
[[ "$VERSION" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]
TAG="v$VERSION"
ASSET="Bep-May-ASMR-$TAG.apk"
if [[ "$MODE" == publish ]]; then
  command -v gh >/dev/null
  git diff --quiet HEAD
  test -z "$(git status --porcelain)"
  remote_sha="$(git ls-remote https://github.com/phamtuanchip/my_kitchen.git "refs/heads/main" | awk '{print $1}')"
  test "$(git rev-parse HEAD)" = "$remote_sha"
  # A pre-existing tag must point at the same commit (annotated or lightweight).
  tagged="$(git ls-remote https://github.com/phamtuanchip/my_kitchen.git "refs/tags/$TAG" "refs/tags/$TAG^{}" | tail -1 | awk '{print $1}')"
  if [[ -n "$tagged" ]]; then
    test "$tagged" = "$remote_sha"
  else
    git push https://github.com/phamtuanchip/my_kitchen.git "HEAD:refs/tags/$TAG"
  fi
fi
node --check assets/game.js
./build.sh
cp "dist/Bep-May-ASMR.apk" "dist/$ASSET"
cert="$("$BT/apksigner" verify --print-certs "dist/$ASSET" | awk '/certificate SHA-256 digest:/ {print $NF;exit}')"
test "$cert" = "$EXPECTED"
(cd dist && sha256sum "$ASSET" > "$ASSET.sha256")
if [[ "$MODE" == publish ]]; then
  gh release create "$TAG" "dist/$ASSET" "dist/$ASSET.sha256" --repo phamtuanchip/my_kitchen --verify-tag --title "Bếp Mây ASMR $VERSION" --notes-file "docs/$TAG.md" --latest
fi
