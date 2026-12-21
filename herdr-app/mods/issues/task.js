// Issue lists and task starts for the Issues panel. No Herdr imports: `exec` is passed in, so this also runs in Node.
// The start follows the board app's src/agent.rs. Nothing here writes to GitHub or Tangled.

import { FORGE_HOSTS, repoPage, splitRemote } from './remote.js'

// Newest open issues the panel loads per repo.
export const LIST_LIMIT = 100
// Words and characters of the issue title kept in the branch name.
const SLUG_WORDS = 5
const SLUG_MAX_LEN = 40
const FETCH_TIMEOUT_MS = 120_000
const WORKTREE_TIMEOUT_MS = 600_000

/**
 * The part of a failed tool's output that says what went wrong. herdr-app prints `{ "error": "…" }`; git writes
 * progress before its `fatal:` or `error:` line, so that line wins, else the last one.
 * @param {string} stderr What the tool wrote to stderr.
 * @param {string} stdout What the tool wrote to stdout.
 * @returns {string} The message.
 */
export const toolMessage = (stderr, stdout) => {
	try {
		const { error } = JSON.parse(stdout)
		if (error) return String(error)
	} catch {}
	const lines = (stderr.trim() || stdout)
		.split('\n')
		.map((line) => line.trim())
		.filter(Boolean)
	return lines.find((line) => /^(fatal|error):/i.test(line)) ?? lines.at(-1) ?? 'failed'
}

/**
 * Run a program and return what it printed.
 * @param {Function} exec Herdr's `exec`, or a stand-in.
 * @param {string} step What to call this step in an error.
 * @param {string} command The program.
 * @param {string[]} args Its arguments.
 * @param {object} [options] Options for `exec`.
 * @returns {Promise<string>} Its trimmed stdout. Rejects with `<step> failed: <reason>`.
 */
const call = async (exec, step, command, args, options) => {
	let result
	try {
		result = await exec(command, args, options)
	} catch (error) {
		throw new Error(`${step} failed: ${error?.message ?? error}`, { cause: error })
	}
	if (result.code !== 0) throw new Error(`${step} failed: ${toolMessage(result.stderr ?? '', result.stdout ?? '')}`)
	return (result.stdout ?? '').trim()
}

/**
 * The page that opens a new issue. GitHub's `choose` page lists the repo's templates, or goes on to a blank issue.
 * @param {{ forge: string, url: string }} repo The repo from `findRepo`.
 * @returns {string} The page's address.
 */
export const newIssueUrl = (repo) => `${repo.url}/issues/new${repo.forge === 'github' ? '/choose' : ''}`

/**
 * The repo a folder belongs to and where its issues live.
 * @param {Function} exec Herdr's `exec`.
 * @param {string} folder Any folder, in the main checkout or a linked worktree.
 * @returns {Promise<{ main: string, name: string, forge: string, slug: string, url: string }>} The main checkout, its
 * name, the forge, the repo there (`owner/repo`, or a DID on Tangled) and its web page. Rejects with a message for the
 * panel.
 */
export const findRepo = async (exec, folder) => {
	const common = await exec('git', ['rev-parse', '--path-format=absolute', '--git-common-dir'], { cwd: folder })
	if (common.code !== 0) throw new Error('Not a git repository')
	const main = common.stdout.trim().replace(/\/\.git$/, '')
	const parts = main.split('/')
	// A bare repo hidden beside its worktrees (<project>/.bare) is named after its project, as in Herdr's dialog.
	const name = parts.at(-1) === '.bare' ? parts.at(-2) : parts.at(-1)
	const origin = await exec('git', ['remote', 'get-url', 'origin'], { cwd: folder })
	if (origin.code !== 0) throw new Error('This repository has no origin remote')
	const remote = splitRemote(origin.stdout)
	const forge = FORGE_HOSTS[remote?.host]
	if (!forge) throw new Error(`Issues work for GitHub and Tangled, not ${remote?.host ?? 'this remote'}`)
	return { main, name, forge, slug: remote.path, url: repoPage(origin.stdout).url }
}

/**
 * One label as the panel draws it.
 * @param {{ name?: string, key?: string, color?: string }} label A label from `gh` or `tangled`.
 * @returns {{ name: string, color: string | null }} Its name and `#rrggbb` color.
 */
const toLabel = (label) => {
	const hex = /^#?([0-9a-f]{6})$/i.exec(label.color ?? '')
	return { name: label.name || label.key || '', color: hex ? `#${hex[1]}` : null }
}

