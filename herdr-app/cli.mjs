#!/usr/bin/env node
// CLI view of the Herdr sidebar panels (Usage and Performance) for remote SSH sessions.

import { execFile } from 'node:child_process'
import { readFile } from 'node:fs/promises'
import { homedir } from 'node:os'
import { parseArgs } from 'node:util'
import { readGithubPulls, readTangledPulls, summarizePullDates } from './mods/performance/pr-counts.js'
import { readBaseten, readBasetenKey } from './mods/usage/baseten-usage.js'
import { readClaude } from './mods/usage/claude-usage.js'
import { readCursor } from './mods/usage/cursor-usage.js'
import { readFactory, readFactoryKey } from './mods/usage/factory-usage.js'
import { WARN_PCT, money, pct, until } from './mods/usage/format.js'
import { readFxCredits } from './mods/usage/fx-usage.js'

const DEFAULT_TIMEOUT_MS = 30_000
const MAX_BUFFER_BYTES = 10 * 1024 * 1024
const BAR_WIDTH = 12
const MIN_LABEL_WIDTH = 16
const VALUE_WIDTH = 7
const PERF_COL_WIDTH = 6

const HELP_TEXT = `Usage: just herdr-stats [all|usage|performance] [options]

Print the same Usage and Performance data shown in Herdr's sidebar panels.

Sections:
  all                Show both Usage and Performance (default)
  usage, u           Show Usage meters (Claude, Cursor, Factory, Baseten, Vercel)
  performance, perf  Show PRs opened today and this week (GitHub, Tangled)

Options:
  -j, --json         Output structured JSON
  -c, --compact      Print one-line summaries per section
      --no-color     Disable ANSI colors (also respects NO_COLOR and non-TTY)
      --timeout <ms> Per-command and HTTP timeout in ms (default: ${DEFAULT_TIMEOUT_MS})
  -h, --help         Show this help message
`

/**
 * Create a Node `exec` wrapper matching Herdr's `{ code, stdout, stderr }` contract.
 * @param {number} timeoutMs Maximum runtime per subprocess in milliseconds.
 * @returns {(command: string, args?: string[]) => Promise<{ code: number, stdout: string, stderr: string }>} Command runner.
 */
const createExec =
	(timeoutMs) =>
	(command, args = []) =>
		new Promise((resolve, reject) => {
			execFile(
				command,
				args,
				{ encoding: 'utf8', timeout: timeoutMs, maxBuffer: MAX_BUFFER_BYTES },
				(error, stdout, stderr) => {
					if (!error) {
						resolve({ code: 0, stdout: stdout ?? '', stderr: stderr ?? '' })
						return
					}
					if (typeof error.code === 'number') {
						resolve({ code: error.code, stdout: stdout ?? '', stderr: stderr ?? '' })
						return
					}
					reject(error)
				}
			)
		})

/**
 * Create a timeout-bounded `fetch` wrapper so stalled API calls never hang an SSH session.
 * @param {number} timeoutMs Timeout in milliseconds.
 * @returns {(url: string, init?: RequestInit) => Promise<Response>} Fetch implementation.
 */
const createRequest =
	(timeoutMs) =>
	(url, init = {}) =>
		fetch(url, {
			...init,
			signal: init.signal ?? AbortSignal.timeout(timeoutMs),
		})

/**
 * Read a UTF-8 file, returning null when the file does not exist or cannot be read.
 * @param {string} filePath Absolute file path.
 * @returns {Promise<string | null>} File contents, or null.
 */
const readTextFile = async (filePath) => {
	try {
		return await readFile(filePath, 'utf8')
	} catch {
		return null
	}
}

/**
 * Convert an epoch-seconds timestamp into an ISO 8601 string, or null when missing.
 * @param {number | null | undefined} epochSeconds Timestamp in seconds.
 * @returns {string | null} ISO timestamp, or null.
 */
const toIso = (epochSeconds) => (epochSeconds == null ? null : new Date(epochSeconds * 1000).toISOString())

