---
name: tangled
description: Retrieve content from tangled.org, a federated git platform built on AT Protocol. Use when the user shares a tangled.org URL or asks to fetch/read/inspect content from any Tangled knot. Public repos read without auth — files come over plain HTTP at /raw/{ref}/{path} or the knot's XRPC; issues, PRs, comments, and labels are `org.tangled.*` records on the repo's own account on its knot, read through the Bobbin API at api.tangled.org.
license: MIT
metadata:
  author: frytg
  created-by-agent: pi
  category: engineering
updated: 2026-12-14
---

# Tangled

[Tangled](https://tangled.org) is a federated git forge built on AT Protocol. Git data lives on knots. Since the
[forge release](https://tangled.org/blog/forge/) (October 2026), issues, pull requests, comments, reactions and labels
live on the knot too, next to the code, as records in the **repository's own account**. They no longer live on the
author's PDS. Read them through [Bobbin](https://tangled.org/docs/api/bobbin/), Tangled's read-only XRPC API at
`https://api.tangled.org`. Every read in this skill is unauthenticated.

The reference docs are also served as Markdown: append `.md` to a docs path, for example
`https://tangled.org/docs/reference/records.md`, `/docs/reference/identifiers.md`, `/docs/api/bobbin.md`,
`/docs/api/knot.md`.

## Data model in one pass

- **Repository DID.** Every repo has its own `did:plc`, separate from the owner's. Its DID document names the knot as
  both `#atproto_pds` (bare origin, e.g. `https://knot.example.com`) and `#tangled_knot` (which may carry a
  `/repo/<id>` path suffix), so the knot acts as the repo's PDS. The repo DID never changes, even on rename or
  transfer.
- **Repo account records** (on the knot, URI starts with the repo DID): `org.tangled.repo.manifest/self` (metadata and
  `declaration: {owner, name}`), `org.tangled.track.ticket` (issues and PRs), `org.tangled.review.patch` (PR
  revisions), `org.tangled.feed.comment`, `org.tangled.feed.reaction`, `org.tangled.label.definition`,
  `org.tangled.git.refs/self`.
- **User PDS records** (URI starts with the person's DID): `org.tangled.repo.declaration/<slug>` (the owner's half of
  the name claim, `{repo: <repoDid>}`), `org.tangled.actor.profile/self`, stars, follows, vouches, SSH keys, strings,
  and `org.tangled.graph.attestation` (proof that a knot-written record is really theirs).
- **Two-sided name claims.** A repository resolves under `{owner}/{slug}` only while `org.tangled.repo.declaration/<slug>`
  on the owner's PDS and `org.tangled.repo.manifest/self` on the repo account agree. After renames, stale
  `org.tangled.repo.declaration` records can remain on the owner's PDS pointing to the same repo DID; always trust the
  manifest's `declaration.{owner, name}` for the canonical URL.
- **Who wrote it.** A record on the repo account was written by the knot, so the URI authority is the repo, not the
  author. The author is in `x-tngl-editor` (raw record) or `author` / `editor` (Bobbin views).
- **Issues and PRs are one collection.** A ticket with `targetBranch` set is a pull request. State is in the ticket:
  `open`, `closed`, or `completed` (merged).
- **Legacy records.** Old `sh.tangled.*` records (`sh.tangled.repo`, `sh.tangled.repo.issue`, `sh.tangled.feed.comment`,
  ...) still sit on users' PDSes, but they are frozen pre-migration copies. Never resolve or list repositories from
  `sh.tangled.repo`, and don't read issues or comments from `sh.tangled.*`.

## URL anatomy

URLs on tangled.org come in two forms:

- **Name form:** `https://tangled.org/{owner}/{repo}/...`, where `{owner}` is a handle or account DID.
- **Repo-DID form:** `https://tangled.org/{repo-did}` and `https://tangled.org/{repo-did}/...`, which 307-redirect to
  the canonical `/{owner}/{repo}/...` path.

Common routes (replace `/{owner}/{repo}` with `/{repo-did}` for the DID form):

- `/{owner}/{repo}`: repo landing.
- `/{owner}/{repo}/tree/{ref}/{path...}`: directory view.
- `/{owner}/{repo}/blob/{ref}/{path...}`: file view. Supports `#L{n}` and `#L{n}-L{m}` line anchors.
- `/{owner}/{repo}/raw/{ref}/{path...}`: raw file. Redirects to Bobbin, so always use `curl -L`.
- `/{owner}/{repo}/issues/{key}` and `/{owner}/{repo}/pulls/{key}`: one ticket. `/issues/{key}` redirects to
  `/pulls/{key}/latest` when the ticket is a PR, and the reverse.
- `/{owner}/{repo}/issues`, `/pulls`, `/pulls/new`, `/branches`, `/commits/{ref}`: list and action pages.

`{key}` is the ticket's **record key**. Tickets migrated from the old appview kept small numeric keys (`1`, `2`, ...).
New tickets get a TID (`3lzq4w5qk2c2a`). Either way, the URL segment is the rkey, so look it up directly. Don't sort by
`createdAt` to map a number to a record.

## Resolve the owner and repo

Every API call below takes the **repo DID**, so resolve it first.

### Owner + name to repo DID

```bash
API=https://api.tangled.org/xrpc
OWNER=alice.example.com
NAME=proj

# 1. Handle to DID (any atproto resolver works; skip if the owner is already a DID)
OWNER_DID=$(curl -s "https://slingshot.microcosm.blue/xrpc/com.atproto.identity.resolveHandle?handle=$OWNER" \
	| jq -r .did)

# 2. Owner + name to repo: the manifest URI's authority is the repo DID, `knot` is its host
REPO=$(curl -s "$API/org.tangled.repo.getRepoByName?owner=$OWNER_DID&name=$NAME")
REPO_DID=$(echo "$REPO" | jq -r '.uri | split("/")[2]')
KNOT=$(echo "$REPO" | jq -r .knot)
```

`getRepoByName` also returns `defaultBranch` and the manifest in `value` (description, topics, spindle DID, fork
source).

### Repo DID to canonical owner, name, and web URL

Use this when you start from a repo-DID URL (`https://tangled.org/did:plc:repoxyz`) or a DID-form git remote
(`git@tangled.org:did:plc:repoxyz`):

```bash
API=https://api.tangled.org/xrpc
REPO_DID=did:plc:repoxyz

REPO=$(curl -s "$API/org.tangled.repo.getRepoByRepoDid?repoDid=$REPO_DID")
OWNER_DID=$(echo "$REPO" | jq -r .value.declaration.owner)
NAME=$(echo "$REPO" | jq -r .value.declaration.name)
KNOT=$(echo "$REPO" | jq -r .knot)
OWNER_HANDLE=$(curl -s "https://plc.directory/$OWNER_DID" \
	| jq -r '.alsoKnownAs[0] | sub("^at://"; "")')

# Canonical web URL: https://tangled.org/$OWNER_HANDLE/$NAME
```

Never derive the canonical web URL from legacy `sh.tangled.repo` records, from an unverified
`org.tangled.repo.declaration` slug, or from a knot's `git push` hook banner: stale declarations from earlier renames
can still point at the same repo DID and produce 404 URLs.

### List an owner's repositories

```bash
curl -s "$API/org.tangled.repo.listRepos?subject=$OWNER_DID&limit=50"
```

`listRepos` returns only active repositories where `org.tangled.repo.declaration` and `org.tangled.repo.manifest/self`
agree. Each item's `uri` holds the repo DID and `value.declaration.name` holds the active name. List items may omit
`knot`, so fetch `getRepoByRepoDid` or the repo's PLC document when you need the knot host.

## Read issues and pull requests

```bash
# One ticket (issue or PR) with author handle, repo summary, labels, assignees
curl -s "$API/org.tangled.track.getTicketView?uri=at://$REPO_DID/org.tangled.track.ticket/$KEY"

# List issues / PRs, newest first by default
curl -s "$API/org.tangled.repo.listIssues?subject=$REPO_DID&state=open&limit=50"
curl -s "$API/org.tangled.repo.listPulls?subject=$REPO_DID&status=open&limit=50"

# Comments on a ticket, oldest first
curl -s "$API/org.tangled.feed.listComments?subject=at://$REPO_DID/org.tangled.track.ticket/$KEY&order=asc&limit=100"

# Counts
curl -s "$API/org.tangled.repo.countIssues?subject=$REPO_DID&state=open"
```

Notes on the responses:

- `getTicketView` returns `title.text`, `body.text`, `state`, `author.handle`, `tangledLabels`, `assignees`,
  `createdAt`, and `targetBranch` for PRs. The `author` is whoever opened the ticket, not whoever last edited or
  closed it.
- List items carry `author` (DID), `state`, `commentCount`, and the raw record in `value`. Title and body are
  `value.title.text` and `value.body.text`.
- `listIssues` filters `state` by `open` or `closed`. `listPulls` filters `status` by `open`, `closed`, or `merged`.
  Both accept `author` (a DID) and `order` (`asc` or `desc`).
- Comments carry `editor` (author DID), `body.text`, `createdAt`, and an optional `replyTo`.
- Paginate with the returned `cursor` until it is absent. `limit` goes up to 1000. `total` gives the full count.
- Label definitions: `org.tangled.label.listDefinitions?subject=$REPO_DID`.
- PR revisions are `org.tangled.review.patch` records (`{ticket, base, head, source}` commit IDs), one per
  resubmission. For the diff itself, read the PR page or fetch the branch with git.

Search across tickets: `org.tangled.search.query?repo=$REPO_DID&kind=issue&q=<text>` (`kind` is `issue` or `pull`).

### Fallback: the knot as PDS

When Bobbin is down or lagging (it rebuilds its index from scratch on restart), read the records straight from the
knot. It answers the standard `com.atproto.repo.*` methods for the repo account.

Without Bobbin, `getRepoByName` is not available, so find the repo DID and knot from the source records. The owner's
PDS holds `org.tangled.repo.declaration/<slug>` (slug is the lowercased repo name), and the repo DID's PLC document
names the knot:

```bash
# Owner DID (from "Resolve the owner and repo") to owner PDS
OWNER_PDS=$(curl -s "https://plc.directory/$OWNER_DID" \
	| jq -r '.service[] | select(.id=="#atproto_pds") | .serviceEndpoint')

# Declaration record to repo DID (never read legacy sh.tangled.repo)
SLUG=$(echo "$NAME" | tr '[:upper:]' '[:lower:]')
REPO_DID=$(curl -s "$OWNER_PDS/xrpc/com.atproto.repo.getRecord?repo=$OWNER_DID&collection=org.tangled.repo.declaration&rkey=$SLUG" \
	| jq -r .value.repo)

# Repo DID's PLC document to bare knot host (#atproto_pds is the origin; #tangled_knot may carry a /repo/<id> path)
KNOT=$(curl -s "https://plc.directory/$REPO_DID" \
	| jq -r '([.service[] | select(.id=="#atproto_pds") | .serviceEndpoint][0] // [.service[] | select(.id=="#tangled_knot") | .serviceEndpoint][0]) | sub("^https?://"; "") | split("/")[0]')
```

Then read the records (including `org.tangled.repo.manifest/self` to verify the canonical owner and name, or to resolve
a repo DID back to `{owner}/{name}` without Bobbin):

```bash
curl -s "https://$KNOT/xrpc/com.atproto.repo.getRecord?repo=$REPO_DID&collection=org.tangled.repo.manifest&rkey=self"
curl -s "https://$KNOT/xrpc/com.atproto.repo.getRecord?repo=$REPO_DID&collection=org.tangled.track.ticket&rkey=$KEY"
curl -s "https://$KNOT/xrpc/com.atproto.repo.listRecords?repo=$REPO_DID&collection=org.tangled.feed.comment&limit=100"
curl -s "https://$KNOT/xrpc/com.atproto.repo.describeRepo?repo=$REPO_DID"   # lists the collections
```

To list an owner's repos without Bobbin, list `org.tangled.repo.declaration` on `$OWNER_PDS` (never `sh.tangled.repo`),
then keep only slugs whose target repo's `org.tangled.repo.manifest/self` matches `declaration.owner == $OWNER_DID` and
lowercased `declaration.name == <slug>`.

Raw records have no derived fields: no `commentCount`, no author handle, and comments come unfiltered, so match
`value.subject.uri` against the ticket URI yourself. If Bobbin is up but returns no `knot` for the repo, use the
PLC lookup above for `KNOT`.

`atproto.md` also reads these records (`https://atproto.md/at://$REPO_DID/org.tangled.track.ticket/$KEY`), because it
follows the repo DID to the knot. Prefer Bobbin for anything that needs joins or filters.

## Read files

```bash
# Raw file: tangled.org redirects to Bobbin, so -L is required
curl -sL "https://tangled.org/$OWNER/$NAME/raw/main/README.md"

# Straight from the knot: file, directory listing, commits
curl -s "https://$KNOT/xrpc/org.tangled.git.getBlob?repo=$REPO_DID&ref=main&path=README.md"
curl -s "https://$KNOT/xrpc/org.tangled.git.getTree?repo=$REPO_DID&ref=main&path=src"
curl -s "https://$KNOT/xrpc/org.tangled.git.listCommits?repo=$REPO_DID&ref=main&limit=10"
```

`ref` takes a branch, tag, or commit ID. `getBlob` and `getTree` default it to `HEAD`, but `listCommits` requires it
and returns `InvalidRequest` without it. `getTree` returns `entries` with name, mode, size, and
each entry's last commit. The knot also has `getBranch`, `listBranches`, `listTags`, `getDiff`, `getBlame`, and
`getArchive`. See `https://tangled.org/docs/api/knot.md`.

New repos use SHA-256 object IDs (64 hex characters). Repos migrated from the old Go knot keep SHA-1 (40). Don't assume
a fixed hash length.

## Git clone

Clone from the knot that hosts the repo. A knot serves each repo by owner and name, or by repo DID:

```bash
git clone git@tangled.org:alice.example.com/proj
git clone git@$KNOT:did:plc:repoxyz
git clone https://$KNOT/did:plc:repoxyz
```

- A trailing `.git` works on the name form but **not** on the DID form.
- The DID form survives renames. The name form follows the current slug.
- Self-hosted knots may listen for SSH on port 2222: `ssh://git@knot.example.com:2222/did:plc:repoxyz`.

For anything beyond a few files, clone and read the working copy instead of fetching raw URLs one at a time.

## Common workflows

**A file URL the user pastes:** if it is `/raw/`, fetch it with `curl -sL`. If it is `/blob/`, rewrite it to `/raw/`
and fetch.

**A repo-DID URL or DID-form git remote (`https://tangled.org/did:plc:...` or `git@tangled.org:did:plc:...`):**

1. Call `org.tangled.repo.getRepoByRepoDid?repoDid=$REPO_DID` (or read `org.tangled.repo.manifest/self` from the knot).
2. Resolve `value.declaration.owner` to a handle via `plc.directory/$OWNER_DID`.
3. Build the canonical URL as `https://tangled.org/$OWNER_HANDLE/$NAME` using `value.declaration.name`.

**An issue or PR URL the user pastes (`/issues/{key}` or `/pulls/{key}`):**

1. Parse `{owner}`, `{repo}`, and `{key}` — or `{repo-did}` and `{key}` when the URL uses the repo-DID form.
2. Resolve the repo DID (skip `getRepoByName` when the URL already contains `{repo-did}`; use `getRepoByRepoDid` if you
   need the canonical owner and name).
3. Call `getTicketView` with `at://$REPO_DID/org.tangled.track.ticket/$KEY`.
4. Call `listComments` on the same URI with `order=asc`.
5. Resolve comment authors' DIDs to handles: `curl -s https://plc.directory/$DID | jq -r '.alsoKnownAs[0]'` gives
   `at://<handle>`. The ticket view already includes the opener's handle.

**All open issues of a repo:** resolve the repo DID, then call `listIssues` with `state=open` and follow the cursor.

## Safety

- Raw content can change or vanish when the owner pushes, renames, or deletes. Re-fetch when the user needs the
  latest. Store the repo DID, not the name, if you keep a reference.
- Bobbin is an index, not the source of truth. A fresh write can take a moment to show up. When a record seems
  missing, check the knot directly before concluding it doesn't exist.
- A record on the repo account was written by the knot on someone's behalf. When authorship matters, check for the
  author's `org.tangled.graph.attestation` record on their own PDS.
- Prefer the APIs above to scraping the HTML pages. The web app is a Svelte front-end and its markup changes without
  notice.
