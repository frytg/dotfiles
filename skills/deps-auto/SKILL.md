---
name: deps-auto
description: >-
  Apply dependency updates end to end without supervision: run the deps-check skill, drop every release that is
  younger than the repo's configured cooldown (minimumReleaseAge and equivalents), apply all patch and minor updates
  that keep the repo's `justfile` checks (typecheck, lint, format, test) green, inspect each major or breaking
  update against the repo's actual usage before applying it, and hold back anything that needs a human decision.
  Covers packages, Actions, Dockerfiles, and Terraform; reports cloud runtime bumps (AWS Lambda) but never applies
  them. By default it creates a branch, commits, pushes, and opens a pull request with the update report. Safe to run
  from CI or a scheduled agent because it never prompts. Use when the user or an automation asks to "update
  dependencies", "apply dependency updates", "bump deps and open a PR", "auto-update deps", "deps auto", "run the
  weekly dependency update", or "do what Renovate would do". Not for a read-only report (use deps-check).
license: MIT
metadata:
  author: frytg
  created-by-agent: claude-code
  category: engineering
  updated: '2026-12-19'
---

# Automated dependency updates

The output is **one pull request** that applies every eligible update that keeps the repo green, plus a body that says what was applied, what was held back, and why. An update is eligible when it is past the release cooldown. It is applied when the checks pass. A breaking update is applied only after its impact on this repo is inspected and the checks pass. Everything else goes in the report with a reason, not into the diff.

The run never prompts. When a decision belongs to a human, the update is held back and the decision goes in the pull request body. That keeps the skill usable from CI, scheduled agents, and cloud agents.

## When to use

- A scheduled or CI agent runs the weekly dependency update.
- The user asks to update dependencies and open a pull request.
- The user wants the safe part of a `deps-check` report applied.

## Not for

- A report without edits. Use `deps-check`.
- Deploying the result. Image, provider, and module bumps change files only. Nothing is applied to a cluster, a host, a cloud account, or Terraform state.
- Moving a service to a new runtime major, such as Lambda `nodejs22.x` → `nodejs24.x`. The report lists every file to change, and a human plans the rollout.

## Invocation overrides

Defaults apply unless the request or the automation prompt says otherwise. Read the overrides once, at the start:

- **Delivery** — default `pr`: branch, commit, push, pull request. `push`: no pull request. `local`: branch and commits, no push. `apply`: edit the working tree, no commits. `dry-run`: run steps 1–4 and print the report, no edits.
- **Base branch** — default: the remote's default branch.
- **Cooldown** — default: the repo's configuration, resolved as in `deps-check` step 3.
- **Scope** — default: every ecosystem `deps-check` finds. An override can limit it (for example "only GitHub Actions" or "only npm").
- **Breaking updates** — default `inspect`: apply after inspection when safe. `skip`: report majors, apply none.

Invoking this skill with delivery `pr`, `push`, or `local` is the explicit request to create a branch and commits. With `pr` or `push` it is also the request to push. No further confirmation is needed.

## 1. Preflight

Stop and report on the first failure. Do not work around it.

1. The working tree is clean (`git status --porcelain` is empty). A dirty tree means someone else's work is in it.
2. Fetch the base branch: `git fetch origin <base>`. Step 5 picks the work branch.
3. For delivery `pr` or `push`: git has an author identity (`git config user.name` and `user.email` are set). Never change git config. In CI the automation must provide the identity.
4. For delivery `pr`: the host CLI is authenticated. GitHub uses `gh auth status` (CI provides `GH_TOKEN`). GitLab uses `glab auth status`. Tangled uses `tangled auth status`; when the `tangled` CLI is missing or logged out, treat Tangled like the other hosts in step 8. For other hosts, see step 8.
5. For delivery `pr`: no open pull request from an earlier run exists:

   ```bash
   gh pr list --state open --json headRefName,title,url \
     --jq '.[] | select((.headRefName | startswith("deps-auto/")) or (.title | startswith("chore(deps): dependency updates"))) | .url'
   ```

   On Tangled, run `tangled pull list --repo <repo> --state open --limit 100 --template json` and look for the same title prefix. Use the long flags and headless environment from the `tangled` skill for every `tangled` command.

   If one exists, stop and report its URL. Do not stack a second one. Replace it only when the request says so: open the new pull request first, then close the old one with a comment that links the new one.