/**
 * Prepare an issue body for the Markdown view: no template comments, and images as links, so opening an issue doesn't
 * load pictures from hosts its author picked.
 * @param {string | null | undefined} body The issue's Markdown.
 * @returns {string} The cleaned Markdown.
 */
export const cleanBody = (body) =>
	(body ?? '')
		.replace(/<!--[\s\S]*?-->/g, '')
		.replace(/!\[([^\]]*)\]\(/g, (_match, alt) => `[${alt || 'image'}](`)
		.trim()

/**
 * Parse `gh issue list --json …`.
 * @param {string} output What `gh` printed.
 * @returns {object[]} The issues.
 */
export const parseGithub = (output) =>
	JSON.parse(output || '[]').map((issue) => ({
		number: issue.number,
		title: issue.title,
		url: issue.url,
		body: cleanBody(issue.body),
		created: Date.parse(issue.createdAt),
		labels: (issue.labels ?? []).map(toLabel),
		assignees: (issue.assignees ?? []).map((user) => user.login),
	}))

/**
 * Parse `tangled issue list` with one JSON object per line. The plain `json` template has no URL or labels.
 * @param {string} output What `tangled` printed.
 * @returns {object[]} The issues.
 */
export const parseTangled = (output) =>
	output
		.split('\n')
		.filter((line) => line.startsWith('{'))
		.map((line) => JSON.parse(line))
		.map((issue) => ({
			number: Number(issue.id.key),
			title: issue.title,
			url: issue.url,
			body: cleanBody(issue.body),
			created: Date.parse(issue.created),
			labels: (issue.labels ?? []).map(toLabel),
			assignees: (issue.assignees ?? []).map((user) => user.did),
		}))

/**
 * Load a repo's open issues.
 * @param {Function} exec Herdr's `exec`.
 * @param {{ main: string, forge: string, slug: string }} repo The repo from `findRepo`.
 * @returns {Promise<object[]>} The newest open issues, at most LIST_LIMIT.
 */
export const listIssues = async (exec, repo) => {
	const cwd = repo.main
	const limit = String(LIST_LIMIT)
	if (repo.forge === 'github') {
		const fields = 'number,title,url,body,createdAt,labels,assignees'
		const args = ['issue', 'list', '-R', repo.slug, '--state', 'open', '--limit', limit, '--json', fields]
		return parseGithub(await call(exec, 'gh issue list', 'gh', args, { cwd }))
	}
	const args = ['issue', 'list', '--repo', repo.slug, '--state', 'open', '--limit', limit, '-T', 'json(self) ++ "\\n"']
	return parseTangled(await call(exec, 'tangled issue list', 'tangled', args, { cwd }))
}

/**
 * The signed-in account, in the form `assignees` uses: a GitHub login or a Tangled DID.
 * @param {Function} exec Herdr's `exec`.
 * @param {string} forge `github` or `tangled`.
 * @returns {Promise<string | null>} The account, or null when nobody is signed in.
 */
export const whoami = async (exec, forge) => {
	try {
		if (forge === 'github') return (await call(exec, 'gh api', 'gh', ['api', 'user', '--jq', '.login'])) || null
		const output = await call(exec, 'tangled auth', 'tangled', ['auth', 'status', '-T', 'json(self) ++ "\\n"'])
		const logins = output
			.split('\n')
			.filter((line) => line.startsWith('{'))
			.map((line) => JSON.parse(line))
		return logins.find((login) => login.current)?.user?.did ?? null
	} catch {
		return null
	}
}

/**
 * Sort issues: assigned to `me` first, then newest first.
 * @param {object[]} issues The issues.
 * @param {string | null} me The signed-in account.
 * @returns {object[]} A sorted copy, each with `mine`.
 */
export const sortIssues = (issues, me) =>
	issues
		.map((issue) => ({ ...issue, mine: me !== null && issue.assignees.includes(me) }))
		.sort((a, b) => Number(b.mine) - Number(a.mine) || b.number - a.number)

/**
 * Find the worktrees that hold an issue's task branch, `agent/<number>-…`.
 * @param {string} output What `git worktree list --porcelain` printed.
 * @returns {Map<number, string>} Worktree path by issue number.
 */
export const parseWorktrees = (output) => {
	const found = new Map()
	for (const block of output.split(/\n\n+/)) {
		const lines = block.split('\n')
		if (lines.some((line) => line.startsWith('prunable'))) continue
		const path = lines.find((line) => line.startsWith('worktree '))?.slice('worktree '.length)
		const branch = lines.map((line) => /^branch refs\/heads\/agent\/(\d+)-/.exec(line)).find(Boolean)
		if (path && branch) found.set(Number(branch[1]), path)
	}
	return found
}

