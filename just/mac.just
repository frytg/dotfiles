# setup macos defaults
[group('MAC')]
macos:
	zsh ./scripts/macos.sh
	just macos-reload

# reload macos defaults
[confirm('This will reload macOS defaults, are you sure? (type `yes` to continue)')]
[group('MAC')]
macos-reload:
	killall Finder
	killall Dock
	killall SystemUIServer

# macos settings that need sudo: Remote Login, plus no-sleep on the mac mini (not part of `just up`)
[group('MAC')]
macos-sudo:
	#!/usr/bin/env zsh
	set -e
	# enable Remote Login (sshd); needs Full Disk Access for the terminal
	sudo systemsetup -setremotelogin on || echo 'warning: could not enable Remote Login (grant Full Disk Access or toggle it in System Settings -> General -> Sharing)'
	# only on the always-on mac mini; laptops keep battery-safe defaults
	if [[ "$(scutil --get LocalHostName)" == 'dan-mac-mini-m5-pro' ]]; then
		just mac-nosleep
	fi

# mute Mac audio output
[group('MAC')]
mac-mute:
	osascript -e 'set volume output muted true'

# keep the mac awake but lockable: never system-sleep, display may sleep,
# ssh sessions stay reachable. persists across reboots (pmset writes to nvram-backed prefs).
# lock with ctrl+cmd+q — locking does not sleep the machine.
[group('MAC')]
mac-nosleep:
	#!/usr/bin/env zsh
	set -e
	sudo pmset -a sleep 0          # never system-sleep
	sudo pmset -a displaysleep 10  # display off after 10 min (ssh unaffected)
	sudo pmset -a tcpkeepalive 1   # keep network connections alive
	sudo pmset -a ttyskeepawake 1  # active ssh sessions prevent idle sleep
	sudo pmset -a womp 1           # wake on network access
	echo 'ok: pmset configured'
	pmset -g | grep -E 'sleep|displaysleep|tcpkeepalive|ttyskeepawake|womp'