## 2. Baseline

Find the repo's checks in the `justfile`, including files it imports (`just/*.just`):

```bash
just --summary                 # recipe names
just --show <recipe>           # the commands a recipe runs
```

Map the recipes by their usual names. Most repos run the oxc toolchain behind them, but the recipe name is the
contract, not the tool:

- `pre-push` — runs what CI runs. Use it when it exists.
- `typecheck` — type check, usually `bun check` or `tsc --noEmit`.
- `lint` — linter, usually `oxlint`.
- `format-check` — formatter in check mode, usually `oxfmt --check`. `format` writes the fixes.
- `test` — the test suite.

Without `pre-push`, run each of the other four that exists. Without a `justfile`, read the checks from the CI workflow,
then `AGENTS.md` or `README.md`. Do not invent a command. A repo with no checks at all goes in the report under "Needs
manual action".

Run those checks on the untouched base, before any change. They are the checks for every later step.

If the baseline fails, stop and report the failing check. A failure that exists before the update cannot be told apart from one the update causes.

If the repo has Dockerfiles and a recipe that only builds the image, add that recipe to the checks. Read its body first. Skip a recipe that also pushes or deploys, or that needs production secrets. If the build tool is not available or no recipe qualifies, continue, and report the Dockerfile updates as **not build-tested**.

If the repo has no tests, continue, but apply only patch updates and treat every minor update like a major one (step 6). State that in the report.

## 3. Collect candidates

Load the `deps-check` skill and run its steps 1–6 with the scope from the overrides. Do not repeat its logic here. Its output gives, per dependency: current version, newest version past the cooldown, bucket (patch/minor or major), release notes for majors, and the cooldown in effect. It also gives the runtime groups: every file that pins the same runtime, across local tools, CI, Dockerfiles, and deployment files.

`deps-check` delegates container images to `k8s-images`, which asks for confirmation per bump. In this skill the rules below replace that confirmation. Use `k8s-images` for lookups only.

Drop:

- Releases still in cooldown. They go in the report with their eligible date.
- Versions with an unknown publish time.
- Floating and templated image tags, digests with no tag, and every digest pin in a Kubernetes manifest. They go in the report as "pin manually". A Dockerfile `ARG` that `deps-check` resolved to a default in the repo is not templated, so keep it. In Dockerfiles and Compose files, keep images with both a tag and a digest.
- Pins that `deps-check` reports as unresolved. They go under "Needs manual action".

## 4. Classify

Every remaining candidate gets exactly one class:

Check **blocked** first, then **breaking**, then **safe**. The first match wins:

- **blocked** — needs a runtime bump the repo does not pin, conflicts with a peer range, or has a security advisory against the target version. These are always blocked, because local checks cannot prove them and the next deploy can change a live service:
  - A new major or feature release of a language runtime (Node 22 → 24, Python 3.13 → 3.14), in any file. This includes base images, cloud runtime identifiers such as Lambda `runtime`, and the matching `@types/node` major.
  - Any new version of a managed database, cache, or cluster, including minors. Also a new major of a self-hosted database image.
  - A new `compatibility_date` or Lambda layer version.
  - A new OS release in a base image (`bookworm` → `trixie`), when the image is not build-tested.
  - A Terraform provider or module release whose notes say it replaces resources or needs a state migration.
- **breaking** — a new major, a minor of a `0.x` package, a new OS release in a build-tested base image, or any release whose notes list a breaking change, a removed API, a default flip, or a raised runtime or peer minimum.
- **safe** — patch or minor of a `>=1.0` package, Actions and images within the pinned major, Terraform providers and modules within the pinned major whose changelog lists no breaking change.

With delivery `dry-run`, print the report (step 9) now and stop.

## 5. Apply the safe updates

Pick the work branch. Reuse the current branch, and create none, when either is true:

