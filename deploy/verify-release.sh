#!/usr/bin/env bash
set -euo pipefail

RELEASE_DIR="${1:?Bitte einen entpackten Release-Pfad angeben.}"
MANIFEST="${2:-$RELEASE_DIR/SHA256SUMS}"
[[ -d "$RELEASE_DIR" ]] || { echo 'Release-Pfad ist kein Verzeichnis.' >&2; exit 1; }
[[ -f "$MANIFEST" ]] || { echo "Prüfsummenmanifest fehlt: $MANIFEST" >&2; exit 1; }

MANIFEST_NAME="$(basename -- "$MANIFEST")"
(cd "$RELEASE_DIR" && sha256sum --strict --check "$MANIFEST_NAME")
echo 'Release-Prüfsummen erfolgreich verifiziert.'
