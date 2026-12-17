---
name: tangled
description: Use the tangled CLI to create and set up Tangled repositories, log in, push over HTTPS, configure CI, and work with issues and pull requests. Use when the user mentions Tangled, tangled.org or tngl.sh, or asks to work with issues, pull requests, pipelines or secrets in a Tangled repository.
---

# tangled

This skill is for `tangled 0.1.0`. To get the latest skill, run `tangled skill path` and read the file it prints. Do this first if `tangled --version` prints a different version, or if you didn't get this file from `tangled skill path`.

`tangled` works with Tangled repositories, issues, pull requests and CI from the terminal.

Run `tangled <command> --help` for every flag and more examples.

## Write complete commands

Every command you run must say exactly what it acts on. Don't rely on defaults, guesses from the checkout, or shorthands:

- Use the long form of every flag, such as `--repo`, `--title`, `--body`, `--attach`, `--template`, `--user` and `--pipeline`. Never use short flags such as `-R`, `-t`, `-b`, `-a`, `-T`, `-u` or `-p`.
- Use the full command names, such as `pull`, `list` and `delete`. Never use aliases such as `pr`, `ls` or `rm`.
- Pass `--repo OWNER/NAME` to every command that works on a repository, even inside a checkout. To find `OWNER/NAME` for a checkout, run `tangled repo view --template json` once inside the checkout and join `ownerHandle` and `name` with a slash.
- Pass the ID of the issue, pull request or pipeline, the branch, and the target branch, even when `tangled` could work them out.
- Use the same long flags in `git` and `jj` commands.

The examples below use the repository `alice.tngl.sh/my-project`. Replace it with the real one.

## Run headless

Always run `tangled` without prompts, editors, pagers, colors or terminal graphics. Set these in the environment of every command:

```sh
export NO_COLOR=1
export TANGLED_INTERACTIVE=never
export TANGLED_HYPERLINKS=never
export TANGLED_PAGER=cat
export TANGLED_DIFF_PAGER=cat
export TANGLED_CONFIG_ITEMS='ui.graphics=none'
export GIT_TERMINAL_PROMPT=0
```

- `TANGLED_INTERACTIVE=never` stops `tangled` from opening an editor. A command that needs text you didn't give fails and names the flag to pass instead, such as `--title` and `--body`.
- `TANGLED_PAGER=cat` turns the pager off. Don't use `false`, because `tangled` would try to run it as the pager.
- `TANGLED_CONFIG_ITEMS` takes `NAME=VALUE` config items, one per line. `ui.graphics=none` turns off terminal images.
- Pass `--template json` when you need to parse the output.
- Pass long bodies on stdin with `--body -` so that the shell doesn't mangle them.

Run `tangled config list --show-origin` to check which settings are in effect.

## Create a repository

```sh
tangled repo create my-project --description "What it does" --knot knot1.tangled.sh --visibility public --default-branch main
```

