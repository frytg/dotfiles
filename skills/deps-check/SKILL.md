---
name: deps-check
description: Checks for outdated dependencies in a project using its configured package manager (bun, npm, cargo, go, pip, bundler), plus GitHub Actions refs, Terraform provider and module pins, container images in Dockerfiles, Compose files, and Kubernetes manifests, and runtimes set in deployment files (AWS Lambda, Cloud Functions, managed databases); respects the repo's configured release cooldown (minimumReleaseAge and equivalents) and fetches upstream release notes to flag breaking changes. Read-only. Use when the user asks to "check for updates", "look for outdated packages", "audit dependencies", "deps check", "check the Dockerfile base image", "is our Lambda runtime deprecated?", or review upgrade impact. Not for applying updates (use deps-auto).
license: MIT
metadata:
  author: frytg
  created-by-agent: pi
  category: engineering
updated: 2026-12-12
---

# Check Dependencies

Detect the project's package manager, list outdated dependencies, and surface breaking changes from upstream release notes. A lockfile is only part of the picture. GitHub Actions refs, Terraform pins, container images, and the runtimes set in deployment files are dependencies too, and a repo can have them with no lockfile at all. Run steps 4 and 5 for every repo, whatever step 1 finds.

This skill only reports. The `deps-auto` skill runs it, then applies the safe part of the report.

## 1. Detect the package manager

Walk the project root for the first matching lockfile or manifest. Stop at the first hit.

| File                                   | Manager    | Outdated command      |
| -------------------------------------- | ---------- | --------------------- |
| `bun.lock` / `bun.lockb`               | bun        | `bun outdated`        |
| `package-lock.json`                    | npm        | `npm outdated`        |
| `Cargo.lock`                           | cargo      | `cargo outdated`      |
| `go.sum`                               | go modules | `go list -u -m all`   |
| `pyproject.toml` / `requirements*.txt` | pip        | `pip list --outdated` |
| `Gemfile.lock`                         | bundler    | `bundle outdated`     |

When both `bun.lock*` and `package-lock.json` are present, prefer bun. Only ask the user when the signal is truly ambiguous.

`cargo outdated` requires `cargo install cargo-outdated` once.

## 2. List outdated dependencies

Run the matched command from the project root. Capture full output, then parse for: package name, current version, wanted version, latest version.

### bun

```bash
bun outdated
```

### npm

```bash
npm outdated
```

### cargo

```bash
cargo install cargo-outdated   # one-time
cargo outdated
```

### go

```bash
go list -u -m all
```

### pip

```bash
pip list --outdated
```

### bundler

```bash
bundle outdated
```

### Terraform providers (no lockfile manager — pin comparison)

If the repo has `*.tf` files with `required_providers` version pins (common in infra/homelab repos with no package manager at all), compare each pin against the registry:

```bash
curl -s "https://registry.terraform.io/v1/providers/{namespace}/{name}/versions" \
  | tr '{' '\n' | grep -oE '"version":"[0-9]+\.[0-9]+\.[0-9]+"' | cut -d'"' -f4 | sort -V | tail -1
```

