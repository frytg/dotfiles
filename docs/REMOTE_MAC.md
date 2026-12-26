# Remote Mac access after a restart

A Mac with FileVault stops twice after a restart: first at the disk unlock, then at the login window. SSH can do the
first step only. Apps such as RustDesk need the second step too, because they run in a desktop session.

## Get back in

1. **Unlock the disk.** Run the unlock command below in a normal terminal and enter the password of the Mac's local
   account. The connection can close after the unlock.
2. **Open the login window.** Wait a moment, then run `open vnc://<user>@<host>` and sign in with the same password.
3. **Log in to the desktop.** Enter the password again at the Mac's login window.
4. **Check the session.** `ssh <user>@<host> 'stat -f %Su /dev/console'` prints the user name. `root` means that nobody
   is logged in to the desktop.

The unlock command allows password login for one connection. `authorized_keys` is still on the encrypted disk at that
point, and [`.sshconfig`](../.sshconfig) allows keys only:

```bash
ssh -o PreferredAuthentications=password,keyboard-interactive -o PubkeyAuthentication=no <user>@<host>
```

For a shorter command, add an alias to the SSH config. Put it above `Host *`, because ssh uses the first value it finds.
Replace the example IP address and user, and do not commit the real address:

```sshconfig
Host mac-unlock
  HostName 192.0.2.10
  User <user>
  PreferredAuthentications password,keyboard-interactive
  PubkeyAuthentication no
```

## Prepare a Mac

Do this while you can still reach the desktop:

- Turn on Remote Login and Screen Sharing (or Remote Management) in System Settings > General > Sharing.
- If Remote Management is on, give your user access to it (see below). It has its own user list.
- Install the RustDesk service from the RustDesk app, and allow Screen Recording and Accessibility. Without the service,
  RustDesk runs only after you log in and open it. Access at the login window with the service is not tested yet.

## Screen Sharing rejects a correct password

Remote Management accepts the password, then refuses users that have no privileges. Screen Sharing shows this as a
failed login. A new local account fails in the same way, and a password change does not help.

Confirm it on the Mac. `No such key: naprivs` means that the user has no privileges:

```bash
dscl . -read /Users/<user> naprivs
/usr/bin/log show --last 10m --style compact --predicate 'process == "screensharingd"' |
  grep -E 'remote management|not valid admin|Authentication:'
```

Use the full path for `log`, because zsh has a builtin with the same name. The lines `remote management` and
`not valid admin` before `Authentication: FAILED` confirm the cause.

Let the user view and control the screen:

```bash
ssh -t <user>@<host> 'sudo /System/Library/CoreServices/RemoteManagement/ARDAgent.app/Contents/Resources/kickstart -configure -users <user> -access -on -privs -ControlObserve -restart -agent'
```

Close the old Screen Sharing window before you connect again.

## Apps do not open over SSH

`open` fails with `Domain does not support specified action` (error 125) when nobody is logged in to the desktop. Log in
through Screen Sharing first, then run `open -a RustDesk`.