/**
 * Fetch one 1Password-keyed usage provider without leaking keys or response bodies.
 * @param {{ key: string, label: string, readKey: Function, read: Function, denied?: string }} provider Provider descriptor.
 * @param {Function} exec Command runner.
 * @param {Function} request Fetch wrapper.
 * @returns {Promise<{ value: any, status: string | null }>} Reading or status note.
 */
const fetchKeyedProvider = async (provider, exec, request) => {
	try {
		const apiKey = await provider.readKey(exec)
		if (!apiKey) return { value: null, status: 'key needed' }
		const value = await provider.read(request, apiKey)
		return { value, status: null }
	} catch (error) {
		const denied = provider.denied && (error?.status === 401 || error?.status === 403)
		return { value: null, status: denied ? provider.denied : 'unavailable' }
	}
}

/**
 * Collect all Usage panel meters and keyed provider status notes in parallel.
 * @param {{ exec: Function, request: Function, homeDir: string, nowMs: number }} deps Runtime dependencies.
 * @returns {Promise<{ meters: object[], notes: object[], hadError: boolean }>} Usage snapshot.
 */
export const collectUsage = async ({ exec, request, homeDir, nowMs }) => {
	const keyedProviders = [
		{ key: 'factory', label: 'Factory', readKey: readFactoryKey, read: readFactory },
		{
			key: 'baseten',
			label: 'Baseten',
			readKey: readBasetenKey,
			read: readBaseten,
			denied: 'no billing access',
		},
	]

	let hadError = false
	const [claude, cursor, fx, factory, baseten] = await Promise.all([
		readClaude(readTextFile, homeDir, nowMs).catch(() => {
			hadError = true
			return null
		}),
		readCursor({ exec, readTextFile, homeDir, request, nowMs }).catch(() => {
			hadError = true
			return null
		}),
		readFxCredits(exec).catch(() => {
			hadError = true
			return null
		}),
		fetchKeyedProvider(keyedProviders[0], exec, request),
		fetchKeyedProvider(keyedProviders[1], exec, request),
	])

	const meters = []
	const pushPercent = (id, name, window) => {
		if (!window) return
		const used = Math.min(100, Math.max(0, window.used ?? 0))
		const resetIn = until(window.resets_at, nowMs)
		meters.push({
			id,
			name,
			kind: 'percent',
			used,
			formatted: pct(used),
			resetsAt: toIso(window.resets_at),
			resetIn: resetIn || null,
		})
	}
	const pushAmount = (id, name, amount, resetsAt = null) => {
		const resetIn = until(resetsAt, nowMs)
		meters.push({
			id,
			name,
			kind: 'amount',
			amount,
			formatted: money(amount),
			resetsAt: toIso(resetsAt),
			resetIn: resetIn || null,
		})
	}

	if (claude?.five) pushPercent('claude-5h', 'Claude 5h', claude.five)
	if (claude?.week) pushPercent('claude-7d', 'Claude 7d', claude.week)
	if (cursor) pushPercent('cursor', 'Cursor', cursor)
	for (const meter of factory.value ?? []) pushPercent(meter.id, meter.name, meter.w)
	if (baseten.value) pushAmount('baseten', 'Baseten month', baseten.value.spend, baseten.value.resets_at)
	if (fx?.balance != null) pushAmount('fx-credits', 'Vercel credits', fx.balance)
	if (fx?.tokenPass) pushAmount('fx-token-pass', 'Vercel pass', fx.tokenPass.remaining, fx.tokenPass.resets_at)
	if (fx?.tokenPass?.window) pushPercent('fx-token-pass-5h', 'Vercel pass 5h', fx.tokenPass.window)

	const notes = [
		{ provider: 'factory', label: 'Factory', status: factory.value ? null : factory.status },
		{ provider: 'baseten', label: 'Baseten', status: baseten.value ? null : baseten.status },
	].filter((note) => note.status != null)

	if (notes.some((note) => note.status === 'unavailable')) hadError = true

	return { meters, notes, hadError }
}