- The checkout is a linked git worktree (`git rev-parse --git-dir` differs from `git rev-parse --git-common-dir`) and
  its branch is not the base branch. A worktree exists for one piece of work, such as an `agent-task` run.
- The current branch was created earlier in this conversation, for example by `agent-task` or at the user's request.

A reused branch must have no commits ahead of the base that this run did not make. If it has any, stop and report the
branch. If it is behind the base, run `git merge --ff-only origin/<base>`, and stop if that fails.

Otherwise create `deps-auto/<YYYY-MM-DD>` from the base tip. If that name exists on the remote, add a suffix (`-2`).
Steps 7 and 8 call the work branch `<branch>`.

Apply one ecosystem at a time, then verify, then commit:

1. Install each update at its **exact eligible version** with the package manager, so it cannot resolve a newer, younger release. Examples: `bun add <name>@<version>`, `npm install <name>@<version>`, `cargo update -p <name> --precise <version>`, `go get <module>@<version>`, `pip install <name>==<version>` plus the pin in the requirements file. Keep the dependency type (dev, peer, optional) and the specifier style already in the manifest (exact pin vs `^`).
2. Let the package manager write the lockfile. Never edit a lockfile by hand.
3. GitHub Actions: keep the pin style. A SHA pin gets the new tag's SHA (`git ls-remote https://github.com/<owner>/<repo> refs/tags/<tag>`) and the version in the trailing comment. A tag pin gets the new tag.
4. Terraform: change the `required_providers` pin or the module `version` (or `?ref=`), then run `terraform init -backend=false -upgrade` and `terraform validate` in each changed root. Use `tofu` in an OpenTofu repo. `-backend=false` keeps state and backends untouched. `-upgrade` can move dependencies that use version ranges, so read the diff of `.terraform.lock.hcl`. If a provider moved to a version still in cooldown, revert the update and hold it back. Never `plan` or `apply`.
5. Container images: change only the tag in the Dockerfile, Compose file, or manifest. For a Dockerfile `ARG`, change its default and every override in the repo. Keep the image variant. If the pin has a digest, change the tag and digest together, with the digest from `crane digest <image>:<new-tag>`. A new tag with the old digest still pulls the old image.
   - **Runtime patches** — if the base image pins an exact runtime version, such as `node:24.1.0`, move every exact pin of that version in its runtime group in the same commit. Use the newest version that is past the cooldown for all of them. If there is none, hold the group back. Leave ranges and cloud runtime identifiers unchanged.
   - **Tools in the image** — a tool that is also pinned in the repo moves to the same version in the same commit. If the download has a checksum, take the new one from the official release. If there is none, hold the update back.
6. Toolchain updates (tools the check recipes call, flagged by `deps-check`) go in their own commit after the other safe updates. A formatter bump that only reformats files is fine: run `just format` and commit the result with the bump. A linter or type checker bump that reports new findings is held back with the findings. Do not fix code or silence rules for it.
7. Run `just format` if the recipe exists, so the commit carries no format drift.
8. Run the baseline checks again.
   - Green: commit with `chore(deps): bump <ecosystem> patch and minor updates`. List each `name old → new` in the commit body.
   - Red: find the culprit. Revert the batch, then apply the updates one at a time with a check run after each. Commit the green ones, drop the red ones, and record each dropped update with the failing check and the first relevant error lines.

Never change a test, a lint rule, a type rule, or a CI check to make an update pass. A failure is a reason to drop the update.

## 6. Inspect and apply the breaking updates

Skip this step when the breaking-updates override is `skip`. Handle each breaking candidate on its own, in its own commit, so one can be reverted without touching the others:

1. **Read** the release notes and migration guide that `deps-check` linked. List every breaking item: removed or renamed exports, changed signatures, changed defaults, removed config keys or CLI flags, and raised runtime or peer minimums.
2. **Search the repo** for each item: imports and call sites, config files, CLI calls in recipes and CI, and type references. Compare raised runtime minimums with **every** pin in the runtime group, including Dockerfiles and deployment files. The lowest deployed version decides. A package that needs Node 24 is blocked while one function that uses it runs on `nodejs22.x`, even if the local tests pass on Node 24.
3. **Decide**:
   - No item matches the repo: apply the bump.
   - Matches exist, and the migration guide gives a mechanical replacement that changes no behavior: apply the bump and the migration together.
   - The migration changes behavior, needs a product or design decision, touches code with no test coverage, or needs a runtime bump: hold it back as **blocked**.
