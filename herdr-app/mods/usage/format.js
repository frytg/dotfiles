// Shared formatting helpers for the Herdr usage panel and CLI.

// From here percentage meters switch to the warning color.
export const WARN_PCT = 80

/**
 * Format a percentage for display, or an en dash when missing.
 * @param {number | null | undefined} n Percentage value.
 * @returns {string} Formatted percentage string.
 */
export const pct = (n) => (n == null ? '–' : `${Math.floor(n)}%`)

/**
 * Format dollars short enough for the rail: "$4.20", "$420", "$4.2k".
 * @param {number} n Dollars.
 * @returns {string} The formatted amount.
 */
export const money = (n) =>
	n < 100 ? `$${n.toFixed(2)}` : n < 1000 ? `$${Math.round(n)}` : `$${(n / 1000).toFixed(1)}k`

/**
 * Format a countdown like "2h13m" or "4d" until an epoch-seconds reset, or "" without one.
 * @param {number | null | undefined} resetsAt Reset timestamp in epoch seconds.
 * @param {number} [nowMs] Current epoch milliseconds.
 * @returns {string} Countdown label.
 */
export const until = (resetsAt, nowMs = Date.now()) => {
	if (resetsAt == null) return ''
	const m = Math.max(0, Math.ceil((resetsAt - nowMs / 1000) / 60))
	if (m >= 48 * 60) return `${Math.floor(m / 1440)}d`
	return m >= 60 ? `${Math.floor(m / 60)}h${m % 60}m` : `${m}m`
}