/**
 * Collect GitHub and Tangled PR counts opened today and this week (since local Monday) in parallel.
 * @param {{ exec: Function, now: Date }} deps Runtime dependencies.
 * @returns {Promise<{ sources: object[], hadError: boolean }>} Performance snapshot.
 */
export const collectPerformance = async ({ exec, now }) => {
	const defs = [
		{ key: 'github', label: 'GitHub', short: 'GH', read: readGithubPulls },
		{ key: 'tangled', label: 'Tangled', short: 'TG', read: readTangledPulls },
	]
	const sources = await Promise.all(
		defs.map(async (def) => {
			try {
				const result = await def.read(exec, now)
				const { today, week } = summarizePullDates(result.dates, now)
				return {
					key: def.key,
					label: def.label,
					short: def.short,
					today,
					week,
					isPartial: Boolean(result.isPartial),
					status: 'ok',
					error: null,
				}
			} catch (error) {
				return {
					key: def.key,
					label: def.label,
					short: def.short,
					today: null,
					week: null,
					isPartial: false,
					status: 'unavailable',
					error: error instanceof Error ? error.message : String(error),
				}
			}
		})
	)
	const hadError = sources.some((source) => source.status !== 'ok')
	return { sources, hadError }
}

/**
 * Build ANSI color helpers (or plain passthroughs when color is disabled).
 * @param {boolean} enabled Whether to emit ANSI escape codes.
 * @returns {{ bold: (s: string) => string, dim: (s: string) => string, green: (s: string) => string, warn: (s: string) => string }} Style helpers.
 */
const identity = (s) => s

const makeStyles = (enabled) => {
	if (!enabled) {
		return { bold: identity, dim: identity, green: identity, warn: identity }
	}
	return {
		bold: (s) => `\x1b[1m${s}\x1b[0m`,
		dim: (s) => `\x1b[2m${s}\x1b[0m`,
		green: (s) => `\x1b[32m${s}\x1b[0m`,
		warn: (s) => `\x1b[33m${s}\x1b[0m`,
	}
}

/**
 * Render a fixed-width Unicode progress bar for a percentage meter.
 * @param {number} used Percentage from 0 to 100.
 * @param {ReturnType<typeof makeStyles>} style ANSI style helpers.
 * @returns {string} Styled progress bar.
 */
const renderBar = (used, style) => {
	const clamped = Math.min(100, Math.max(0, used))
	const filled = Math.round((clamped / 100) * BAR_WIDTH)
	const full = '█'.repeat(filled)
	const empty = '░'.repeat(BAR_WIDTH - filled)
	const color = clamped >= WARN_PCT ? style.warn : style.green
	return `${color(full)}${style.dim(empty)}`
}

/**
 * Format the Usage section for human-readable terminal output.
 * @param {{ meters: object[], notes: object[] }} usage Usage snapshot.
 * @param {ReturnType<typeof makeStyles>} style ANSI style helpers.
 * @returns {string} Rendered lines.
 */
export const formatUsageText = (usage, style) => {
	const lines = [style.bold('Usage')]
	const labelWidth = Math.max(
		MIN_LABEL_WIDTH,
		...usage.meters.map((m) => m.name.length),
		...usage.notes.map((n) => n.label.length)
	)
	if (usage.meters.length === 0 && usage.notes.length === 0) {
		lines.push(`  ${style.dim('No usage data available.')}`)
		return lines.join('\n')
	}
	for (const meter of usage.meters) {
		const label = meter.name.padEnd(labelWidth)
		const bar = meter.kind === 'percent' ? renderBar(meter.used, style) : ' '.repeat(BAR_WIDTH)
		const valueText = meter.formatted.padStart(VALUE_WIDTH)
		const styledValue =
			meter.kind === 'percent' && meter.used >= WARN_PCT ? style.warn(valueText) : style.bold(valueText)
		const reset = meter.resetIn ? `  ${style.dim(`↻ ${meter.resetIn}`)}` : ''
		lines.push(`  ${label}  ${bar} ${styledValue}${reset}`)
	}
	for (const note of usage.notes) {
		const label = note.label.padEnd(labelWidth)
		const styledStatus = note.status === 'key needed' ? style.dim(note.status) : style.warn(note.status)
		lines.push(`  ${style.dim(label)}  ${styledStatus}`)
	}
	return lines.join('\n')
}

