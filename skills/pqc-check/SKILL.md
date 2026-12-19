---
name: pqc-check
description: >-
  Audit a repository and its live endpoints for post-quantum cryptography (PQC) readiness across TLS/QUIC edge policies,
  runtimes, base images, app-layer crypto, SOPS/age secrets, SSH/SFTP, internal data-tier links, and external identity
  providers, then produce prioritized remediation steps. Read-only. Use when the user asks for a "PQC check",
  "post-quantum audit", "quantum readiness review", "check if this repo is post-quantum safe", or wants recommendations
  for ML-KEM / hybrid TLS migration. Not for general trust-boundary audits (use security-audit) or package bumps
  (use deps-check).
license: MIT
metadata:
  author: frytg
  created-by-agent: droid
  category: engineering
  updated: '2026-12-12'
---

# Post-quantum readiness check

A PQC check maps every cryptographic surface in a repository and its live edge endpoints, separates what is already hybrid-PQ or symmetric-safe from what relies on classical-only key exchange or signatures, and returns prioritized, compatibility-safe migration steps.

This skill is read-only. Do not edit source files, rotate keys, or run state-mutating IaC (`plan`/`apply`) during a check.

## When to use

- Auditing a repo, monorepo, or infrastructure folder for post-quantum (harvest-now, decrypt-later and active break) exposure.
- Checking whether cloud load balancers, runtimes, containers, SOPS secrets, or SFTP/SSH links negotiate hybrid PQ algorithms such as `X25519MLKEM768` or `mlkem768x25519-sha256`.
- Deciding how to tighten edge TLS policies without breaking legacy clients on shared load balancers.

## Not for

- General vulnerability hunting, auth flaws, or injection bugs. Use `security-audit`.
- Routine dependency version bumps. Use `deps-check`.

## Workflow

### 1. Ground current PQC standards

If standards, cloud defaults, or runtime capabilities may have changed recently, run a quick web search against authoritative sources (NIST, BSI, CISA/NSA CNSA 2.0, OpenSSL, cloud provider release notes) before assessing defaults. Never assume a provider's temporary default is pinned in IaC.

### 2. Inventory cryptographic surfaces in the repo

Inspect the repository across all seven layers. Skip layers that do not exist in the target repo and note them as absent.

1. **Edge & load balancer TLS / QUIC** — Check IaC (`*.tf`, `*.tofu`, Pulumi, Kubernetes `Ingress`/`Gateway`) for SSL policies, `post_quantum_key_exchange`, `min_tls_version`, cipher `profile`, and `quic_override`. Note when one target proxy or ingress shares a single SSL policy across modern apps and legacy clients.
2. **Runtimes & outbound TLS** — Check `mise.toml`, `.node-version`, `package.json`, `Dockerfile`s, and CI workflows for runtime versions (for example Node, Bun, Go, Rust, Python/OpenSSL) and HTTP clients (`undici`, `node:https`, `axios`, `reqwest`). Verify whether the pinned runtime negotiates `X25519MLKEM768` outbound by default.
3. **Container base images & OS crypto** — Check `Dockerfile` / `Containerfile` `FROM` tags (for example Debian Bookworm with OpenSSL 3.0 vs Debian Trixie+ with OpenSSL 3.5+, Alpine edge/3.22+) to see whether container workloads have OS-level ML-KEM support.
4. **Application-layer crypto, signatures & agility** — Inspect JWT signing (`HS256`/`HS512` vs `ES256`/`RS256`), symmetric encryption (`AES-256-GCM`, `AES-256-CBC` + HMAC), key derivation, code signing, and internal CAs. Symmetric `>= 256-bit` MAC/cipher paths resist Shor's algorithm (`>= 128-bit` classical security, `256-bit` preferred). Flag hardcoded algorithms that block swapping schemes, and recommend `ML-DSA` (FIPS 204) rather than new ECDSA P-256 or Ed25519 keys for new signing work.
5. **Secrets at rest (SOPS / age / KMS)** — Inspect `.sops.yaml`, `*.sops.*` recipient metadata, and `*.age` files.
   - **PQ-safe:** `age1pq1...`, `AGE-SECRET-KEY-PQ-1...`, `age1tagpq1...`, passphrase encryption (`age -p`), and `age-plugin-yubikey >= 0.6.0` hybrid keys (note: files/pubkeys are PQ-safe, though touch enforcement can be bypassed with physical YubiKey + PIN + quantum computer).
   - **Classical-only (flag for replacement):** `age1...` (no second `1`), `AGE-SECRET-KEY-1...`, `ssh-ed25519`, `ssh-rsa`, `age1tag1...`, `age1yubikey1...`, `age1se1...`, `age1tpm1...`, and PGP.
   - `age v1.3.0+` / `rage 0.13.0+` add PQ support; `age v1.4.0+` / `rage 0.13.0+` warn on legacy keys and default `age-keygen` to `age1pq1...`. Hybrid recipients only protect new/updated files once all classical recipients are removed, and re-encrypting does not protect ciphertext already committed to git unless secret values are also rotated.
