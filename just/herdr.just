# print Herdr Usage and Performance panels in the terminal (pass usage|perf, --compact, --json, ...)
[group('HERDR')]
herdr-stats *args:
	@node "{{ source_directory() / '..' / 'herdr-app' / 'cli.mjs' }}" {{ args }}

# print Herdr Usage meters (Claude, Cursor, Factory, Baseten, Vercel)
[group('HERDR')]
herdr-usage *args:
	@node "{{ source_directory() / '..' / 'herdr-app' / 'cli.mjs' }}" usage {{ args }}

# print Herdr Performance PR counts opened today and this week (GitHub, Tangled)
[group('HERDR')]
herdr-performance *args:
	@node "{{ source_directory() / '..' / 'herdr-app' / 'cli.mjs' }}" performance {{ args }}
alias herdr-perf := herdr-performance