- `--knot` is the knot that hosts the repository. Without it, `tangled` uses `repo.default-knot`.
- `--visibility private` limits access to the owner and the collaborators.
- `--website`, `--topic` and `--spindle` set the rest of the manifest. You can change them later with `tangled repo edit`.
- You must be logged in. See [Manage accounts](#manage-accounts).

`repo create` doesn't make a local checkout. Clone the new, empty repository:

```sh
git clone https://tangled.org/alice.tngl.sh/my-project
cd my-project
```

Clone it rather than running `git init` and `git remote add`. A knot can create the repository with SHA-256 object IDs, and `git init` makes a SHA-1 repository, so the first push fails with "the receiving end does not support this repository's hash algorithm". A clone always takes the hash algorithm of the remote. `tangled repo view --repo alice.tngl.sh/my-project --template json` prints the repository's as `objectFormat`, and `git rev-parse --show-object-format` prints the checkout's.

To publish code that is already in a local repository, check that its hash algorithm matches the new repository before you add the remote. Git can't convert a SHA-1 history to SHA-256. If they differ, tell the user rather than rewriting their history.

The knot can take a few seconds to serve a new repository. If the clone or the first push fails with "not found", wait and try again.

## Set up a repository

### Push over HTTPS

```sh
tangled auth setup-git --repo alice.tngl.sh/my-project
git push origin main
```

`setup-git` sets `tangled` as the git credential helper for the repository's knot, in the `.git/config` of the current checkout only. On each push, the helper gets a fresh token from your PDS and gives it to the knot. Nothing is written to your global git config.

- Run it once per checkout, from inside the checkout, after you clone and log in.
- Pushes act as the current account. To pin one account to this checkout, run `tangled auth setup-git --repo alice.tngl.sh/my-project --user alice.tngl.sh`. This also makes every `tangled` command in the checkout act as that account.
- A push that fails with "could not read Username" means that the checkout has no helper. Run `tangled auth setup-git --repo alice.tngl.sh/my-project`.
- A push that fails with 403 means that the account can't push to the repository. Ask the owner to add it as a collaborator.

### Configure CI with a spindle

A spindle runs the workflows in `.tangled/workflows/*.yml`. Give the repository a spindle first. Only the owner can do this:

```sh
tangled repo edit --repo alice.tngl.sh/my-project --spindle did:web:spindle.example.com
```

If you don't know which spindle to use, ask the user. Don't search for one.

A minimal workflow, in `.tangled/workflows/check.yml`:

```yaml
when:
  - event: ["push", "pull_request"]
    branch: main

engine: microvm
image: nixos

dependencies:
  - go

steps:
  - name: test
    command: go test ./...
```

Push it to start the first run. If a workflow has an error, `git push` prints it. Add `--push-option=verbose-ci` to the push to also see the skipped workflows.

```sh
# The pipelines of one commit or branch
tangled pipeline list --repo alice.tngl.sh/my-project --revision fix-crash --limit 10

# The pipelines that pushes started
tangled pipeline list --repo alice.tngl.sh/my-project --trigger push --limit 10

# The latest pipeline on a branch; exits with status 1 if a workflow failed
tangled pipeline status --repo alice.tngl.sh/my-project --branch main --exit-status

# Follow a pipeline until it finishes; exits with status 1 if a workflow failed
tangled pipeline logs --repo alice.tngl.sh/my-project --pipeline PIPELINE_ID --exit-status

# Run the failed workflows of a pipeline again
tangled pipeline retry PIPELINE_ID --repo alice.tngl.sh/my-project --failed
```

- Take `PIPELINE_ID` from `pipeline list`. Pass `--template json` to read it reliably.
- `pipeline logs --exit-status` lets you wait for CI and check the result in one command.

### Add CI secrets

Every step of every workflow gets each secret as an environment variable named after its key. Log in as the owner or a collaborator.

```sh
printf %s "$TOKEN" | tangled secret add DEPLOY_TOKEN --repo alice.tngl.sh/my-project
tangled secret list --repo alice.tngl.sh/my-project
tangled secret delete DEPLOY_TOKEN --repo alice.tngl.sh/my-project
```

- Pass the value on stdin, not with `--value`, because other programs on the machine can read command arguments.
- No one can read a value back. To change a secret, delete it and add it again.
- `secret add` fails with "has no spindle in its manifest" until the repository has a spindle.

### Add collaborators

A collaborator can push, maintain issues and pull requests, and manage CI secrets. Only the owner can add or remove collaborators.

```sh
tangled repo collaborator add bob.tngl.sh --repo alice.tngl.sh/my-project
tangled repo collaborator list --repo alice.tngl.sh/my-project
tangled repo collaborator remove bob.tngl.sh --repo alice.tngl.sh/my-project
```

## Manage accounts

Reading public repositories needs no login. Writing anything needs one.

### Log in with OAuth

OAuth is the preferred login, but the user must complete it, so don't run it yourself. Ask the user to run:

```sh
tangled auth login alice.tngl.sh
```

On a machine with no browser, such as over SSH, the user adds `--no-browser`. `tangled` then prints a link for them to follow, and waits for them to finish.

Never ask the user for their password so that you can log in yourself.

### Log in with a password

```sh
TANGLED_PASSWORD="$APP_PASSWORD" tangled auth login alice.tngl.sh
```

Use this only when the user gives you an app password, such as in CI. Never use the account's main password. Password sessions aren't always scoped, so prefer OAuth wherever the user can log in. If the PDS asks for a two-factor code, pass `--auth-factor CODE`.

### When a session expires

Sessions expire, or can be revoked from the PDS. Any command that needs a login then fails with an error such as:

- `the session for alice.tngl.sh expired, log in again`
- `the session for alice.tngl.sh was revoked, log in again`
- `the session for alice.tngl.sh is no longer valid, log in again`
- `the saved session is gone; run tangled auth login again`
- `the OAuth session could not be restored (...); run tangled auth login again`

A `git push` through the credential helper fails too. Run `tangled auth status` to see which accounts are still `valid`.

Don't retry the command, and don't try to work around the error. Stop and ask the user to log in again with the handle from the error:

```sh
tangled auth login alice.tngl.sh
```

When they have logged in, run the failed command again.

### Several accounts

```sh
tangled auth status
tangled auth switch bob.tngl.sh
tangled issue list --repo alice.tngl.sh/my-project --user bob.tngl.sh
tangled auth logout --user bob.tngl.sh
```

- Each login makes that account the default, unless you pass `--no-switch`.
- `--user` (or `TANGLED_USER`) acts as another account for one command.
- An account pinned with `tangled auth setup-git --user` wins over the default inside that checkout.
- `TANGLED_STATE_DIR` keeps logins in another directory, for example to isolate a CI job.

## Manage tickets

Issues and pull requests are both tickets, and share one sequence of numbers. Commands that take a ticket accept a number like `42`, a record key, a Tangled URL or an AT URI.

### Issues

```sh
tangled issue list --repo alice.tngl.sh/my-project --state open --limit 30
tangled issue view 42 --repo alice.tngl.sh/my-project --comments
tangled issue create --repo alice.tngl.sh/my-project --title "It crashes on push" --body - < body.md
tangled issue create --repo alice.tngl.sh/my-project --title "It crashes on push" --body "steps: ..." --label bug --assign me
tangled comment create 42 --repo alice.tngl.sh/my-project --body "I see this too"
tangled issue close 42 --repo alice.tngl.sh/my-project
```

### Attach images and videos (no other files)

You can attach only images and MP4 videos. `tangled` checks each file's contents, not its extension, and refuses anything else, such as logs, text, PDFs or archives. To share other content:

- put short text, such as a log excerpt or a stack trace, in the body inside a fenced code block;
- commit longer files to the repository, or to the branch of the pull request, and link to them.

`issue create`, `issue edit`, `pull create`, `pull edit`, `comment create` and `comment edit` take `--attach FILE`. `tangled` uploads each file to your PDS and puts it in the body. Repeat the flag to attach several files.

- To place a file in the body, write `![alt text](FILE)` where it should go, with the same path that you pass to `--attach`. `tangled` replaces the reference with the uploaded file. Videos use the same syntax.
- Attached files that the body doesn't refer to go at the end of the body, in the order of the `--attach` flags.

```sh
tangled issue create --repo alice.tngl.sh/my-project \
  --title "The menu overlaps the header" \
  --body "Before: ![the broken menu](shots/before.png)" \
  --attach shots/before.png

tangled comment create 42 --repo alice.tngl.sh/my-project \
  --body "Here's a recording: ![](demo.mp4)" \
  --attach demo.mp4

# Both files go at the end of the body
tangled pull create --repo alice.tngl.sh/my-project --from fix-crash --to main --fill \
  --attach before.png --attach after.png
```

- Paths in `![alt](FILE)` are relative to the current directory, not to a body file you pass with `--body -`. If a path has spaces, write `![alt](<my shot.png>)` or `![alt](my%20shot.png)`.
- An empty alt text, as in `![](demo.mp4)`, becomes the file name.
- References inside code blocks or inline code, plain links such as `[text](FILE)`, and URLs stay as they are.
- If the body refers to a local file that you didn't attach, `tangled` leaves the reference as it is and prints a hint to add `--attach`. Don't ignore that hint, because the reference won't show the file to anyone else.

### How pull requests work

A pull request is a series of immutable versions. Each version is a fixed set of commits: from where your branch meets the target branch, up to the tip of your branch. Nothing changes an existing version. To change a pull request, you submit a new version.

So:

- **To open a pull request:** make a branch, commit your changes on it, push the branch, then submit it.
- **To update a pull request:** rewrite the commits on the branch, force-push the branch, then resubmit the pull request.

Edit the existing commits when you update a pull request. Don't add "address review" commits on top. Each version then stays a clean set of commits, the interdiff between two versions shows exactly what changed, and reviewers can follow the history version by version.

### Open a pull request

Find the target branch first. It is usually the repository's default branch, which `tangled repo view --repo alice.tngl.sh/my-project --template json` prints as `defaultBranch`.

```sh
git switch --create fix-crash
git commit --all --message "Fix the crash on push"
git push --set-upstream origin fix-crash
tangled pull create --repo alice.tngl.sh/my-project --from fix-crash --to main \
  --title "Fix the crash on push" --body - < description.md
```

- `pull create` proposes the branch as it is on the knot, so push it first.
- `--fill` takes the title and body from the last commit, instead of `--title` and `--body`.
- It refuses a second open pull request from the same branch.
- It prints a link to the new pull request that ends in its number. Use that number in every later command.

### Update a pull request

Rewrite the commits, force-push, then resubmit:

```sh
# Fold a fix into the commit it belongs to
git commit --fixup=COMMIT
GIT_SEQUENCE_EDITOR=: git rebase --interactive --autosquash main

# Or amend the last commit
git commit --amend --no-edit

git push --force-with-lease origin fix-crash
tangled pull resubmit 17 --repo alice.tngl.sh/my-project
```

In a jj checkout:

```sh
jj squash --into COMMIT --use-destination-message
jj git push --bookmark fix-crash
tangled pull resubmit 17 --repo alice.tngl.sh/my-project
```

- `pull resubmit` doesn't push. It submits what is already on the knot, and warns you if your local branch and the knot's differ.
- To bring the pull request up to date with the target branch, rebase the branch onto it, then force-push and resubmit in the same way.
- `--after VERSION` submits only if the latest version is still `VERSION`, counting from 0. Use it so that you don't overwrite a version that someone else submitted.
- If the new version changes what the description says, update it too: `tangled pull edit 17 --repo alice.tngl.sh/my-project --body - < description.md`.

### Review a pull request

```sh
tangled pull list --repo alice.tngl.sh/my-project --state open --limit 30
tangled pull view 17 --repo alice.tngl.sh/my-project --comments --no-patch
tangled pull view 17 --repo alice.tngl.sh/my-project
tangled pull view 17 --repo alice.tngl.sh/my-project --template json
tangled comment create 17 --repo alice.tngl.sh/my-project --body "this breaks the build" --revision COMMIT
```

- `pull view` without `--no-patch` shows the diff of the latest version, from where its branch meets the target branch, as `git diff` prints it.
- With `--template json`, the diff is under `diff`: `diff.text` is the diff, and `diff.base` and `diff.head` are the base and head commits of the latest version.
- `--revision` pins a comment to one commit of the pull request: a full hash, or a revision in this checkout.

### Merge a pull request

When you can push to the repository, merge the pull request locally with git, push the target branch, then mark the pull request as merged. Don't merge with `tangled pull merge --merge`, `--rebase` or `--squash`: a local merge lets you resolve conflicts and run the tests before anything reaches the target branch.

Merge exactly the latest version of the pull request, which ends at its head commit. Read the head commit from the JSON of `pull view`:

```sh
HEAD_COMMIT=$(tangled pull view 17 --repo alice.tngl.sh/my-project --template json | jq --raw-output .diff.head)
```

Bring the target branch up to date, fetch the head commit, and merge it:

```sh
git switch main
git pull --ff-only origin main
git fetch origin "$HEAD_COMMIT"
git merge --no-ff --message "Merge pull request #17: Fix the crash on push" "$HEAD_COMMIT"
```

- Fetch the commit by its hash, not the branch by its name. The branch can have moved past the latest version since it was submitted.
- If the pull request comes from a fork, the head commit is in the fork. `pull view` shows its source as `OWNER/NAME:BRANCH`. Fetch from the fork instead: `git fetch https://tangled.org/OWNER/NAME "$HEAD_COMMIT"`.

Then run the tests, push, and mark the pull request as merged:

```sh
git push origin main
tangled pull merge 17 --repo alice.tngl.sh/my-project --manual
```

- `--manual` only marks the pull request as merged. It doesn't check the target branch, so push first, and run it only after the push succeeds.
- If the push is rejected because the target branch moved, pull again, merge again, and push again. Never force-push the target branch.
