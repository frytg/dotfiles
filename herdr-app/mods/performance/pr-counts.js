// Pull request counts for GitHub and Tangled via the `gh` and `tangled` CLIs.
// No Herdr imports: `exec` is passed in, so this module also runs directly in Node.

const GITHUB_PAGE_SIZE = 100
// GitHub search caps results at 1000, so a larger count can't be split into days.
const GITHUB_SEARCH_LIMIT = 1000
const TANGLED_PAGE_SIZE = 100
const TANGLED_CONCURRENCY = 4
const TANGLED_FLAGS = ['--color', 'never', '--no-pager', '--quiet']

// GraphQL search avoids consuming the REST search rate limit.
const GITHUB_PULLS_QUERY = `query($q: String!, $after: String) {
	search(query: $q, type: ISSUE, first: ${GITHUB_PAGE_SIZE}, after: $after) {
		issueCount
		nodes { ... on PullRequest { createdAt } }
		pageInfo { hasNextPage endCursor }
	}
}`

/**
 * Pad a positive integer to two digits.
 * @param {number} n The number to pad.
 * @returns {string} Two-digit string.
 */
const pad2 = (n) => String(n).padStart(2, '0')

/**
 * Format a Date as `YYYY-MM-DD` in the local time zone.
 * @param {Date} date The date to format.
 * @returns {string} Local calendar day key.
 */
export const localDayKey = (date) => `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`

/**
 * Local midnight of the Monday that starts `now`'s ISO week (Monday through Sunday).
 * @param {Date} now Current time.
 * @returns {Date} Local midnight on Monday.
 */
export const mondayOf = (now) => {
	const offset = (now.getDay() + 6) % 7
	return new Date(now.getFullYear(), now.getMonth(), now.getDate() - offset)
}

/**
 * Count timestamps opened today and since Monday (inclusive) in the local time zone.
 * @param {string[]} timestamps ISO timestamps in any time zone.
 * @param {Date} [now] Current time.
 * @returns {{ today: number, week: number }} Counts for today and this week.
 */
export const summarizePullDates = (timestamps, now = new Date()) => {
	const todayKey = localDayKey(now)
	const offset = (now.getDay() + 6) % 7
	const weekDays = new Set()
	for (let d = 0; d <= offset; d += 1) {
		weekDays.add(localDayKey(new Date(now.getFullYear(), now.getMonth(), now.getDate() - d)))
	}
	let today = 0
	let week = 0
	for (const timestamp of timestamps) {
		const ms = Date.parse(timestamp)
		if (!Number.isFinite(ms)) continue
		const key = localDayKey(new Date(ms))
		if (weekDays.has(key)) week += 1
		if (key === todayKey) today += 1
	}
	return { today, week }
}

/**
 * Build the GitHub search query for PRs opened by the signed-in user since Monday.
 * GitHub evaluates dates in UTC, so the query starts a day early and `summarizePullDates` filters by local day.
 * @param {Date} [now] Current time.
 * @returns {string} GitHub search query string.
 */
export const githubPullsSearch = (now = new Date()) => {
	const monday = mondayOf(now)
	const start = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() - 1)
	return `author:@me is:pr created:>=${localDayKey(start)}`
}

/**
 * Earliest timestamp to keep paginating Tangled pulls for: one calendar day before local Monday.
 * @param {Date} [now] Current time.
 * @returns {number} Epoch milliseconds.
 */
const tangledSinceMs = (now = new Date()) => {
	const monday = mondayOf(now)
	return new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() - 1).getTime()
}

/**
 * Run a CLI command and parse its stdout as JSON.
 * @param {Function} exec Herdr's `exec`, or a stand-in.
 * @param {string} command Executable name.
 * @param {string[]} args Arguments.
 * @returns {Promise<unknown>} Parsed JSON response.
 */
const runJson = async (exec, command, args) => {
	const result = await exec(command, args, { timeout: 20_000 })
	if (result.code !== 0) {
		const message = (result.stderr || result.stdout || '').trim().split('\n')[0] || `exit ${result.code}`
		throw new Error(`${command}: ${message}`)
	}
	return JSON.parse(result.stdout)
}

/**
 * Read creation timestamps of recent GitHub PRs opened by the signed-in `gh` user.
 * @param {Function} exec Herdr's `exec`.
 * @param {Date} [now] Current time.
 * @returns {Promise<{ dates: string[], isPartial: boolean }>} Pull request timestamps.
 */
export const readGithubPulls = async (exec, now = new Date()) => {
	const q = githubPullsSearch(now)
	const dates = []
	let after = null
	const seenCursors = new Set()

	do {
		const args = ['api', 'graphql', '-f', `query=${GITHUB_PULLS_QUERY}`, '-f', `q=${q}`]
		if (after) args.push('-f', `after=${after}`)
		const payload = await runJson(exec, 'gh', args)
		if (payload?.errors?.length || !payload?.data?.search) {
			throw new Error(payload?.errors?.[0]?.message ?? 'GitHub returned no data')
		}
		const { issueCount, nodes, pageInfo } = payload.data.search
		if (issueCount > GITHUB_SEARCH_LIMIT) throw new Error(`Too many pull requests to count: ${issueCount}`)
		for (const node of nodes ?? []) {
			if (typeof node?.createdAt === 'string') dates.push(node.createdAt)
		}
		const next = pageInfo?.hasNextPage && pageInfo?.endCursor ? pageInfo.endCursor : null
		after = next && !seenCursors.has(next) ? next : null
		if (after) seenCursors.add(after)
	} while (after)

	return { dates, isPartial: false }
}