/**
 * Format the Performance section for human-readable terminal output.
 * @param {{ sources: object[] }} performance Performance snapshot.
 * @param {ReturnType<typeof makeStyles>} style ANSI style helpers.
 * @returns {string} Rendered lines.
 */
export const formatPerformanceText = (performance, style) => {
	const lines = [style.bold('Performance')]
	const labels = performance.sources.map((s) => (s.isPartial ? `${s.label} · partial` : s.label))
	const labelWidth = Math.max(MIN_LABEL_WIDTH, 'PRs opened'.length, ...labels.map((l) => l.length))
	const header = `  ${'PRs opened'.padEnd(labelWidth)}  ${'Today'.padStart(PERF_COL_WIDTH)}  ${'Week'.padStart(PERF_COL_WIDTH)}`
	lines.push(style.dim(header))
	for (const [index, source] of performance.sources.entries()) {
		const label = labels[index].padEnd(labelWidth)
		if (source.status === 'ok') {
			const today = style.bold(String(source.today).padStart(PERF_COL_WIDTH))
			const week = style.bold(String(source.week).padStart(PERF_COL_WIDTH))
			lines.push(`  ${label}  ${today}  ${week}`)
		} else {
			lines.push(`  ${label}  ${style.warn('no data'.padStart(PERF_COL_WIDTH * 2 + 2))}`)
		}
	}
	return lines.join('\n')
}

/**
 * Format a compact single-line summary for Usage.
 * @param {{ meters: object[], notes: object[] }} usage Usage snapshot.
 * @returns {string} Compact Usage line.
 */
export const formatUsageCompact = (usage) => {
	const parts = [
		...usage.meters.map((m) => `${m.name} ${m.formatted}`),
		...usage.notes.map((n) => `${n.label}: ${n.status}`),
	]
	return `Usage: ${parts.length > 0 ? parts.join(' · ') : 'none'}`
}

/**
 * Format a compact single-line summary for Performance.
 * @param {{ sources: object[] }} performance Performance snapshot.
 * @returns {string} Compact Performance line.
 */
export const formatPerformanceCompact = (performance) => {
	const parts = performance.sources.map((s) => {
		if (s.status !== 'ok') return `${s.short} !`
		return `${s.short} ${s.today}/${s.week}${s.isPartial ? '~' : ''}`
	})
	return `Performance: ${parts.join(' · ')}`
}

/**
 * Parse CLI arguments into a normalized options object.
 * @param {string[]} argv Command-line arguments excluding `node` and script path.
 * @returns {{ help: boolean, section: 'all' | 'usage' | 'performance', json: boolean, compact: boolean, noColor: boolean, timeoutMs: number }} Parsed CLI options.
 */