6. **SSH, SFTP & internal data tier** — Check SSH/SFTP libraries (such as JS `ssh2`, `paramiko`, custom `sshd_config`), database TLS settings (Postgres/Cloud SQL `sslmode`), cache TLS (Redis/Valkey), and service-to-service links. Flag libraries whose kex list stops at `curve25519-sha256` or `ecdh-sha2-nistp*`.
7. **CI/CD, identity, SaaS & hardware vendors** — Check CI authentication (short-lived OIDC Workload Identity vs long-lived static service account keys), external OIDC/SAML/API endpoints (`IdP`, webhooks, payment/analytics APIs), and long-lived hardware or firmware dependencies whose vendors need a PQC roadmap.

### 3. Verify live endpoints and cloud state

Run read-only live checks across all public and secondary hosts when tools and cloud CLI access are available. If local tools are missing or cloud auth is expired, report the gap explicitly instead of guessing.

1. **Check local OpenSSL & OpenSSH support** — Run `openssl version` (need `3.5+` for `X25519MLKEM768`) and `ssh -Q kex | grep -E "mlkem|sntrup"` (`OpenSSH 10+` supports `mlkem768x25519-sha256` by default). Stop probing that layer and note the blocker if the local binary lacks PQ support.
2. **Probe live TCP & QUIC endpoints** — For every primary and secondary domain discovered in IaC or docs:

   ```sh
   # TCP TLS 1.3 negotiated group
   openssl s_client -brief -connect api.example.com:443 -servername api.example.com </dev/null

   # HTTP/3 QUICv1 strict X25519MLKEM768 handshake
   openssl s_client -quic -alpn h3 -groups X25519MLKEM768 -connect api.example.com:443 -servername api.example.com </dev/null
   ```

   If a host intentionally supports legacy TLS fallback, also test `openssl s_client -brief -tls1_2` to verify compatibility behavior.

3. **Inspect X.509 certificate chains** — Check leaf, intermediate, and root CA keys (`openssl s_client -showcerts ... | openssl x509 -noout -subject -issuer -dates -text`). Flag any chain with an ECDSA P-256 (`secp256r1`/`prime256v1`) CA key (distrusted by Chrome starting March 15, 2027) or P-256 leaf key, note RSA-2048 vs CNSA 1.0 (`RSA-3072+` / `P-384`), and check cert lifetime / Merkle Tree Certificate (MTC) readiness ahead of 100-day (2027) and 47-day (2029) CA/B Forum cutoffs. Optionally cross-check public domains with `https://ismywebsitepostquantum.vercel.app/` (`/api/v1/check` or its `/mcp` server).
4. **Probe live SSH/SFTP endpoints** — When SSH or SFTP hosts are reachable, verify negotiated key exchange:

   ```sh
   ssh -v user@sftp.example.com 2>&1 | grep "kex: algorithm"
   ```

   Expect `mlkem768x25519-sha256` (or at least `sntrup761x25519-sha512`) rather than classical-only `curve25519-sha256`.