/**
 * Run an async mapper over items with bounded concurrency, preserving settled results.
 * @template T, R
 * @param {T[]} items Input items.
 * @param {number} limit Max in-flight calls.
 * @param {(item: T) => Promise<R>} fn Async worker.
 * @returns {Promise<PromiseSettledResult<R>[]>} Settled results in input order.
 */
const mapSettled = async (items, limit, fn) => {
	const results = Array.from({ length: items.length })
	let index = 0
	const worker = async () => {
		while (index < items.length) {
			const i = index
			index += 1
			try {
				results[i] = { status: 'fulfilled', value: await fn(items[i]) }
			} catch (reason) {
				results[i] = { status: 'rejected', reason }
			}
		}
	}
	await Promise.all(Array.from({ length: Math.min(limit, items.length) }, worker))
	return results
}

/**
 * Read creation timestamps of recent PRs in one Tangled repository via `tangled util api`.
 * @param {Function} exec Herdr's `exec`.
 * @param {string} repoDid Repository DID.
 * @param {number} sinceMs Stop paginating once pulls are older than this epoch ms.
 * @returns {Promise<string[]>} ISO creation timestamps.
 */
const readTangledRepoPulls = async (exec, repoDid, sinceMs) => {
	const dates = []
	let cursor = null
	const seenCursors = new Set()

	do {
		const args = [
			...TANGLED_FLAGS,
			'util',
			'api',
			'org.tangled.repo.listPulls',
			'--field',
			`subject=${repoDid}`,
			'--field',
			`limit=${TANGLED_PAGE_SIZE}`,
		]
		if (cursor) args.push('--field', `cursor=${cursor}`)
		const page = await runJson(exec, 'tangled', args)
		const items = page?.items ?? []
		for (const item of items) {
			const createdAt = item?.value?.createdAt
			if (typeof createdAt === 'string' && Date.parse(createdAt) >= sinceMs) dates.push(createdAt)
		}
		const oldest = items.at(-1)?.value?.createdAt
		const oldestMs = typeof oldest === 'string' ? Date.parse(oldest) : Number.NaN
		const next = page?.cursor && Number.isFinite(oldestMs) && oldestMs >= sinceMs ? page.cursor : null
		cursor = next && !seenCursors.has(next) ? next : null
		if (cursor) seenCursors.add(cursor)
	} while (cursor)

	return dates
}

/**
 * Read creation timestamps of recent PRs across the active `tangled` account's repositories.
 * @param {Function} exec Herdr's `exec`.
 * @param {Date} [now] Current time.
 * @returns {Promise<{ dates: string[], isPartial: boolean, failed: string[] }>} Pull request timestamps and partial status.
 */
export const readTangledPulls = async (exec, now = new Date()) => {
	const accounts = await runJson(exec, 'tangled', [...TANGLED_FLAGS, 'auth', 'status', '--template', 'json'])
	const account = Array.isArray(accounts) ? (accounts.find((a) => a?.current) ?? accounts[0]) : null
	if (!account?.did || account.valid === false) throw new Error('Tangled account is not signed in')

	const repos = new Map()
	let cursor = null
	const seenCursors = new Set()

	do {
		const args = [
			...TANGLED_FLAGS,
			'util',
			'api',
			'org.tangled.repo.listRepos',
			'--field',
			`subject=${account.did}`,
			'--field',
			`limit=${TANGLED_PAGE_SIZE}`,
		]
		if (cursor) args.push('--field', `cursor=${cursor}`)
		const page = await runJson(exec, 'tangled', args)
		for (const item of page?.items ?? []) {
			const repoDid = typeof item?.uri === 'string' ? item.uri.split('/')[2] : null
			if (repoDid && !repos.has(repoDid)) {
				const name = typeof item?.value?.declaration?.name === 'string' ? item.value.declaration.name : repoDid
				repos.set(repoDid, { repoDid, name })
			}
		}
		const next = page?.cursor ?? null
		cursor = next && !seenCursors.has(next) ? next : null
		if (cursor) seenCursors.add(cursor)
	} while (cursor)

	const repoList = [...repos.values()]
	if (repoList.length === 0) return { dates: [], isPartial: false, failed: [] }

	const sinceMs = tangledSinceMs(now)
	const settled = await mapSettled(repoList, TANGLED_CONCURRENCY, (repo) =>
		readTangledRepoPulls(exec, repo.repoDid, sinceMs)
	)
	const failed = repoList.filter((_, i) => settled[i]?.status === 'rejected').map((repo) => repo.name)
	if (failed.length === repoList.length) throw new Error('No readable Tangled repositories')

	const dates = settled.flatMap((entry) => (entry.status === 'fulfilled' ? entry.value : []))
	return { dates, isPartial: failed.length > 0, failed }
}
