# Keys and encrypted secrets

`just` recipes in [`just/age.just`](../just/age.just) and [`just/encryption.just`](../just/encryption.just) manage [age](https://github.com/FiloSottile/age) keys and [sops](https://github.com/getsops/sops) secret files configured in [`.sops.yaml`](../.sops.yaml).

## Age keys

Generate a post-quantum keypair and store it in 1Password (`op` must be authenticated, age must be 1.3 or newer):

```bash
just create-age-key my-backup-key
```

The key is generated in a temporary directory, never in the repo. The recipe creates the 1Password document `Age key > my-backup-key` with the public key (`age1pq1…`) in a `public key` text field, then deletes the temporary directory, also when a step fails. A failed run leaves no key behind, so run it again. Read the public key later with `op item get "Age key > my-backup-key" --vault Agentic --fields "public key"`.

Do not commit `tmp/*.txt` or `.age*.txt` files; [`.gitignore`](../.gitignore) excludes both.

## Sops secrets

- `just edit-key <file>` (`just ek <file>`) — open an encrypted file in `nano` via `sops edit`
- `just decrypt-env <file>` — decrypt a `*.sops.yaml` file to dotenv format (`just run` decrypts [`.pi/.env.personal.sops.yaml`](../.pi/.env.personal.sops.yaml) to `.pi/.env.personal`)
- `just decrypt-key <file>` — decrypt a `*.sops` file to its non-`.sops` sibling path
- `just update-keys` — re-encrypt `.pi/.env.sops.yaml` after changing recipients in [`.sops.yaml`](../.sops.yaml)
- `just rotate-keys` — rotate data keys inside `.pi/.env.sops.yaml`
