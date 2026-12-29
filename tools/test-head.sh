#!/bin/sh
# Type-checks and runs the whole suite on a commit (HEAD by default) in a throwaway worktree.
# Every session shares one checkout, so testing it in place would test other sessions' half-done edits too.
set -e
root=$(git rev-parse --show-toplevel)
dir=$(mktemp -d "${TMPDIR:-/tmp}/sniper-test.XXXXXX")
trap 'git -C "$root" worktree remove --force "$dir" 2>/dev/null || rm -rf "$dir"; git -C "$root" worktree prune' EXIT INT TERM
git -C "$root" worktree add --detach --quiet "$dir" "${1:-HEAD}"
cd "$dir"
bun install --frozen-lockfile >/dev/null
bun run typecheck
bun test
