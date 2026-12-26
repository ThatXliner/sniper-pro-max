#!/bin/sh
# vanityctl runs this on big-mac from the checkout, once a new commit has passed the tests and built.
# It serves the build and restarts the live server only when the server changed.
set -eu
live="$HOME/Developer/sniper-pro-max"
mkdir -p "$live/site" "$live/data"
# Upload the new bundles first, and keep the hashed bundles that open tabs still use.
rsync -a dist/assets/ "$live/site/assets/"
rsync -a --delete --exclude='/assets/' --exclude='/index.html' dist/ "$live/site/"
rsync -a --checksum dist/index.html "$live/site/index.html"
# A tab open for two days has long since reloaded, so its bundles can go.
find "$live/site/assets" -type f -mtime +2 -delete
# A restart ends every live game, so only do it for a new server.
if ! cmp -s build/server.js "$live/server.js"; then
  [ ! -f "$live/data/accounts.db" ] || sqlite3 "$live/data/accounts.db" ".backup '$live/data/accounts.db.bak'"
  cp build/server.js "$live/server.js.new"
  mv "$live/server.js.new" "$live/server.js"
  vanityctl restart sniper-pro-max
  # It builds every map before it answers.
  curl -sS -o /dev/null --retry 60 --retry-delay 1 --retry-all-errors -f http://127.0.0.1:8101/live/status
fi
