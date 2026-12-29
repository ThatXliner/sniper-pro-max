#!/bin/sh
# Type-checks and runs the whole suite on a commit (HEAD by default) in a throwaway worktree.
# Every session shares one checkout, so testing it in place would test other sessions' half-done edits too.
#
# Sessions share one test run: only one suite runs at a time, it tests the newest main that contains
# the commit asked for, and a pass counts for every commit it contains. A session that asks while a run
# is going waits for it instead of starting its own, then reuses its result if that covers its commit.
# The suite itself runs files in parallel (tools/test-parallel.ts).
set -e
root=$(git rev-parse --show-toplevel)
common=$(cd "$root" && cd "$(git rev-parse --git-common-dir)" && pwd)
results="$common/sniper-test-results"
lock="$common/sniper-test.lock"
mkdir -p "$results"
want=$(git -C "$root" rev-parse "${1:-HEAD}^{commit}")

covered() {
	for f in "$results"/*.pass; do
		[ -e "$f" ] || continue
		sha=$(basename "$f" .pass)
		if git -C "$root" merge-base --is-ancestor "$want" "$sha" 2>/dev/null; then
			echo "test:head: $want already passed as part of $sha"
			return 0
		fi
	done
	return 1
}

while :; do
	covered && exit 0
	if mkdir "$lock" 2>/dev/null; then
		echo $$ > "$lock/pid"
		break
	fi
	holder=$(cat "$lock/pid" 2>/dev/null || true)
	if [ -n "$holder" ] && ! kill -0 "$holder" 2>/dev/null; then
		rm -rf "$lock"
		continue
	fi
	[ -n "$announced" ] || { echo "test:head: another session's run is going, waiting for it"; announced=1; }
	sleep 10
done

dir=$(mktemp -d "${TMPDIR:-/tmp}/sniper-test.XXXXXX")
trap 'git -C "$root" worktree remove --force "$dir" 2>/dev/null || rm -rf "$dir"; git -C "$root" worktree prune; rm -rf "$lock"' EXIT INT TERM
covered && exit 0

# Test the newest main if it contains the commit asked for, so one run covers every waiting session.
target=$want
git -C "$root" fetch --quiet origin main 2>/dev/null || true
main=$(git -C "$root" rev-parse --verify --quiet origin/main || git -C "$root" rev-parse --verify --quiet main || true)
if [ -n "$main" ] && git -C "$root" merge-base --is-ancestor "$want" "$main"; then target=$main; fi
[ "$target" = "$want" ] || echo "test:head: testing main $target, which contains $want"

git -C "$root" worktree add --detach --quiet "$dir" "$target"
cd "$dir"
bun install --frozen-lockfile >/dev/null
log="$results/$target.log"
if bun run typecheck > "$log" 2>&1 && bun tools/test-parallel.ts >> "$log" 2>&1; then
	tail -1 "$log"
	mv "$log" "$results/$target.pass"
	exit 0
fi
cat "$log"
mv "$log" "$results/$target.fail"
echo "test:head: $target failed; log in $results/$target.fail" >&2
exit 1