Pins are usually exact (`version = "2.81.0"`), so any newer release is an update. Same-major newer → patch/minor bucket; different major (or a 0.x provider minor flagged as breaking in its changelog — 0.x providers don't guarantee semver) → major bucket with a changelog link. The `.terraform.lock.hcl` mirrors the pins; report against the pin, not the lockfile. Check `*.tofu` files the same way. They resolve against the OpenTofu registry, so confirm there that the version exists.

Two more pins live in the same files:

- **Modules** — a `module` block with a registry `source` and a `version`. A Git source pins with `?ref=<tag>`; compare it with the repo's tags.

  ```bash
  curl -s "https://registry.terraform.io/v1/modules/{namespace}/{name}/{provider}/versions" \
    | jq -r '.modules[0].versions[].version' | grep -E '^[0-9]+\.[0-9]+\.[0-9]+$' | sort -V | tail -1
  ```

- **The CLI** — `required_version`, `.terraform-version`, `.opentofu-version`, the mise pin, and the version in CI. They must agree. Report a mismatch.

## 3. Apply the release cooldown

A version that is newer than the repo's cooldown is not an update yet. Freshly published releases are the main vector for supply-chain attacks, so the cooldown filters every candidate before any other step.

### Resolve the cooldown

Read each setting that exists in the repo. Each one uses a different unit, so convert all values to a duration before you compare them:

- bun: `bunfig.toml` → `[install] minimumReleaseAge` — **seconds** (`259200` = 3 days).
- npm: `.npmrc` → `min-release-age` — **days**.
- pip: `--uploaded-prior-to` in `pip.conf` or the install recipe — a timestamp or a duration.
- mise: `mise.toml` `[settings]` → `minimum_release_age` — a duration (`3d`). Applies to the tools mise pins.
- Renovate: `renovate.json5` / `renovate.json` → `minimumReleaseAge` — a duration (`3 days`). Package rules can override it per manager.
- Dependabot: `.github/dependabot.yml` → `cooldown.default-days` and the per-semver keys — **days**.

Rules:

1. Each ecosystem uses its own setting.
2. An ecosystem without a setting (GitHub Actions, Terraform providers and modules, container images, cargo, go) uses the strictest value configured anywhere in the repo.
3. A repo with no setting at all uses **3 days**.
4. An explicit cooldown in the user's request or the automation prompt overrides all of the above.

### Check each candidate

Get the publish time of every candidate version:

```bash
# npm registry (bun, npm)
curl -s "https://registry.npmjs.org/<name>" | jq -r '.time["<version>"]'
# PyPI
curl -s "https://pypi.org/pypi/<name>/<version>/json" | jq -r '.urls[0].upload_time_iso_8601'
# crates.io
curl -s -A "deps-check" "https://crates.io/api/v1/crates/<name>/<version>" | jq -r '.version.created_at'
# Go module proxy
curl -s "https://proxy.golang.org/<module>/@v/<version>.info" | jq -r '.Time'
# GitHub release (Actions, Terraform providers, anything released on GitHub)
gh api "repos/{owner}/{repo}/releases/tags/<tag>" --jq '.published_at'
# Terraform module
curl -s "https://registry.terraform.io/v1/modules/{namespace}/{name}/{provider}/<version>" | jq -r '.published_at'
# Container image (the field is often zeroed by reproducible builds)
crane config "<image>:<tag>" | jq -r '.created'
```

- A base image tag can be rebuilt after its first release, so `created` can be newer than the version inside it. Use `created` anyway: the cooldown applies to the image you pull, not to the language release.
- Managed runtimes and engines (step 5) have no artifact to check, so the cooldown does not apply. The provider's list of supported versions decides.

- Pick the **newest version that is older than the cooldown**, not the newest version. The result can be a lower version than `latest`.
- A version with an unknown or zeroed publish time counts as too new. Do not guess.
- A newer version that is still in cooldown goes in the report with the date it becomes eligible.

## 4. Find breaking changes

Group the eligible updates into two buckets: **patch/minor** and **major**. Only majors need release-note research. A minor bump of a `0.x` package goes in the major bucket, because semver does not promise compatibility below `1.0`.

### GitHub Actions

For every `uses: owner/repo@ref` in `.github/workflows/*.yml` (or `.yaml`):

1. Resolve `ref`. If it's a major-version tag (e.g. `@v4`), the next breaking change is the next major (e.g. `@v5`). If it's a SHA, resolve to the matching tag first:

   ```bash
   gh api "repos/{owner}/{repo}/git/refs/tags"
   ```

2. Fetch the next major's release notes:

   ```bash
   gh release view v5 --repo actions/checkout
   # or list recent releases
   gh api "repos/actions/checkout/releases?per_page=10"
   ```

3. For public repos, the raw API works without auth, but is rate-limited to 60 requests/hour/IP. Use `gh` with auth (`gh auth status`) for higher limits:

   ```bash
   curl -s https://api.github.com/repos/{owner}/{repo}/releases/latest
   ```

4. Read the body for `BREAKING`, `Breaking`, `⚠️`, or migration notes. Note API/signature changes, default-behavior changes, and required Node/runtime bumps.

### Other dependencies

For each package with a major version bump, locate the source repo. Sources in order of reliability:

1. The package's GitHub repo (check `package.json` → `repository`, or `cargo`/`go`/`pip` metadata).
2. The registry page itself (e.g. `https://www.npmjs.com/package/<name>` links to the repo).
3. The changelog file in the repo (`CHANGELOG.md`, `CHANGES.md`, `Releases`).

Fetch the release notes:

```bash
# Recent releases for a GitHub repo
gh release list --repo {owner}/{repo} --limit 20

# A specific tag
gh release view v2.0.0 --repo {owner}/{repo}

# Atom feed (no auth, works for public repos)
curl -sL https://github.com/{owner}/{repo}/releases.atom | head -200

# Changelog file
curl -sL https://raw.githubusercontent.com/{owner}/{repo}/main/CHANGELOG.md
```

Scan for `BREAKING`, `Breaking`, `⚠️`, `Migration`, `Removed`, renamed exports, default flips, and minimum runtime/peer bumps. Skip the raw changelog if it's mostly patch entries — only the majors are interesting.

## 5. Check container images and deployed runtimes

### Dockerfiles

Find every Dockerfile and Containerfile, then list the lines that can pull an image:

```bash
rg --files --hidden -g '!.git' -g '!node_modules' -g '!.terraform' \
  -g '*[Dd]ockerfile*' -g '*[Cc]ontainerfile*' .
rg -n --hidden -i -g '!node_modules' -g '*[Dd]ockerfile*' -g '*[Cc]ontainerfile*' \
  -e '^\s*(FROM|ARG)\s' -e '^#\s*syntax=' -e '\bfrom=' .
```

- **What counts as an image** — `FROM`, `COPY --from=`, `RUN --mount=...,from=`, and `# syntax=`. Skip `scratch`, names set by an earlier `AS <stage>`, and numeric stage indexes.
- **`ARG` versions** — in `FROM node:${NODE_VERSION}-alpine`, the pin is the `ARG` default. Resolve it, and report the `ARG` line as the place to edit. Search CI, recipes, Compose, and Terraform for the same build argument. An override there is the real pin. If the `ARG` has no default and no override, report it as unresolved.
- **Tag shape** — keep the variant. `24.1.0-alpine3.22` is compared with newer `24.x.y-alpine3.22` tags. A new OS release (`alpine3.23`, `bookworm` → `trixie`) goes in the **major** bucket, because it changes libc, OpenSSL, and the system packages. Some images put the runtime in the image name (`distroless/nodejs24-debian12`), so also check for a newer image name.
- **Major-only tags** — `node:24-alpine` already follows its major. Report only a newer major, and list the tag under action items as not reproducible.
- **Tag and digest** — in `node:24.1.0@sha256:...`, the tag is the version and the digest is the content. Compare the tag, then get the new digest with `crane digest <image>:<new-tag>`. Without `--platform`, this returns the index digest for a multi-arch image. If the current tag now has a different digest, report it as a rebuild. A digest with no tag has no version to compare, so list it under action items.
- **Tools installed in the image** — read the `RUN` lines and version `ARG`s for pinned tools (`npm install -g <tool>@<version>`, release download URLs). Compare them like any other dependency, and check that the repo's own pin (`mise.toml`, `packageManager`) matches. Report unpinned downloads under action items.

Use the `crane ls` rules from the Kubernetes section below. In Compose files (`compose*.y*ml`, `docker-compose*.y*ml`), dev containers, and CI files (`container:`, `services:`), check each `image:` by the same tag rules. A new major of a database image needs a data migration, so treat it like a managed engine below.

### Deployment and Infrastructure as Code files

Cloud runtimes are set in configuration, so no package manager lists them. Search by value and by key. Each search misses pins that the other finds:

```bash
# Runtime identifiers: nodejs22.x, python3.13, java21, provided.al2023, Runtime.NODEJS_22_X
rg -n --hidden -g '!.git' -g '!node_modules' -g '!.terraform' \
  -e '\b(nodejs|python|java|dotnet|ruby|go|php)[0-9]+(\.[0-9x]+)*(\.al20[0-9]+|\.al2)?\b' \
  -e '\bprovided(\.al[0-9]+)?["'"'"']?\s*$' -e '\bRuntime\.[A-Z]+[A-Z0-9_]*\b' .
# Version keys
rg -n --hidden -i -g '!.git' -g '!node_modules' -g '!.terraform' \
  -g '*.{tf,tofu,hcl,tfvars,yaml,yml,json,toml,ts,bicep}' \
  -e '\b(runtime|compatible_?runtimes|[a-z]+_version|linux_?fx_?version|engine_?version|image(_uri)?)"?\s*[:=]' .
```

The searches match more than pins. Read each hit and drop the rest. Typical pins:

- **Terraform, OpenTofu, Terragrunt** — `runtime` and `compatible_runtimes` on Lambda functions and layers, `runtime` on Cloud Functions, `application_stack` on Azure apps, `image` and `image_uri`, `engine_version` on databases and caches, and Kubernetes cluster versions. Follow variables and locals to their defaults and to `*.tfvars`. Each environment can set its own value.
- **CloudFormation, SAM, Serverless Framework** — `Runtime:` or `runtime:`, including `Globals` and `provider` defaults that functions inherit.
- **CDK, Pulumi, SST** — runtime values in code, such as `Runtime.NODEJS_22_X`. A newer value can need a newer library version first.
- **Platform files** — `app.yaml`, `fly.toml`, `netlify.toml`, `vercel.json`, `wrangler.toml` or `wrangler.jsonc` (`compatibility_date`), Bicep files, and deploy commands in recipes and CI (`--runtime`).
- **Lambda layers** — a layer ARN ends in a version number. A lookup needs credentials for the account, so list it under action items and check that the layer supports the target runtime.

If the value comes from a secret, remote state, or a variable with no default, report it as unresolved. Do not read state or call the cloud account to find it.

**Find the supported versions.** The provider's documentation decides what can be deployed. For AWS Lambda:

```bash
# Supported runtimes, then deprecated ones
curl -s https://docs.aws.amazon.com/lambda/latest/dg/lambda-runtimes.md | grep -E '^\|'
curl -s https://docs.aws.amazon.com/lambda/latest/dg/runtime-support-policy.md | grep -E '^\|'
```

The last three columns are the deprecation date, the date AWS blocks function creation, and the date AWS blocks function updates. Report all three. AWS patches a managed runtime within its identifier, so only a new identifier is an update. A container-image function gets patches only when its image is rebuilt and deployed, so check its Dockerfile.

For other products, use the provider's version page. [endoflife.date](https://endoflife.date) gives language and engine dates in one format:

```bash
curl -s https://endoflife.date/api/v1/products/          # find the product name: nodejs, amazon-rds-postgresql, ...
curl -s "https://endoflife.date/api/v1/products/<product>/" \
  | jq -c '.result.labels, (.result.releases[] | {name, isLts, eoasFrom, eolFrom, latest: .latest.name})'
```

It can lag behind the provider, so a version missing there can still be available. Read `labels` before you use a date, because the fields differ per product. For `aws-lambda`, `eoasFrom` is the deprecation date and `eolFrom` is the date AWS blocks updates. A deprecated runtime can therefore still show `isEol: false`.

**Classify.** Every new runtime identifier, database engine version, or cluster version goes in the **major** bucket, including engine minors, because applying it can restart or migrate a live service. A version that is deprecated, or will be within 6 months, is also an action item with its dates. Check that the pinned Terraform provider or IaC library accepts the new value. If it does not, list that update as a prerequisite.

### Group pins by runtime

The same runtime is often pinned in many places, and a bump in one place alone makes tests and production run different versions. Collect every pin of a runtime into one group:

- Local and CI: `mise.toml`, `.node-version`, `.nvmrc`, `.python-version`, `engines`, `devEngines`, `requires-python`, the `go` directive, and setup actions.
- Build: Dockerfile base images, bundler targets (`node22` in esbuild), and tsconfig `target` and `lib`.
- Deploy: every function, layer, and app found above.
- Types: `@types/node` follows the Node major that is deployed. A higher major is not an update, so report it with the runtime group.

Then:

1. Report any mismatch, such as tests on Node 24 and a function on `nodejs22.x`, as an action item. A range like `>=22` is a minimum, not a mismatch.
2. Propose one target for the group: the newest major that **every** deploy target supports. Use LTS releases only, where the language has them. Name the target that limits the choice.
3. If targets run different majors on purpose (for example, separate services in a monorepo), keep one group per service.

### Kubernetes manifests

If the repo contains Kubernetes workload manifests (files with `kind: Deployment`, `StatefulSet`, `DaemonSet`, `Job`, `CronJob`, or `Pod`), every pinned `image:` tag is a dependency. Find them:

```bash
rg -l --type yaml -e '^kind: (Deployment|StatefulSet|DaemonSet|Job|CronJob|Pod)\b' .
```

**If the `k8s-images` skill is available, delegate to it** — it owns the full flow: extracting images (multi-doc safe, `yq`), classifying floating/templated/digest-pinned tags, `crane ls` lookups bounded by the pinned major, the per-image confirmation, and the YAML edits. Never duplicate that logic inline.

Without the skill, do the read-only minimum yourself:

1. Extract images per manifest (containers + initContainers, CronJob via `.spec.jobTemplate...`), dedupe.
2. Skip templated (`{{`, `${`), digest-pinned (`@sha256:`), and floating tags (`latest`, `main`, `stable`, dated).
3. `crane ls <repo>` per image, pick the highest tag matching the pinned shape within the same major; different-major latest goes in the **major** bucket with a release-notes link.
4. Report — don't edit. Same rule as lockfiles: the user approves every bump.

Registry notes:

- Bare names default to Docker Hub (`nginx` → `docker.io/library/nginx`).
- Private registries need ambient credentials; a failed lookup is a registry error in the report, not a bug.
- `crane ls` is slow; call it once per repo, not per file. Don't wrap it in `timeout` on macOS — the binary doesn't exist there and every call silently fails.

## 6. Find the repo's checks

`deps-auto` verifies every update with the repo's own checks, and a toolchain bump can change what those checks report. Read them from the `justfile`, including files it imports (`just/*.just`):

```bash
just --summary                 # recipe names
just --show <recipe>           # the commands a recipe runs
```

Map the recipes by their usual names. Most repos run the oxc toolchain behind them, but the recipe name is the contract, not the tool:

- `typecheck` — type check, usually `bun check` or `tsc --noEmit`.
- `lint` — linter, usually `oxlint`.
- `format-check` — formatter in check mode, usually `oxfmt --check`. `format` writes the fixes.
- `test` — the test suite.
- `pre-push` — runs what CI runs. Prefer it when it exists.

Without a `justfile`, read the checks from the CI workflow, then `AGENTS.md` or `README.md`. Do not invent a command. Report a repo with no checks at all as an action item.

Then compare the report with the recipe bodies:

- An update to a tool that a check recipe calls (`oxlint`, `oxfmt`, `typescript`, a test runner) goes in the report as a **toolchain** update. It can add new lint findings, reformat files, or tighten types without any code change.
- A config `$schema` that points into `node_modules` follows the installed version. A `$schema` URL with a version in it needs the same bump as the tool; list it next to the tool.

## 7. Report

Produce a tight summary, not a raw dump. Open with the cooldown in effect and where it came from (for example `3 days, bunfig.toml`), and the checks found in step 6 (for example `checks: just pre-push`).

Always present every proposed update and action item as **one continuous numbered list** across sections (`1.`, `2.`, `3.`, ... — never restart at `1.` in a later section) so the user can easily comment on, approve, or deny items by number (for example "approve 1-3, skip 4, explain 6"). Keep non-actionable context (**In cooldown**, registry errors, already-latest summary) as plain bullets or a single line.

- **Patch & minor** — one numbered item per package, no commentary.
- **Toolchain** — one numbered item per update to a tool that a check recipe calls, with the recipe that calls it.
- **Major & breaking** — one numbered item per package with: current → next, a one-line breaking-change summary, and a link to the release notes. Includes container images whose upstream major differs from the pinned one.
- **Runtimes** — one numbered item per runtime group: current → target, every file and line that pins it, the deploy target that limits the choice, deprecation dates with their source, and prerequisites. List managed engines and cluster versions here too, one numbered item each. List each version here only, not under **Major & breaking** as well.
- **Container images** — one numbered item per out-of-date pinned tag (file and line, container or build stage, current → latest) and per floating tag that should be pinned. List registry errors as plain bullets; already-latest images get one line, not a list.
- **Action items** — one numbered item per decision needed: deprecated runtimes with their dates (earliest first), runtime mismatches, unresolved pins, peer-dep conflict, deprecated transitive, security advisory, rolling tags to pin.
- **In cooldown** — plain bullets (not yet eligible): name, version, and the date it becomes eligible.

Keep the report scannable. Don't paste the full `outdated` output.

## Safety

- Never run `update` / `upgrade` / `install` as part of this skill. The user decides what to bump, or runs `deps-auto` to apply the safe updates.
- Never edit lockfiles, `package.json` versions, Dockerfiles, or deployment files. Reporting is the only job.
- Never deploy or mutate live state: no `terraform apply`/`init -upgrade`, no `kubectl apply`, no `sam`/`cdk`/`serverless` deploy, no cluster or host changes. Infra deps (providers, images, runtimes) are reported like any other dependency.
- Read pins from files only. Do not call the cloud account, and do not decrypt `*.sops.*` files or print secret values from `*.tfvars`.
- For private registries, `npm outdated` may still work, but `gh` release lookups need an authenticated user.
