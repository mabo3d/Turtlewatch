#!/usr/bin/env bash
set -euo pipefail
APP_ROOT=/home/Turtlewatch
SCRIPT_DIR="$(cd -- "$(dirname -- "$0")/.." && pwd)"
TARGET_USER="${SUDO_USER:-$(id -un)}"
TARGET_GROUP="$(id -gn "$TARGET_USER")"
if [[ "$(id -u)" -ne 0 ]]; then exec sudo -E bash "$0" "$@"; fi
if [[ "$TARGET_USER" == root ]]; then echo 'Bitte als normaler Benutzer mit sudo-Rechten starten.' >&2; exit 1; fi
install -d -m 0750 -o "$TARGET_USER" -g "$TARGET_GROUP" "$APP_ROOT" "$APP_ROOT/data"
cp -a "$SCRIPT_DIR/." "$APP_ROOT/"
chown -R "$TARGET_USER:$TARGET_GROUP" "$APP_ROOT"
runuser -u "$TARGET_USER" -- python3 -m venv "$APP_ROOT/.venv"
runuser -u "$TARGET_USER" -- "$APP_ROOT/.venv/bin/pip" install --upgrade pip
runuser -u "$TARGET_USER" -- "$APP_ROOT/.venv/bin/pip" install -r "$APP_ROOT/requirements.txt"
sed "s/^User=.*/User=$TARGET_USER/" "$APP_ROOT/deploy/turtlewatch.service" > /etc/systemd/system/turtlewatch.service
systemctl daemon-reload
systemctl enable --now turtlewatch.service
echo "Turtlewatch läuft unter http://192.168.0.70:8765/"
echo "Installationspfad: $APP_ROOT (Dienst läuft nicht als root)."
