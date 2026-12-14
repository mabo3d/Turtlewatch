#!/usr/bin/env bash
set -euo pipefail
APP_ROOT=/home/Turtlewatch
RELEASE_DIR="${1:?Bitte einen entpackten, geprüften Release-Pfad angeben.}"
if [[ "$(id -u)" -ne 0 ]]; then exec sudo -E bash "$0" "$@"; fi
[[ -d "$RELEASE_DIR/turtlewatch" ]] || { echo 'Ungültiger Release: turtlewatch/ fehlt.' >&2; exit 1; }
SCRIPT_DIR="$(cd -- "$(dirname -- "$0")" && pwd)"
"$SCRIPT_DIR/verify-release.sh" "$RELEASE_DIR"
systemctl stop turtlewatch.service
install -d -m 0750 "$APP_ROOT/releases"
STAMP="$(date -u +%Y%m%d%H%M%S)"
install -d "$APP_ROOT/releases/backup-$STAMP"
cp -a "$APP_ROOT/turtlewatch" "$APP_ROOT/requirements.txt" "$APP_ROOT/deploy" "$APP_ROOT/releases/backup-$STAMP/"
if ! rsync -a --delete --exclude 'data/' --exclude '.venv/' "$RELEASE_DIR/" "$APP_ROOT/"; then
  echo 'Austausch fehlgeschlagen; Sicherung bleibt erhalten.' >&2
  systemctl start turtlewatch.service || true
  exit 1
fi
if ! systemctl start turtlewatch.service || ! systemctl is-active --quiet turtlewatch.service; then
  echo 'Dienststart nach Update fehlgeschlagen; vorherige Version wird wiederhergestellt.' >&2
  systemctl stop turtlewatch.service || true
  rsync -a --delete --exclude 'data/' --exclude '.venv/' "$APP_ROOT/releases/backup-$STAMP/" "$APP_ROOT/"
  systemctl start turtlewatch.service
  systemctl is-active --quiet turtlewatch.service
  exit 1
fi
echo 'Programm aktualisiert; /home/Turtlewatch/data wurde nicht ersetzt.'
