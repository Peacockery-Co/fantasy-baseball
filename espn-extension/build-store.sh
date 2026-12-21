#!/bin/sh
# Builds fba-trades-store.zip for the Chrome Web Store, which rejects the "key" field.
set -e
cd "$(dirname "$0")"
tmp=$(mktemp -d)
cp -R extension/. "$tmp"
node -e 'const f=process.argv[1]+"/manifest.json",fs=require("fs"),m=JSON.parse(fs.readFileSync(f));delete m.key;fs.writeFileSync(f,JSON.stringify(m,null,2))' "$tmp"
rm -f fba-trades-store.zip
out="$PWD/fba-trades-store.zip"
(cd "$tmp" && zip -qr "$out" . -x '*.DS_Store')
rm -rf "$tmp"
echo "Built $out"
