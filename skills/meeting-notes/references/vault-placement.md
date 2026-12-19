# Where the notes go

Placement, frontmatter, and contacts rules for a `meeting-notes` entry written into a vault or notes folder. The vault's
own `AGENTS.md` wins over this file.

Two shapes. Pick the one the destination already uses. Do not invent a third.

**Pattern A, default.** One master file per recurring project, named like `<Project> Meetings.md`. Each meeting is one
`## YYYY-MM-DD <topic>` section. Newest first. Insert the new section above the previous dated heading. Do not
restructure the file's preamble.

**Pattern B.** One file per meeting, for events, conferences, and one-offs. File name `YYYY-MM-DD <topic>.md`. Follow
the vault `AGENTS.md` for the folder. No H1; the filename is the title.

If a project master already exists, use it. If unsure, check the project folder, then the events folder. Never create a
new master file without asking.

Frontmatter, only on a new file:

```yaml
---
tags:
  - <project>
  - <team>
docs:
  - <url to the external master>
---
```

Tags are a dash-list. Omit `docs:` when there is no external master. Do not invent `date:`, `attendees:`, or `source:`.
Do not rename an existing `docs:` key after the host. Do not rewrite frontmatter on an existing master file.

If the file already has a contacts block (`## Key-User`, `## Teilnehmer`, or `## Contacts`), add new named stakeholders
there, one line per person, email inline when known. Do not add a contacts block to a file that does not have one. Do
not repeat those names inside the meeting body.
