# Runtimes and Infrastructure as Code pins

Reference for `deps-check` step 5. The classification rules stay in `SKILL.md`; this file covers where the pins
live and how to find the supported versions.

## Find the pins

Cloud runtimes are set in configuration, so no package manager lists them. Search by value and by key. Each search
misses pins that the other finds:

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

- **Terraform, OpenTofu, Terragrunt** — `runtime` and `compatible_runtimes` on Lambda functions and layers, `runtime`
  on
  Cloud Functions, `application_stack` on Azure apps, `image` and `image_uri`, `engine_version` on databases and caches,
  and Kubernetes cluster versions. Follow variables and locals to their defaults and to `*.tfvars`. Each environment can
  set its own value.
- **CloudFormation, SAM, Serverless Framework** — `Runtime:` or `runtime:`, including `Globals` and `provider`
  defaults
  that functions inherit.
- **CDK, Pulumi, SST** — runtime values in code, such as `Runtime.NODEJS_22_X`. A newer value can need a newer library
  version first.
- **Platform files** — `app.yaml`, `fly.toml`, `netlify.toml`, `vercel.json`, `wrangler.toml` or `wrangler.jsonc`
  (`compatibility_date`), Bicep files, and deploy commands in recipes and CI (`--runtime`).
- **Lambda layers** — a layer ARN ends in a version number. A lookup needs credentials for the account, so list it
  under
  action items and check that the layer supports the target runtime.

If the value comes from a secret, remote state, or a variable with no default, report it as unresolved. Do not read
state or call the cloud account to find it.

## Find the supported versions

The provider's documentation decides what can be deployed. For AWS Lambda:

```bash
# Supported runtimes, then deprecated ones
curl -s https://docs.aws.amazon.com/lambda/latest/dg/lambda-runtimes.md | grep -E '^\|'
curl -s https://docs.aws.amazon.com/lambda/latest/dg/runtime-support-policy.md | grep -E '^\|'
```

The last three columns are the deprecation date, the date AWS blocks function creation, and the date AWS blocks function
updates. Report all three. A container-image function gets patches only when its image is rebuilt and deployed, so check
its Dockerfile.

For other products, use the provider's version page. [endoflife.date](https://endoflife.date) gives language and engine
dates in one format:

```bash
curl -s https://endoflife.date/api/v1/products/          # find the product name: nodejs, amazon-rds-postgresql, ...
curl -s "https://endoflife.date/api/v1/products/<product>/" \
  | jq -c '.result.labels, (.result.releases[] | {name, isLts, eoasFrom, eolFrom, latest: .latest.name})'
```

It can lag behind the provider, so a version missing there can still be available. Read `labels` before you use a date,
because the fields differ per product. For `aws-lambda`, `eoasFrom` is the deprecation date and `eolFrom` is the date
AWS blocks updates. A deprecated runtime can therefore still show `isEol: false`.

## Group pins by runtime

The same runtime is often pinned in many places, and a bump in one place alone makes tests and production run different
versions. Collect every pin of a runtime into one group, then apply the group rules in `SKILL.md`:

- Local and CI: `mise.toml`, `.node-version`, `.nvmrc`, `.python-version`, `engines`, `devEngines`, `requires-python`,
  the `go` directive, and setup actions.
- Build: Dockerfile base images, bundler targets (`node22` in esbuild), and tsconfig `target` and `lib`.
- Deploy: every function, layer, and app found above.
- Types: `@types/node` follows the Node major that is deployed. A higher major is not an update, so report it with the
  runtime group.
