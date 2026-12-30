#!/bin/sh
# vanityctl runs this on big-mac as the last build step, once a new commit has passed the tests and built.
# It serves the build and puts a new server in place. vanityctl restarts the server only when build/server.js changed,
# because a restart ends every live game.
set -eu
live="$HOME/Developer/sniper-pro-max"
mkdir -p "$live/site" "$live/data"
# A new server restarts, which ends every match. So the whole release waits for a moment when nobody is in one: the last
# seconds of the break between two matches count, and browsers rejoin by themselves. That moment is short, so it looks every
# second. With several rooms it may never come, so it goes ahead after 15 minutes. A server that doesn't answer has nobody on it.
status="${STATUS:-http://127.0.0.1:8101/live/status}" every="${EVERY:-1}" left="${TRIES:-900}"
playing() { curl -fsS -m 5 "$status" 2>/dev/null | grep -Eq '"playing":[1-9]'; }
if ! cmp -s build/server.js "$live/server.js"; then
  while [ "$left" -gt 0 ] && playing; do
    [ "$left" -ne "${TRIES:-900}" ] || echo "waiting for people to finish their matches"
    left=$((left - 1)); sleep "$every"
  done
fi
# Upload the new bundles first, and keep the hashed bundles that open tabs still use.
rsync -a dist/assets/ "$live/site/assets/"
rsync -a --delete --exclude='/assets/' --exclude='/index.html' dist/ "$live/site/"
rsync -a --checksum dist/index.html "$live/site/index.html"
# A tab open for two days has long since reloaded, so its bundles can go.
find "$live/site/assets" -type f -mtime +2 -delete
if ! cmp -s build/server.js "$live/server.js"; then
  [ ! -f "$live/data/accounts.db" ] || sqlite3 "$live/data/accounts.db" ".backup '$live/data/accounts.db.bak'"
  cp build/server.js "$live/server.js.new"
  mv "$live/server.js.new" "$live/server.js"
fi