/**
 * List the task worktrees of a repo.
 * @param {Function} exec Herdr's `exec`.
 * @param {{ main: string }} repo The repo.
 * @returns {Promise<Map<number, string>>} Worktree path by issue number.
 */
export const taskWorktrees = async (exec, repo) =>
	parseWorktrees(await call(exec, 'git worktree list', 'git', ['worktree', 'list', '--porcelain'], { cwd: repo.main }))

/**
 * Branch for an issue's task, `agent/<number>-<slug>`, with the first words of the title in ASCII kebab case.
 * @param {{ number: number, title: string }} issue The issue.
 * @returns {string} The branch name.
 */
export const branchName = ({ number, title }) => {
	const words = title
		.toLowerCase()
		.split(/[^a-z0-9]+/)
		.filter(Boolean)
		.slice(0, SLUG_WORDS)
	let slug = ''
	for (const word of words) {
		if (slug && slug.length + 1 + word.length > SLUG_MAX_LEN) break
		slug += slug ? `-${word}` : word
	}
	return `agent/${number}-${slug.slice(0, SLUG_MAX_LEN) || 'task'}`
}

/**
 * Resolve Herdr's `worktrees.directory` setting.
 * @param {string | null} settingsText The text of settings.json, or null when there is none.
 * @param {string} userHome The home folder.
 * @returns {string} The absolute folder, without a trailing slash.
 */
export const worktreeRoot = (settingsText, userHome) => {
	const directory = JSON.parse(settingsText ?? '{}')?.worktrees?.directory ?? '~/.herdr/worktrees'
	const path = String(directory).replace(/^~(?=\/|$)/, userHome)
	if (!path.startsWith('/')) throw new Error('worktrees.directory must be an absolute path or start with ~/')
	return path.replace(/\/+$/, '')
}

/**
 * Start an agent on an issue: a worktree on a new branch from the remote's default branch, opened as a Herdr space in
 * the background. When the space can't open, the worktree and branch are removed again, so a retry starts clean.
 * @param {Function} exec Herdr's `exec`.
 * @param {{ repo: object, issue: object, agent: { name: string, argv: string[] }, root: string }} plan The repo from
 * `findRepo`, the issue, the agent to run and the folder for worktrees.
 * @returns {Promise<string>} The worktree's path. Rejects with a message for the panel.
 */
export const startTask = async (exec, { repo, issue, agent, root }) => {
	const git = (step, args, timeout) =>
		call(exec, step, 'git', ['-c', 'credential.interactive=never', ...args], { cwd: repo.main, timeout })
	const branch = branchName(issue)
	const path = `${root}/${repo.name}/${branch.replaceAll('/', '-')}`
	await git('git fetch', ['fetch', '--quiet', 'origin'], FETCH_TIMEOUT_MS)
	const base = await git('Finding the default branch', ['symbolic-ref', '--short', 'refs/remotes/origin/HEAD'])

	// A branch left over from a removed worktree is reset to the base, unless it holds commits of its own.
	const ref = `refs/heads/${branch}`
	const leftover = (await exec('git', ['show-ref', '--verify', '--quiet', ref], { cwd: repo.main })).code === 0
	if (leftover) {
		const ahead = await git('git rev-list', ['rev-list', '--count', `${base}..${ref}`])
		if (ahead !== '0')
			throw new Error(
				`Branch ${branch} already has ${ahead} commits that aren't on ${base}. Check it out to continue, or delete it.`
			)
	}

	// No tracking: the base isn't this branch's upstream, and the first push sets the right one.
	const create = ['worktree', 'add', '--no-track', leftover ? '-B' : '-b', branch, path, base]
	await git('git worktree add', create, WORKTREE_TIMEOUT_MS)
	try {
		// Through the CLI, because `run` doesn't report a failed command. Unnamed, so the sidebar nests it under its repo.
		const args = ['do', 'space.new', '--folder', path, '--tab', `#${issue.number} ${agent.name}`]
		args.push('--argv', JSON.stringify(agent.argv), '--task', `Use the agent-task skill on ${issue.url}`)
		args.push('--focus', 'false')
		await call(exec, 'Opening the space', 'herdr-app', args)
	} catch (error) {
		await git('git worktree remove', ['worktree', 'remove', path]).catch(() => {})
		await git('git branch', ['branch', '-D', branch]).catch(() => {})
		throw error
	}
	return path
}
