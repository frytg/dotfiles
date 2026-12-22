// Cursor plan usage read with the local access token.
// No Herdr imports: command runner, file reader, fetch, and home dir are passed in so this also runs in Node.

import { Buffer } from 'buffer'

const CURSOR_DB = 'Library/Application Support/Cursor/User/globalStorage/state.vscdb'
const CURSOR_CLI_AUTH = '.cursor/auth.json'
const CURSOR_ORIGIN = 'https://cursor.com'

/**
 * Extract the JWT subject and expiry, or null for a token that isn't a valid JWT.
 * @param {string} token Access token string.
 * @returns {{ sub: string, exp?: number } | null} Parsed claims, or null.
 */
const claims = (token) => {
	try {
		const part = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
		const c = JSON.parse(Buffer.from(part + '='.repeat((4 - (part.length % 4)) % 4), 'base64').toString('utf8'))
		return typeof c.sub === 'string' && c.sub ? { sub: c.sub, exp: c.exp } : null
	} catch {
		return null
	}
}

/**
 * Normalize a numeric (seconds or milliseconds) or ISO date string into epoch seconds.
 * @param {unknown} value Date value from Cursor's API.
 * @returns {number | null} Epoch seconds, or null.
 */
const seconds = (value) => {
	const n = typeof value === 'string' && /^\d+$/.test(value) ? Number(value) : value
	const ms = typeof n === 'number' ? (n > 1e12 ? n : n * 1000) : Date.parse(n)
	return Number.isFinite(ms) ? ms / 1000 : null
}

/**
 * Extract the plan's used percentage, or null when it reports none.
 * @param {object | null | undefined} plan Plan usage payload.
 * @returns {number | null} Used percentage, or null.
 */
const planUsed = (plan) => {
	if (!plan || plan.enabled === false) return null
	if (plan.totalPercentUsed != null) return Number(plan.totalPercentUsed)
	return plan.limit > 0 ? (plan.used / plan.limit) * 100 : null
}

/**
 * Find the first unexpired Cursor access token, in the order Orca tries them:
 * cursor-agent's Keychain login, the CLI auth file, then the desktop app's state database.
 * @param {{ exec: Function, readTextFile: Function, homeDir: string, nowMs: number }} deps Dependencies.
 * @returns {Promise<{ token: string, sub: string } | null>} Active session, or null.
 */
const cursorSession = async ({ exec, readTextFile, homeDir, nowMs }) => {
	const readers = [
		async () =>
			(await exec('security', ['find-generic-password', '-s', 'cursor-access-token', '-a', 'cursor-user', '-w']))
				.stdout,
		async () => JSON.parse((await readTextFile(`${homeDir}/${CURSOR_CLI_AUTH}`)) ?? '{}').accessToken,
		async () =>
			(
				await exec('sqlite3', [
					'-readonly',
					`${homeDir}/${CURSOR_DB}`,
					"select value from ItemTable where key = 'cursorAuth/accessToken'",
				])
			).stdout,
	]
	for (const read of readers) {
		const token = String((await read().catch(() => '')) ?? '').trim()
		const c = token && claims(token)
		if (c && !(c.exp && c.exp * 1000 <= nowMs)) return { token, sub: c.sub }
	}
	return null
}

/**
 * Query a Cursor web API endpoint using the `<JWT subject>::<access token>` session cookie.
 * @param {Function} request Fetch implementation.
 * @param {{ token: string, sub: string }} session Active Cursor session.
 * @param {string} url Endpoint URL.
 * @param {string} [method] HTTP method.
 * @returns {Promise<any>} Decoded JSON response.
 */
const cursorGet = async (request, session, url, method = 'GET') => {
	const res = await request(url, {
		method,
		headers: {
			Cookie: `WorkosCursorSessionToken=${encodeURIComponent(session.sub)}%3A%3A${session.token}`,
			Accept: 'application/json',
			Origin: CURSOR_ORIGIN,
			Referer: `${CURSOR_ORIGIN}/dashboard`,
			...(method === 'POST' ? { 'Content-Type': 'application/json' } : {}),
		},
		...(method === 'POST' ? { body: '{}' } : {}),
	})
	if (!res.ok) throw new Error(`${url}: HTTP ${res.status}`)
	return res.json()
}

/**
 * Read Cursor plan usage percentage and billing cycle reset time.
 * @param {{ exec: Function, readTextFile: Function, homeDir: string, request?: Function, nowMs?: number }} deps Dependencies.
 * @returns {Promise<{ used: number, resets_at: number | null } | null>} Usage window, or null when unavailable or unlimited.
 */
export const readCursor = async ({ exec, readTextFile, homeDir, request = fetch, nowMs = Date.now() }) => {
	const session = await cursorSession({ exec, readTextFile, homeDir, nowMs })
	if (!session) return null
	const r = await cursorGet(request, session, `${CURSOR_ORIGIN}/api/usage-summary`)
	if (r.isUnlimited === true) return null
	const plan = r.individualUsage?.plan
	let used = planUsed(plan)
	let end = seconds(r.billingCycleEnd)
	// Unified plans, and summaries that read all zero, carry the real numbers in the dashboard's period usage.
	const buckets = [plan?.autoPercentUsed, plan?.apiPercentUsed].filter((p) => p != null)
	const zero = buckets.length > 0 && buckets.every((p) => Number(p) === 0)
	if (String(r.membershipType ?? '').startsWith('unified_') || zero) {
		const p = await cursorGet(
			request,
			session,
			`${CURSOR_ORIGIN}/api/dashboard/get-current-period-usage`,
			'POST'
		).catch(() => null)
		const periodUsed = planUsed(p?.planUsage)
		if (periodUsed != null) {
			used = periodUsed
			end = seconds(p.billingCycleEnd) ?? end
		}
	}
	return used == null ? null : { used: Math.min(100, Math.max(0, used)), resets_at: end }
}
