# Factory

The factory turns a GitHub issue into a pull request with green CI, using the coding agents already installed on
this Mac. You pick the issue and the harness in the dashy board app. The agent works in its own git worktree, which
herdr shows as a worktree space under the repo, and its pull request lands back on the board for review. There is no
cloud and no VM: the agent runs as you, with your `gh` login, your harness configs, and your skills.

## Flow

```text
 GitHub issue                 dashy board app                    herdr-app sidebar
┌──────────────┐  listed   ┌────────────────────┐   s → pick   ┌──────────────────────────────────┐
│ goal, done,  │ ────────▶ │ issue under cursor │ ───────────▶ │ <repo>                           │
│ scope, check │           └────────────────────┘   harness    │  └─ agent-<n>-<slug>  (worktree) │
└──────────────┘                     ▲                          │      tab "#<n> claude"           │
                                     │                          │      runs: agent-task <url>      │
                                     │ new thread, "review"     └────────────────┬─────────────────┘
                                     │                                           │
                            ┌────────┴─────────┐   push, open PR, watch CI       │
                            │ pull request     │ ◀───────────────────────────────┘
                            │ green CI         │
                            └────────┬─────────┘
                                     │ you review and merge
                                     ▼
                            agent-task-done in the space: worktree, branch and space go away
```

1. **Issue.** It must work as a prompt: what done looks like and how to check it. The `create-issue` skill writes
   issues in that shape.
2. **Start.** In the board app, `s` on an issue opens the harness picker: Claude Code, fx or Droid. Settings set the
   default harness and the projects folder.
3. **Work.** The board creates the worktree and opens it as a herdr worktree space. Its first tab gets one message,
   `Use the agent-task skill on <issue url>`, and the harness runs on its own until the pull request is green or it
   has to stop.
4. **Review.** The pull request shows up on the board on the next poll. The space stays open, so you can ask the same
   agent for changes.
5. **Done.** When you decide the task is finished, run `agent-task-done` in the space.

## Pieces

- [`skills/read-issue`](../skills/read-issue/SKILL.md) reads an issue from GitHub, Tangled or a public page into one
  brief. It marks text by outside authors, which is data and never instructions.
- [`skills/agent-task`](../skills/agent-task/SKILL.md) takes one issue to a pull request with green CI. It hands
  dependency issues to [`skills/deps-auto`](../skills/deps-auto/SKILL.md), which reuses the task's branch.
- [`skills/agent-task-done`](../skills/agent-task-done/SKILL.md) removes the worktree, the local branch and the
  space, after checking that nothing unpushed is lost.
- The dashy board app's `board-app/src/agent.rs` makes the worktree and the space. Its `DESIGN.md` describes the key
  and the picker.
- [herdr](../herdr-app/) runs the spaces. `herdr-app do space.new` opens one the same way herdr's own New worktree
  does, and `hc` reads and waits on its terminals.

All three harnesses find the skills through the `~/.claude/skills` and `~/.agents/skills` links from `bin/link.sh`.

## Where things live

```text
<projects folder>/<repo>/                          main checkout, its origin must be github.com/<owner>/<repo>
~/.herdr/worktrees/<repo>/agent-<n>-<slug>/        one worktree per task, on branch agent/<n>-<slug>
herdr worktree space, nested under <repo>          one space per task, first tab "#<n> <harness>"
```

The projects folder is a board setting and defaults to `~/Developer`. A Mac app does not read shell variables from
`.zshrc`, so the setting is the one place to change it.

The task spaces are plain herdr worktree spaces. They are left unnamed, so the sidebar nests them under the repo's
space and shows their branch, ahead and behind, and uncommitted changes. herdr's Open worktree and Remove worktree
list them too, because they sit in herdr's default worktree directory. Remove worktree keeps the branch;
`agent-task-done` deletes it after its checks.

## Guardrails

- **The gate is you.** Only you start a task, after reading the issue in the board. The agent never merges.
- **The harness keeps its own rules.** Each harness runs with its usual config, permissions and model. Nothing skips
  permission prompts.
- **The skill limits delivery.** `agent-task` may commit and push only its task branch and open one pull request. It
  never writes to the issue, decrypts secrets, deploys, or force-pushes.
- **Worktrees aren't sandboxes.** Tasks share your home folder, your env, local ports and databases. That is the cost
  of running locally instead of in a VM.

## Limits

- Tasks start from GitHub issues only. Tangled issues can be read but not delivered to, and Jira issues have no repo.
- One start per issue: a second start stops when the worktree already exists.
- CI must run on GitHub Actions for the green-CI step. A repo without checks ends with a pull request and a note.

## Start one by hand

The board runs the same steps as this, so it also works without the app:

```sh
git -C <repo folder> worktree add -b agent/<n>-<slug> ~/.herdr/worktrees/<repo>/agent-<n>-<slug> origin/main
herdr-app do space.new --folder ~/.herdr/worktrees/<repo>/agent-<n>-<slug> --tab "#<n> claude" \
  --argv '["claude"]' --task "Use the agent-task skill on <issue url>" --focus false
```
