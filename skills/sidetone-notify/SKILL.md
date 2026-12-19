---
name: sidetone-notify
description: >-
  Send the user one push to their phone through the `sidetone` CLI when an agent task ends: a pull request opened, a
  long run finished, or a run stopped and needs a person. Picks a quiet push (inbox and banner, no sound) or an alert
  (time-sensitive, sound and Apple Watch tap), checks that `sidetone` is installed and signed in, files the push under
  the repo's project, links the result, and never blocks or fails the parent task. Use when another skill or command
  says to notify or alert the user, or when the user says "notify me when done", "ping my phone", "send me a push",
  "sidetone me", "let me know on my phone", "tap my watch", or "/sidetone-notify". Not for approval prompts that wait
  for an answer or for permission routing (use `sidetone notify ask` or `sidetone permissions setup`).
license: MIT
metadata:
  author: frytg
  created-by-agent: claude
  category: productivity
  inspirations: >-
    https://hark.fyi/docs#cli
  updated: '2026-12-11'
---

# Sidetone notify

The output is one short push on the user's phone that says what finished, whether it worked, and where to look. It is
a pointer, not a report: the full report stays in the harness. A missing or broken Sidetone setup never changes the
outcome of the task that called this skill.

## When to use

- A command or skill such as `auto-pr` reaches its end and says to notify or alert the user.
- The user asked to be told on their phone when a long task finishes.
- An unattended run stopped and needs a person to act.

## Pick the mode

Sidetone has two ways to reach the phone, and only one of them makes a sound:

- **Quiet push** (`sidetone notify`). It lands in the Sidetone inbox and shows a banner, but the server sends it
  without a sound, so the iPhone stays silent and an Apple Watch files it without a tap. Use it for results the user
  reads later.
- **Alert** (`sidetone ask create --priority now`). iOS delivers it as time-sensitive, so it plays a sound and taps the
  Watch, also through most Focus modes. It is an ask, so it stays open on the phone until the user answers, dismisses,
  or it expires. Give it a short `--expires-in` and never wait for the answer.

Use the mode the caller or the user names. When nobody names one, send a quiet push for a success and an alert for a
stop that needs a person.

## Workflow

1. **Check the CLI.** Run `command -v sidetone`. If it is missing, skip the push, say "Sidetone push skipped: sidetone
   not installed (`npm install -g sidetone`)" in the report, and stop.
2. **Check the session.** Run `sidetone auth status` and read `authenticated` from its JSON. If it is not `true`, skip
   the push, say "Sidetone push skipped: run `sidetone auth login`" in the report, and stop. Never run `auth login`
   yourself, because it opens a browser and waits for the user.
3. **Write the text.** Keep every field short and free of private detail, because the text leaves the machine:

   - harness: the tool that did the work (`Claude Code`, `Cursor`, `Droid`, `pi`).
   - project: the repository name from `basename "$(git rev-parse --show-toplevel)"`. Leave `--project` out when the
     name is empty, because `sidetone` exits `2` on an empty `--project`.
   - summary: the outcome in at most 60 characters, starting with ✅ for success or ⚠️ for a stop.
   - body: one to three plain sentences. Name the result (pull request title and number, or the task) and, for a stop,
     the reason and the next action.
   - link: the pull request, issue, or run URL when there is one.
   - idempotency key: a stable key for this result, such as `pr-<repo>-<number>-<short head sha>`, so a retry does not
     send a second push. Use 1 to 200 characters.

   Never put secrets, tokens, diffs, file contents, command output, or absolute paths in any field.

4. **Send it once.** Pass each value as its own quoted argument.

   Quiet push:

   ```sh
   sidetone notify "Opened #42 'Add retry to sync job' on acme-api. CI is running." \
     --title "Claude Code" \
     --project "acme-api" \
     --summary "✅ PR #42 opened" \
     --url "https://github.com/acme/acme-api/pull/42" \
     --idempotency-key "pr-acme-api-42-1a2b3c4"
   ```

   Alert: the summary is the title, the body is the prompt, and the harness goes in front of the prompt because an
   ask has no sender field. `--no-context` keeps the local directory and machine name off the server.

   ```sh
   sidetone ask create "✅ PR #42 opened" \
     --prompt "Claude Code: opened #42 'Add retry to sync job' on acme-api. CI is running." \
     --kind yes_no --primary-label "Seen" --secondary-label "Later" \
     --priority now \
     --project "acme-api" \
     --link "PR #42=https://github.com/acme/acme-api/pull/42" \
     --expires-in 1h \
     --no-context \
     --idempotency-key "pr-acme-api-42-1a2b3c4"
   ```

5. **Read the result.** Exit `0` with `"accepted"` of 1 or more means a device took it. Exit `7` means no device
   accepted it. Any other failure means it did not go out. Don't retry, don't wait for an alert's answer, and don't let
   a failure change the parent task's result.

## Report

Add one line to the parent task's report: `Sidetone push sent (<notification id>)`,
`Sidetone alert sent (<ask id>)`, or `Sidetone push skipped: <reason>`.
