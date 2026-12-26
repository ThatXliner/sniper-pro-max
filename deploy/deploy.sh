#!/bin/sh
# Pushing to main is the deploy: vanityctl on big-mac sees the new commit within a minute, tests and builds it, then runs deploy/publish.sh.
# This shows how that went: the latest deploys, and what guns.bryanhu.com answers.
set -eu
cd "$(dirname "$0")/.."
git fetch -q origin main
echo "origin/main $(git rev-parse --short=12 origin/main)"
ssh big-mac 'PATH=$HOME/.local/bin:$PATH vanityctl deploy history sniper-pro-max --json' | bun -e '
const all = JSON.parse(await Bun.stdin.text());
for (const d of all.slice(-5)) console.log(d.startedAt.slice(0, 19), d.commit.slice(0, 12), d.status, (d.error ?? "").split("\n")[0].slice(0, 120));
'
curl -fsS -o /dev/null -w 'guns.bryanhu.com %{http_code}\n' https://guns.bryanhu.com/
curl -fsS -w '\n' https://guns.bryanhu.com/live/status