4. **Verify** with the baseline checks. Green: commit with `chore(deps): bump <name> from <old> to <new>`, and put the breaking items and the files changed for them in the commit body. Red: revert completely and hold back with the failing check.

Record for every breaking candidate, applied or not: the breaking items, what the search found (file paths), what was changed, and the check result. This record is the evidence a reviewer needs. Without it, the pull request is not reviewable.

## 7. Push

Skip for delivery `local` and `apply`. If no commit was made, delete the work branch when this run created it (never a reused one), print the report, and stop. An empty pull request is noise.

```bash
git push -u origin <branch>
```

Never push to the base branch. Never force-push.

## 8. Open the pull request

Skip for delivery `push`. Write the report (step 9) to a file in the scratchpad or `$RUNNER_TEMP`, then:

- GitHub: `gh pr create --base <base> --head <branch> --title "chore(deps): dependency updates <YYYY-MM-DD>" --body-file <file>`. Add the `dependencies` label only if it already exists in the repo.
- GitLab: `glab mr create` with the same title, description, and branches.
- Tangled: `tangled pull create --repo <repo> --from <branch> --to <base> --title "chore(deps): dependency updates <YYYY-MM-DD>" --body - < <file>`. Add `--label dependencies` only if `tangled label list --repo <repo>` shows it.
- Other hosts, and Tangled without a logged-in `tangled` CLI: the pushed branch is the result. Report the branch name and the URL where a human opens the pull request.

Tangled has no draft pull requests. When the rule below asks for a draft there, open it anyway and put the reason at the top of the report. Open as a draft when the repo has no tests, when any breaking update was applied, or when a Dockerfile update is not build-tested. Otherwise open it ready for review. Never merge and never enable auto-merge unless the request says so.

## 9. Report

The report is the pull request body, and the final message of the run. Use this shape and leave out empty sections:

```markdown
Cooldown: <duration> (<source>). Base: <base> @ <short-sha>.

## Applied

- `<name>` <old> → <new> (<ecosystem>)

## Breaking, applied after inspection

### `<name>` <old> → <new>

- Breaking items: <short list> — [release notes](url)
- Repo usage: <files found, or "none">
- Changes made: <files and what changed, or "bump only">
- Checks: <recipes run> passed

## Held back

- `<name>` <old> → <new>: <reason: failing check + first error line, blocked decision, runtime bump, peer conflict>

## Runtimes to upgrade

### <runtime or engine> <old> → <target>

- Deadline: <deprecation date, and the dates the provider blocks creates and updates> — [source](url)
- Pinned in: <file:line for every pin in the group>
- Limited by: <the deploy target that sets the highest possible version, or "none">
- First: <provider, library, or layer updates needed before this one, or "none">

## In cooldown

- `<name>` <new>: eligible <YYYY-MM-DD>

## Needs manual action

- <floating image tags to pin, unresolved pins, runtime mismatches, Dockerfile updates not build-tested, registry errors, advisories, untested areas>
```

Do not add an agent attribution line (such as `(created by ...)`) or `Co-Authored-By:` trailers to the pull request body
or commit messages unless the request explicitly asks for them.

## Checklist

- [ ] Clean tree, fresh base, green baseline before any edit.
- [ ] Every applied version is past the cooldown and was installed at its exact version.
- [ ] Each ecosystem batch and each breaking update has its own commit, and each commit passed the checks.
- [ ] No new runtime major or feature release, managed engine version, or cluster version in the diff. Each one is in the report with its deadline and every file that pins it.
- [ ] Exact pins of the same runtime still match. Every changed image tag with a digest has the new digest.
- [ ] No test, lint rule, or CI check was changed to get green.
- [ ] Every held-back update has a reason in the report.
- [ ] Pushed to the work branch (a `deps-auto/` branch or a reused one), never to the base branch. No force-push, no merge.
