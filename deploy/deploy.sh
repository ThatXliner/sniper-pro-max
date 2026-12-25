#!/bin/sh
# Builds the game and its live server here and copies both to big-mac, which runs them at guns.bryanhu.com.
set -eu
cd "$(dirname "$0")/.."
bun install --frozen-lockfile
bun test --timeout 60000
bun run build
bun build server/main.ts --target bun --outfile build/server.js
ssh big-mac 'mkdir -p ~/Developer/sniper-pro-max/site'
# Upload the new bundles first, and keep the hashed bundles that open tabs still use.
rsync -a dist/assets/ big-mac:Developer/sniper-pro-max/site/assets/
rsync -a --delete --exclude='/assets/' --exclude='/index.html' dist/ big-mac:Developer/sniper-pro-max/site/
rsync -a --checksum dist/index.html big-mac:Developer/sniper-pro-max/site/index.html
# A restart ends every live game, so only do it for a new server.
sum=$(shasum -a 256 < build/server.js)
if [ "$sum" != "$(ssh big-mac 'shasum -a 256 < ~/Developer/sniper-pro-max/server.js')" ]; then
  ssh big-mac 'cd ~/Developer/sniper-pro-max && { [ ! -f data/accounts.db ] || sqlite3 data/accounts.db ".backup data/accounts.db.bak"; }'
  rsync -a build/server.js big-mac:Developer/sniper-pro-max/server.js
  ssh big-mac 'PATH=$HOME/.local/bin:/opt/homebrew/bin:$PATH vanityctl restart sniper-pro-max'
  # It builds every map before it answers.
  curl -sS -o /dev/null --retry 60 --retry-delay 1 --retry-all-errors -f https://guns.bryanhu.com/live/status 2>/dev/null
fi
curl -fsS -o /dev/null -w 'guns.bryanhu.com %{http_code}\n' https://guns.bryanhu.com/
curl -fsS -w '\n' https://guns.bryanhu.com/live/status