5. **Inspect `.age` files and `age`/`sops` tooling** — Check `age --version` / `sops --version`, inspect `.age` ciphertexts with `age-inspect` (`age v1.4.0+`), and test keys/files strictly with `AGE_PQC_REQUIRED=YES`:

   ```sh
   age-inspect secrets.age                     # expect "mlkem768x25519", not "X25519"
   AGE_PQC_REQUIRED=YES age -d -i pq.txt -o /dev/null secrets.age
   ```

6. **Compare live cloud policy against IaC** — Use read-only CLI inspection (for example `gcloud compute ssl-policies describe <policy> --project <project>`). Flag when a live cloud policy relies on an implicit provider default rather than an explicit field in Terraform/OpenTofu.
7. **Audit load-balancer logs before tightening `min_tls_version`** — Sample recent logs for TLS version telemetry (on GCP GLB with Cloud Armor, check `jsonPayload.securityPolicyRequestData.tlsJa4Fingerprint` prefixes: `t13`/`q13` = TLS 1.3, `t12` = TLS 1.2, `t11`/`t10` = TLS 1.1/1.0). Also check whether any backend sets `security_policy = null` (omitting JA4 telemetry) and what share of traffic uses plain `http://` vs `https://`.

### 4. Recommend safe migrations and compatibility steps

**Age / SOPS PQ key creation and re-encryption** (recommend to the operator; do not run during a read-only check):

```sh
# age v1.4.0+ defaults to age1pq1... (use `age-keygen -pq` on 1.3.x)
age-keygen -o pq.txt

# Re-encrypt existing .age files to the PQ key
age -d -i old.txt file.age | age -e -i pq.txt -o new.age
```

For SOPS repositories, replace every legacy recipient in `.sops.yaml` with `age1pq1...` recipients, run `sops updatekeys`, and rotate any secret values previously committed with classical recipients.

**Shared edge proxies** — When an edge proxy serves both modern apps and legacy embedded/hardware clients:

- Pin `post_quantum_key_exchange = "ENABLED"` immediately; TLS 1.3 PQC negotiation does not affect TLS 1.0–1.2 clients.
- Never raise `min_tls_version` or switch `COMPATIBLE` to `MODERN`/`RESTRICTED` blindly without telemetry.
- Offer concrete options as a numbered list:
  1. Attach a pass-through logging/allow WAF policy to the legacy backend first to measure `t10`/`t11` volume.
  2. Split legacy hosts onto a dedicated LB frontend/IP with their own legacy SSL policy so modern domains can move to `MODERN` / `TLS_1_2+`.
  3. Use `CUSTOM` SSL policy only as an interim step to drop the weakest ciphers (such as `3DES`) while keeping `TLS_1_0`.

### 5. Report findings and hand off

Present the verdict first, then grouped status and prioritized next steps. If the user asks to turn findings into tracked work, hand off to `create-issue` (one parent tracking issue plus one child issue per independent workstream).

## Output format

```markdown
**PQC verdict:** <1-2 sentences summarizing overall readiness and the top exposure>

## Already covered

- <surface>: <why it is PQ-ready or symmetric-safe, with file/runtime/version>

## Needs action (priority order)

1. **<workstream>** — <gap, mechanism, affected files/endpoints, and concrete fix>

## Live verification & gaps

- <checked endpoints/policies and observed output>
- <skipped checks and exact blocker, e.g., expired CLI auth or missing JA4 logs>
```

## Checklist

- [ ] Every claimed file, version, cipher, and endpoint state was directly observed.
- [ ] Live `X25519MLKEM768` checks distinguish TCP TLS 1.3 from HTTP/3 QUICv1.
- [ ] Full X.509 chains were checked for ECDSA P-256 CAs (March 15, 2027 Chrome cutoff) and cert lifetimes.
- [ ] Reachable SSH/SFTP endpoints were checked for `mlkem768x25519-sha256` key exchange.
- [ ] `.sops.yaml`, `*.sops.*`, and `*.age` recipients were checked for `age1pq1...` vs legacy prefixes (`age1...`, `ssh-*`, PGP) and `age-inspect` where applicable.
- [ ] Shared-proxy `min_tls_version` changes account for legacy-client telemetry before tightening.
- [ ] No source files, secrets, or live infra state were modified.
