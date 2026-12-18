#!/bin/sh
set -eu

if [ "$#" -ne 1 ]; then
  echo "Usage: $0 NEW_DESTINATION" >&2
  exit 2
fi

case $1 in
  /*) dest=$1 ;;
  *) dest=$PWD/$1 ;;
esac
root=$(CDPATH= cd -- "$(dirname -- "$0")/.." && pwd)
cd "$root"

sources='pages/index.html
pages/alpha.js
pages/sw.js
pages/manifest.webmanifest
pages/icons/icon-192.png
pages/icons/icon-512.png
pages/icons/apple-touch-icon.png
turtlewatch/static/secure_store.js
turtlewatch/static/private_simulator.js
turtlewatch/static/personal_zone.js'

# Verify the complete input set before creating the destination.
printf '%s\n' "$sources" | while IFS= read -r source; do
  if [ ! -f "$source" ]; then
    echo "Missing required asset: $source" >&2
    exit 1
  fi
done

version=$(printf '%s\n' "$sources" | while IFS= read -r source; do
  sha256sum "$source"
done | sha256sum | cut -d ' ' -f 1)

mkdir -- "$dest" || { echo "Destination must not already exist: $dest" >&2; exit 1; }
mkdir -- "$dest/icons" "$dest/static"
cp -- pages/index.html pages/alpha.js pages/manifest.webmanifest "$dest/"
cp -- pages/icons/icon-192.png pages/icons/icon-512.png pages/icons/apple-touch-icon.png "$dest/icons/"
cp -- turtlewatch/static/secure_store.js turtlewatch/static/private_simulator.js turtlewatch/static/personal_zone.js "$dest/static/"
sed "s/__TURTLEWATCH_ALPHA_VERSION__/$version/g" pages/sw.js > "$dest/sw.js"
