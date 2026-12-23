#!/bin/sh
# Builds the game here and copies it to big-mac, which serves it at guns.bryanhu.com.
set -eu
cd "$(dirname "$0")/.."
bun install --frozen-lockfile
bun test
bun run build
ssh big-mac 'mkdir -p ~/Developer/sniper-pro-max/site'
rsync -a deploy/server.py big-mac:Developer/sniper-pro-max/server.py
rsync -a --delete dist/ big-mac:Developer/sniper-pro-max/site/
curl -fsS -o /dev/null -w 'guns.bryanhu.com %{http_code}\n' https://guns.bryanhu.com/
