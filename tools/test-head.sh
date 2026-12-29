#!/bin/sh
# Type-checks and runs the whole suite on a commit (HEAD by default) in a throwaway worktree.
# Every session shares one checkout, so testing it in place would test other sessions' half-done edits too.
#
# Sessions share one test run: only one suite runs at a time, it tests the newest main that contains
# the commit asked for, and a pass counts for every commit it contains. A session that asks while a run
# is going waits for it instead of starting its own, then reuses its result if that covers its commit.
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
main=$(git -C "$root" rev-parse --verify --quiet main || true)
if [ -n "$main" ] && git -C "$root" merge-base --is-ancestor "$want" "$main"; then target=$main; fi
[ "$target" = "$want" ] || echo "test:head: testing main $target, which contains $want"

git -C "$root" worktree add --detach --quiet "$dir" "$target"
cd "$dir"
bun install --frozen-lockfile >/dev/null
if bun run typecheck && bun test 2>&1 | tee "$results/$target.log"; then
	# tee hides bun's exit code, so read the summary line.
	if grep -qE '^ *0 fail' "$results/$target.log" && grep -qE '^Ran [0-9]+ tests' "$results/$target.log"; then
		mv "$results/$target.log" "$results/$target.pass"
		exit 0
	fi
fi
mv "$results/$target.log" "$results/$target.fail" 2>/dev/null || true
echo "test:head: $target failed; log in $results/$target.fail" >&2
exit 1
