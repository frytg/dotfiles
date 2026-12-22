// Claude Code 5h and 7d rate limits read from the status line's cache file.
// No Herdr imports: file reader and home directory are passed in so this also runs directly in Node.

// Written by claude/statusline.sh on every Claude Code status line refresh.
export const CLAUDE_CACHE = '.cache/claude-usage.json'

/**
 * Normalize one Claude rate-limit window, resetting expired windows to 0%.
 * Claude drops expired windows from status-line snapshots; keep both meters after a reset.
 * @param {object | null | undefined} w Raw rate-limit window from the cache.
 * @param {number} [nowMs] Current epoch milliseconds.
 * @returns {{ used: number, resets_at: number | null }} Normalized window.
 */
export const claudeWindow = (w, nowMs = Date.now()) => {
	if (!w || (w.resets_at != null && w.resets_at * 1000 <= nowMs)) return { used: 0, resets_at: null }
	return { used: w.used_percentage, resets_at: w.resets_at }
}

/**
 * Read Claude Code's cached 5-hour and 7-day usage windows.
 * @param {(path: string) => Promise<string | null>} readTextFile Async text file reader.
 * @param {string} homeDir User home directory.
 * @param {number} [nowMs] Current epoch milliseconds.
 * @returns {Promise<{ five: { used: number, resets_at: number | null }, week: { used: number, resets_at: number | null } } | null>} Parsed windows, or null when missing.
 */
export const readClaude = async (readTextFile, homeDir, nowMs = Date.now()) => {
	const text = await readTextFile(`${homeDir}/${CLAUDE_CACHE}`)
	if (!text) return null
	const r = JSON.parse(text)
	if (!r.five_hour && !r.seven_day) return null
	return { five: claudeWindow(r.five_hour, nowMs), week: claudeWindow(r.seven_day, nowMs) }
}