export const parseCliArgs = (argv) => {
	const { values, positionals } = parseArgs({
		args: argv,
		allowPositionals: true,
		options: {
			json: { type: 'boolean', short: 'j', default: false },
			compact: { type: 'boolean', short: 'c', default: false },
			'no-color': { type: 'boolean', default: false },
			timeout: { type: 'string' },
			help: { type: 'boolean', short: 'h', default: false },
		},
	})

	if (values.help) {
		return { help: true, section: 'all', json: false, compact: false, noColor: false, timeoutMs: DEFAULT_TIMEOUT_MS }
	}

	if (positionals.length > 1) {
		throw new Error(`Unexpected arguments: ${positionals.slice(1).join(' ')}`)
	}

	const rawSection = (positionals[0] ?? 'all').toLowerCase()
	const sectionMap = {
		all: 'all',
		usage: 'usage',
		u: 'usage',
		performance: 'performance',
		perf: 'performance',
		p: 'performance',
	}
	const section = sectionMap[rawSection]
	if (!section) {
		throw new Error(`Unknown section "${positionals[0]}". Expected: all, usage, performance.`)
	}

	let timeoutMs = DEFAULT_TIMEOUT_MS
	if (values.timeout !== undefined) {
		const parsed = Number(values.timeout)
		if (!Number.isFinite(parsed) || parsed <= 0) {
			throw new Error(`Invalid --timeout value "${values.timeout}". Expected a positive number of milliseconds.`)
		}
		timeoutMs = parsed
	}

	return {
		help: false,
		section,
		json: Boolean(values.json),
		compact: Boolean(values.compact),
		noColor: Boolean(values['no-color']),
		timeoutMs,
	}
}

/**
 * CLI entry point.
 * @param {string[]} argv Arguments excluding `node` and script path.
 * @returns {Promise<number>} Process exit code.
 */
const main = async (argv) => {
	let options
	try {
		options = parseCliArgs(argv)
	} catch (error) {
		process.stderr.write(`herdr-stats: ${error instanceof Error ? error.message : String(error)}\n`)
		process.stderr.write('Run `just herdr-stats --help` for usage.\n')
		return 2
	}

	if (options.help) {
		process.stdout.write(HELP_TEXT)
		return 0
	}

	const now = new Date()
	const nowMs = now.getTime()
	const exec = createExec(options.timeoutMs)
	const request = createRequest(options.timeoutMs)
	const homeDir = homedir()

	const wantUsage = options.section === 'all' || options.section === 'usage'
	const wantPerformance = options.section === 'all' || options.section === 'performance'

	const [usage, performance] = await Promise.all([
		wantUsage ? collectUsage({ exec, request, homeDir, nowMs }) : Promise.resolve(null),
		wantPerformance ? collectPerformance({ exec, now }) : Promise.resolve(null),
	])

	if (options.json) {
		const payload = { generatedAt: now.toISOString() }
		if (usage) payload.usage = { meters: usage.meters, notes: usage.notes }
		if (performance) payload.performance = { sources: performance.sources }
		process.stdout.write(`${JSON.stringify(payload, null, '\t')}\n`)
	} else if (options.compact) {
		const lines = []
		if (usage) lines.push(formatUsageCompact(usage))
		if (performance) lines.push(formatPerformanceCompact(performance))
		process.stdout.write(`${lines.join('\n')}\n`)
	} else {
		const colorEnabled = !options.noColor && process.stdout.isTTY === true && !process.env.NO_COLOR
		const style = makeStyles(colorEnabled)
		const blocks = []
		if (usage) blocks.push(formatUsageText(usage, style))
		if (performance) blocks.push(formatPerformanceText(performance, style))
		process.stdout.write(`${blocks.join('\n\n')}\n`)
	}

	const allPerformanceFailed = performance != null && performance.sources.every((s) => s.status !== 'ok')
	const allUsageEmptyWithError = usage != null && usage.meters.length === 0 && usage.hadError
	if (
		(options.section === 'performance' && allPerformanceFailed) ||
		(options.section === 'usage' && allUsageEmptyWithError) ||
		(options.section === 'all' && allPerformanceFailed && allUsageEmptyWithError)
	) {
		return 1
	}
	return 0
}

const isEntrypoint =
	typeof process !== 'undefined' &&
	process.argv[1] &&
	(await import('node:fs/promises').then(async ({ realpath }) => {
		const { fileURLToPath } = await import('node:url')
		try {
			return (await realpath(process.argv[1])) === (await realpath(fileURLToPath(import.meta.url)))
		} catch {
			return false
		}
	}))

if (isEntrypoint) {
	process.exitCode = await main(process.argv.slice(2))
}
