# 1Password SSH

SSH uses a Homebrew `ssh-agent` on `~/.ssh/agent-herdr.sock`. `just ssh-add-key` fills it with **Servers PQ SSH Key** and **Agent SSH Key** from the 1Password vault **Agentic**, using the service account token.

## Why a Homebrew agent

macOS ships OpenSSH 10.5. Its `ssh-mldsa44-ed25519@openssh.com` key type is the pre-standard one, and OpenSSH 10.6 servers only accept the standardized `ssh-mldsa44-ed25519`. The launchd agent that macOS and herdr export (`~/.config/herdr/herdr.sock.agent` links to it) is also 10.5, so it can't hold the standardized key. The `Brewfile` installs `openssh` (10.6+), and `.zshrc` puts `/opt/homebrew/bin` first on `PATH`.

Two settings point at the Homebrew agent:

- `.zshrc` always exports `SSH_AUTH_SOCK=~/.ssh/agent-herdr.sock`, so `ssh-add` and commit signing in a shell use it, even inside herdr.
- `.sshconfig` sets `IdentityAgent ~/.ssh/agent-herdr.sock` on `Host *`, so `ssh` uses it even from GUI apps that inherit the launchd socket. Commit signing from a GUI app still asks the launchd agent and fails.

The 1Password app socket (`~/Library/Group Containers/2BUA8C4S2C.com.1password/t/agent.sock`) is not used. Pointing `IdentityAgent` there again would hide the keys this flow loads.

## How a shell gets the key

1. `.zshrc` reads `~/.config/1Password/herdr.token` into `OP_SERVICE_ACCOUNT_TOKEN` and unsets `OP_CONNECT_HOST` and `OP_CONNECT_TOKEN`, so `op` uses the service account. The token file stays out of the repo.
2. `just ssh-add-key` starts the Homebrew agent on `~/.ssh/agent-herdr.sock` when nothing answers there.
3. It reads the items and pipes the private keys to `ssh-add`. The private keys are not written to disk. The public half of **Agent SSH Key** is written to `~/.ssh/agent.pub`.

Secret references:

```text
op://Agentic/Agent SSH Key/public key
op://Agentic/Agent SSH Key/private key?ssh-format=openssh
```

The recipe keeps the agent when `ssh-add -l` reaches it (exit 0 with keys, or exit 1 empty). Exit 2 starts a new one. The agent outlives the recipe but not a reboot.

Default lifetime is 8 hours. Run it again after a reboot or when the keys expire. `just ssh-add-key 4h` sets a different lifetime.

```bash
just ssh-add-key    # load both keys
just ssh-keys       # fingerprints currently registered
```

`op` and Homebrew `openssh` have to be installed. A missing token file fails the recipe before it touches the agent.

## New keys

`just ssh-new-key '<name>'` creates a hybrid post-quantum key (`mldsa44-ed25519`), stores it in the **Agentic** vault as a **Document** item named `<name>`, and prints the public key for `authorized_keys`. 1Password's SSH Key item type can't hold ML-DSA keys yet, which is why it's a document. The private key sits in a `mktemp -d` folder until the recipe exits. The recipe uses Homebrew's `ssh-keygen`, so the key gets the standardized type.

Only OpenSSH 10.6+ servers accept this key, so it's for the NixOS hosts. GitHub and Tangled have no post-quantum login, so they keep using **Agent SSH Key**. Running the recipe twice with the same name creates a second item; 1Password allows duplicate titles.

`just ssh-add-key` also loads the document named **Servers PQ SSH Key**, with the same lifetime. If that item doesn't exist, it warns and loads only **Agent SSH Key**.

`just ssh-test-host <host>` connects with the client's default key exchange list, so a `KexAlgorithms` pin in `~/.ssh/config` can't hide what the server picks. It prints the negotiated key exchange, the host key and the accepted auth key type. It fails when the key exchange isn't `mlkem*` or `sntrup*`.

## gcloud compute ssh

`gcloud compute ssh` passes `-i ~/.ssh/google_compute_engine` with `IdentitiesOnly=yes`, so it ignores the agent. `just ssh-add-key` writes the public half of **Agent SSH Key** to that path and its `.pub`, which makes `ssh` sign with the matching agent key. No private key is on disk.

gcloud registers the key on first connect. The recipe skips a `google_compute_engine` that holds a real private key; delete the pair to switch that host over.

## Git signing

`.gitconfig` signs commits with SSH (`gpg.format = ssh`) and `gpg.ssh.program = ssh-keygen`. `user.signingkey` is the public half of **Agent SSH Key**. `ssh-keygen` asks `SSH_AUTH_SOCK` to sign, so a commit works only while `just ssh-add-key` has registered that key. The old signer was 1Password's `op-ssh-sign`, which talks to the app and does not see this agent.

## Desktop agent config

`1password/ssh/agent.toml` is still the 1Password app's agent config. `scripts/link.sh` symlinks it to `~/.config/1Password/ssh/agent.toml`. It offers the **Agentic** vault, then **Personal**. That file configures the app socket. It does not load the service-account key, and `ssh` does not consult it.
