# Attachments

How `create-pr` captures screenshots and recordings and uploads them into the pull request body. Read this when the
diff changes something a person sees, before you decide to leave the Screenshots section out.

## Probe every path first

Capture and upload are two separate questions. Probe each one with the commands below. Evidence is unavailable only
when every capture probe fails or every upload probe for the host fails. One missing extension is not enough: a
missing `gh pr-artifact` extension says nothing about native uploads.

**Capture** (any one is enough):

1. A repo recipe: `just --summary` lists a recipe such as `screenshots` or `snapshots`. Prefer it, because it already
   has the right data and viewport.
2. A headless browser: `agent-browser --version` succeeds. Use it for web UI on a local dev server or a preview URL.
3. A simulator: `xcrun simctl list devices booted` shows a device for iOS changes.
4. Plain command output: always available for CLI changes. It needs no upload (see [Text output](#text-output)).

**Upload** (the probe for the current host):

- GitHub: `gh pr create --help | grep -q -- '--attach'`. Detect the flag from the help text, not from the version
  number. When it is missing, the fallback is a `screenshots` artifact, so also check `gh extension list` for
  `github/gh-pr-artifact`.
- GitLab: `glab mr create --help | grep -q -- '--attach'`. The flag is experimental in glab.
- Tangled: `tangled pull create --help | grep -q -- '--attach'`, with `tangled auth status` passing.
- Other hosts: no upload path. Leave the images out.

Asking the user for images, or driving a desktop GUI with a computer-use tool, does not count as a capture path.

## Capture before and after

1. Pick one state and write it down: route or command, viewport, data, theme, and signed-in user. Use the same state
   for both images.
2. Make a temporary directory outside the repo, such as `<tmp>/pr-evidence`. Images, the body file, and any recording
   go there. Never commit them to the branch.
3. **After** is the head branch. Start the app with the repo's own recipe (such as `just dev`) and capture it.
4. **Before** is the base branch. Do not check out the base in the user's working tree. Use a separate worktree:

   ```sh
   git worktree add <tmp>/base origin/<base>
   ```

   Install and start the app from `<tmp>/base` on a different port, capture it, then stop the server and run
   `git worktree remove <tmp>/base`.

5. Stop every server and browser session you started, by its process or session, and nothing else.
6. When the base has no version of the view (a new page), capture only "After" and use a single-column table.

With `agent-browser`, the minimal sequence is:

```sh
agent-browser set viewport 1280 800
agent-browser open http://localhost:<port>/<route>
agent-browser wait <selector that proves the page loaded>
agent-browser screenshot <tmp>/pr-evidence/after.png
agent-browser close
```

Load the `agent-browser` skill (or `agent-browser skills get core`) for sign-in, clicks, and other states. For a change
in motion, such as an animation or a multi-step flow, record a short MP4 with `agent-browser record start <file.mp4>
<url>` and `agent-browser record stop`. Tangled accepts only images and MP4 videos.

Open each image before you attach it. Retake or drop it when it shows the wrong page, a sign-in wall, a spinner, an
error overlay, or a blank screen. Use seed or fixture data, because everyone who can read the pull request can see the
image. No secrets, tokens, or customer data.

## Upload on GitHub

`gh pr create`, `gh pr edit`, and `gh pr comment` take `--attach <file>`, up to 50 files per command, images and video.

1. Put the body file and the images in the same directory. In the body, reference each image by relative path, such
   as `![Before](./before.png)`. `gh` resolves paths in a `--body-file` relative to that file's directory, uploads each
   attached file, and rewrites the reference to the uploaded URL.
2. Pass one `--attach` for each referenced file. A file without a reference in the body is appended at its end.
3. Alt text comes from the reference in the body. For a file without a reference, give it after `#`:
   `--attach './after.png#Settings page after the change'`.

```sh
gh pr create --base <base> --title "<title>" --body-file <tmp>/pr-evidence/body.md \
  --attach <tmp>/pr-evidence/before.png --attach <tmp>/pr-evidence/after.png
```

When some uploads fail, `gh` still creates or updates the pull request with the ones that worked, exits non-zero, and
prints the URL. Do not run `gh pr create` again. Read the body with `gh pr view <number> --json body`. If a reference
still points to a local path, retry the failed files once with `gh pr edit <number> --body-file <file> --attach
<file>`. If that fails too, remove the Screenshots section and run `gh pr edit <number> --body-file <file>`.

In update mode, attach new captures with `gh pr edit <number> --body-file <file> --attach <file>`. When the visible
change did not move since the last capture, copy the uploaded URLs from the current body instead of uploading again.

When `--attach` is missing, publish a `screenshots` artifact as described in the skill's Artifacts section. When the
artifact extension is missing too, leave the section out and name `gh upgrade` (or the package manager's upgrade) under
`Open` in the reply.

## Upload on Tangled

`tangled pull create` and `tangled pull edit` take `--attach <file>`, images and MP4 videos only. A reference such as
`![Before](before.png)` is replaced with the uploaded file. Paths resolve relative to the current directory, not to
the body file, because the body arrives on standard input. Run the command from the evidence directory or use absolute
paths in both places. The `tangled` skill has the full rules.

## Upload on GitLab

`glab mr create` and `glab mr update` take `--attach <file>`. glab marks the flag experimental. It does not replace
references in the description: it appends each upload at the end, in flag order. So:

1. Write the Screenshots section as one line: "Before and after screenshots are at the end of the description."
2. Pass `--attach before.png` before `--attach after.png`.
3. On `glab mr update`, always pass the full `--description` too. Without it, glab appends to the old description.

If an experimental upload fails, drop the section as in step 5 of the skill and do not retry.

## Text output

CLI output, logs, and generated text need no upload. Show them as "Before" and "After" fenced code blocks in the
Screenshots section, trimmed to the lines that changed plus enough context to read them. Output longer than 30 lines
goes to the `verification` artifact on GitHub, or stays trimmed on other hosts.
