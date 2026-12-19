// Vercel AI Gateway credit balance (and optional Token Pass) via the logged-in fx CLI.

/**
 * Parse a decimal dollar amount reported by `fx credits --json`.
 * @param {unknown} value A money string or number.
 * @returns {number|null} Dollars, or null when missing or invalid.
 */
const parseAmount = (value) => {
	if (value == null || value === '') return null
	const n = typeof value === 'string' ? Number(value) : value
	return typeof n === 'number' && Number.isFinite(n) ? n : null
}

/**
 * Parse an ISO 8601 timestamp into epoch seconds.
 * @param {unknown} value An ISO timestamp string.
 * @returns {number|null} Epoch seconds, or null when missing or invalid.
 */
const parseResetSeconds = (value) => {
	if (typeof value !== 'string' || !value) return null
	const ms = Date.parse(value)
	return Number.isFinite(ms) ? ms / 1000 : null
}

/**
 * Parse the 5-hour Token Pass pacing window, matching fx's own percentage math.
 * @param {unknown} window The `token_pass.window` object.
 * @returns {{used: number, resets_at: number|null}|null} Window usage percentage and reset time, or null.
 */
const parseTokenPassWindow = (window) => {
	if (!window || typeof window !== 'object') return null
	const used = parseAmount(window.used)
	const limit = parseAmount(window.limit)
	if (used == null || limit == null || !(limit > 0)) return null
	// Small epsilon matches fx's own rounding so values like 0.29 don't floor to 28%.
	const pct = Math.floor((Math.max(used, 0) * 100) / limit + 1e-9)
	return {
		used: Math.min(100, Math.max(0, pct)),
		resets_at: parseResetSeconds(window.resets_at),
	}
}

/**
 * Parse the optional `token_pass` block from `fx credits --json`.
 * @param {unknown} tokenPass The `token_pass` object.
 * @returns {{remaining: number, granted: number|null, resets_at: number|null, window: {used: number, resets_at: number|null}|null}|null} Parsed Token Pass data, or null.
 */
const parseTokenPass = (tokenPass) => {
	if (!tokenPass || typeof tokenPass !== 'object') return null
	const remaining = parseAmount(tokenPass.remaining)
	if (remaining == null) return null
	const window = remaining > 0 ? parseTokenPassWindow(tokenPass.window) : null
	return {
		remaining,
		granted: parseAmount(tokenPass.granted),
		resets_at: parseResetSeconds(tokenPass.resets_at),
		window,
	}
}

/**
 * Parse a `fx credits --json` payload into credit balance and optional Token Pass data.
 * @param {unknown} payload Decoded JSON from `fx credits --json`.
 * @returns {{balance: number|null, used: number|null, tokenPass: ReturnType<typeof parseTokenPass>}|null} Parsed credits, or null when unusable.
 */
export const parseFxCredits = (payload) => {
	if (!payload || typeof payload !== 'object' || payload.kind !== 'credits') return null
	const balance = parseAmount(payload.balance)
	const used = parseAmount(payload.used)
	const tokenPass = parseTokenPass(payload.token_pass)
	if (balance == null && !tokenPass) return null
	return { balance, used, tokenPass }
}

/**
 * Read Vercel AI Gateway credits from the logged-in `fx` CLI.
 * Returns null silently when `fx` is missing, signed out, or using another provider.
 * @param {Function} exec Herdr's command runner.
 * @returns {Promise<ReturnType<typeof parseFxCredits>>} Parsed credits, or null when unavailable.
 */
export const readFxCredits = async (exec) => {
	try {
		const result = await exec('fx', ['credits', '--json'])
		if (result.code !== 0) return null
		return parseFxCredits(JSON.parse(result.stdout))
	} catch {
		return null
	}
}
