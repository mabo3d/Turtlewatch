#!/usr/bin/env bash
set -euo pipefail
APP_ROOT=/home/Turtlewatch
RELEASE_DIR="${1:?Bitte einen entpackten, geprüften Release-Pfad angeben.}"
if [[ "$(id -u)" -ne 0 ]]; then exec sudo -E bash "$0" "$@"; fi
[[ -d "$RELEASE_DIR/turtlewatch" ]] || { echo 'Ungültiger Release: turtlewatch/ fehlt.' >&2; exit 1; }
systemctl stop turtlewatch.service
install -d -m 0750 "$APP_ROOT/releases"
STAMP="$(date -u +%Y%m%d%H%M%S)"
install -d "$APP_ROOT/releases/backup-$STAMP"
cp -a "$APP_ROOT/turtlewatch" "$APP_ROOT/requirements.txt" "$APP_ROOT/deploy" "$APP_ROOT/releases/backup-$STAMP/"
rsync -a --delete --exclude 'data/' --exclude '.venv/' "$RELEASE_DIR/" "$APP_ROOT/"
systemctl start turtlewatch.service
echo 'Programm aktualisiert; /home/Turtlewatch/data wurde nicht ersetzt.'
