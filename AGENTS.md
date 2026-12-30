# Agent rules for Sniper Pro Max

Every agent working here, whatever model or tool, follows this file. Design rules for guns, bots, movement, maps, sound and modes are in [docs/design.md](docs/design.md); how the code is laid out is in [docs/developing.md](docs/developing.md). If `AGENTS.local.md` exists beside this file, read it too: it holds notes that stay off the public repo.

New standing rules from the owner go into these files, not into one tool's private memory, so every agent sees them.

## The machine is shared

Many sessions work on this Mac at once, in one checkout, and the owner plays the game on it.

- **Stop only the PIDs you started.** Never `pkill`, `killall` or `pkill -f` by name or pattern: it kills every other session's tests, dev servers and simulations too. If you find stray processes, list them with their parent and age and kill only ones that are provably orphaned (parent is `launchd`/PID 1 and no live session owns them), by PID.
- **Don't fan out test runs.** Never run test files through `xargs -P`, `&` loops or several shells at once, and never run the whole suite more than once at a time yourself. On 2026-12-30 parallel runs from many agents stacked up to about 234 `bun test` processes and a load average of 740. Run the files your change touches (`bun test <file>`); for the whole suite use `bun run test:head`, which shares one run between all sessions.
- Run `uptime` before a heavy job (simulations, sweeps, benchmarks). If the load is far above the core count, wait or move it to big-mac (below).
- Wrap long commands in `timeout`, and when you start something in the background, stop it yourself before you finish.
- A second dev server needs its own ports (`PORT`, `LIVE_PORT`, or `vite --port`).

## Use big-mac for heavy work

big-mac (`ssh big-mac`) is an M1 Ultra with 20 cores and 128 GB, about twice this Mac, and it usually sits near idle. It also builds and serves the live game, so leave it headroom.

- Send simulations, sweeps, benchmarks, full-suite runs and whole agents there instead of loading the Mac the owner plays on. Agents can run there as their own sessions (see `AGENTS.local.md` for how).
- Work in a worktree off `~/Developer/sniper-pro-max-agents`, `git fetch` first (its `main` lags far behind), and remove the worktree when done. Never touch `~/Developer/sniper-pro-max`: that's the deploy checkout behind the live site.
- Never stop the game server or vanityctl jobs, and the same process rules apply there: only your own PIDs, no test fan-out. Keep your jobs to about 16 parallel processes.
- `git push` works from big-mac, but its `gh` login has expired, so open PRs and issues from this Mac.

## One checkout, and main is live

- Work in `/Users/me/Developer/mine/games/sniper-pro-max`. Never clone the repo to test or deploy. A temporary worktree is fine; deleting it and its branch is part of finishing.
- At the start of a task, `git fetch` and compare `HEAD` with `origin/main` before trusting any game number. If other sessions have uncommitted edits in the checkout, read from `origin/main` (`git show origin/main:path`) instead of pulling over them, and commit only your own files.
- Never move the shared `main` with `git reset` while it holds someone else's unpushed commits.
- **Pushing to `main` deploys** to https://guns.bryanhu.com within a minute or two (see Deploying in docs/developing.md). So: when a request is done and checked, commit and push it without asking. Never push half-finished work.
- Exceptions: zombie mode ships through PR #43 (branch `feat/zombies`), not main. Promo and filming scripts never go to the remote; they live in the git-ignored `brag-output/`.

## Before you push

- `bun run typecheck` (tsrs, the same check the build runs). Don't use `bunx tsc`.
- Tests: the shared full-suite run is paused until `main` is green; `bun run test:head` prints a note and exits. Meanwhile run every test file your change touches. When it comes back it is `tools/test-shared.sh`: one suite at a time on the newest `origin/main`, about 2 minutes, and a pass covers every commit in it.
- A test that fails in the suite but passes alone is a real bug until shown otherwise (seed `Math.random` to reproduce). Don't rerun past it.
- **Optimize before you ship.** A frame-time or CPU regression (mean, p95 or worst frame) gets profiled and fixed before the push, with before and after numbers. It is never shipped as a caveat.

## How the owner wants work done

- The owner is the only player. Rename ids, files and fields outright; no save, network or recording migrations.
- Small known gaps inside the scope already asked for get fixed straight away, then reported. Ask only when the fix changes design, feel or balance, or needs a choice.
- "Nerf" makes a thing worse for the player and "buff" makes it better, even when the stated reason seems to point the other way. Follow the word and point out the mismatch in one line. Scale from the original values.
- Once a visual effect reads as what it should be, ship it. Mention leftover flaws in one line at most.
- Player-facing text says the outcome ("Next map"), never the rule behind it (tie-breaks, rotation, scoring).
- Weapon descriptions say who the gun is in plain sentences, with no number a rebalance would change. `test/loadout.test.ts` catches digits.
- The owner writes the blog. Add design reasoning as a bullet to issue #15; write a draft only when asked, with `draft: true`, and never publish one.
- Secrets stay secret: never write a list of what reacts in the maps, or explain hidden story, in code comments, commits, issues or posts. The repo is public, so git history counts.
- Map detail work, audits and reaction work are paused (issue #19) until the owner asks. Urgent bugs still get fixed.

## Briefing other agents

Agents you start read this file, but a brief should still name the checks: `bun run typecheck`, the test files to run, stop only your own PIDs, no parallel test fan-out. Give each independent request its own agent and worktree. When this Mac is busy, start the agent on big-mac rather than holding back. Review diffs from other models before merging.
