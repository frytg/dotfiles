// Git remotes to web pages. Shared with the status row: my-status/remote.js links here, because a mod can't import from
// another mod's folder.

export const FORGE_HOSTS = { 'github.com': 'github', 'tangled.org': 'tangled', 'tangled.sh': 'tangled' }

/**
 * Split a git remote into host and path, from the URL form or the scp form.
 * @param {string} remote The remote, such as `git@github.com:acme/widgets.git`.
 * @returns {{ host: string, path: string } | null} Host without user or port, and the path without `.git`.
 */
export const splitRemote = (remote) => {
	const text = remote.trim()
	const match =
		/^[a-z][a-z0-9+.-]*:\/\/(?:[^/@]*@)?([^/:]+)(?::\d+)?\/(.+)$/i.exec(text) ??
		/^(?:[^/@:]*@)?([^/:]+):(.+)$/.exec(text)
	if (!match) return null
	const path = match[2].replace(/^\/+|\/+$/g, '').replace(/\.git$/, '')
	return path ? { host: match[1].toLowerCase(), path } : null
}

/**
 * Where a git remote lives on the web.
 * @param {string} remote The remote, in any form `splitRemote` reads.
 * @returns {{ url: string, site: string } | null} The repo's page and the site's name, or null for a local path or an
 * SSH alias.
 */
export const repoPage = (remote) => {
	const { host, path } = splitRemote(remote) ?? {}
	if (!host?.includes('.')) return null
	const forge = FORGE_HOSTS[host]
	if (forge === 'github') return { url: `https://github.com/${path}`, site: 'GitHub' }
	if (forge === 'tangled') return { url: `https://tangled.org/${path}`, site: 'Tangled' }
	return { url: `https://${host}/${path}`, site: host }
}
