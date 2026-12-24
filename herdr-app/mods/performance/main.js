// Pull request counts opened today and this week (since Monday) on GitHub and Tangled, under the usage box.

import { v_flex, h_flex } from 'gpui-base'
import { View, div, svg } from 'gpui-kit'
import { checking, exec, layout, run, settings, theme, window } from 'herdr'
import { readGithubPulls, readTangledPulls, summarizePullDates } from './pr-counts.js'

const POLL_MS = 5 * 60 * 1000
// A run older than this is treated as lost, so a dropped spawn can't pin the spinner.
const PENDING_LIMIT_MS = 90 * 1000
// The layout block this box sizes to fit, and the top border it draws outside its content.
const BLOCK_ID = 'performance'
const BORDER = 1
const FOLDED_KEY = 'performance.folded'
// Room under the last row, so it clears the window edge like the footer beside it.
const LIST_BOTTOM = 20
// Below this sidebar width the shipped mods draw a compact rail.
const RAIL_PX = 160
const COL_WIDTH = 44

const SOURCES = [
	{ key: 'github', label: 'GitHub', short: 'GH', icon: 'icons/gh.svg', read: readGithubPulls },
	{ key: 'tangled', label: 'Tangled', short: 'TG', icon: 'mods/performance/tangled.svg', read: readTangledPulls },
]

/**
 * Find a layout node by id.
 * @param {object} node The layout node to search from.
 * @param {string} id The node id.
 * @returns {object | null} The node, or null.
 */
const find = (node, id) => {
	if (node?.id === id) return node
	for (const child of node?.children ?? []) {
		const found = find(child, id)
		if (found) return found
	}
	return null
}

/**
 * Whether the sidebar is folded to its compact rail, as the shipped agents mod decides it.
 * @returns {boolean} True on the rail.
 */
const narrow = () => (find(layout(), 'sidebar')?.size?.px ?? Number.POSITIVE_INFINITY) < RAIL_PX

/**
 * Read the remembered fold state.
 * @returns {boolean} True when folded.
 */
const readFolded = () => {
	try {
		return Boolean(localStorage.getItem(FOLDED_KEY))
	} catch {
		return false
	}
}

/**
 * Remember the fold state.
 * @param {boolean} on Whether the box is folded.
 * @returns {void}
 */
const writeFolded = (on) => {
	try {
		localStorage.setItem(FOLDED_KEY, on ? '1' : '')
	} catch {}
}

/**
 * Whether a source's reading is stale (last refresh failed or older than two poll cycles).
 * @param {{ status: string | null, updatedAt: number | null }} state Source state.
 * @returns {boolean} True when stale.
 */
const isStale = (state) =>
	state.status === 'stale' || (state.updatedAt != null && Date.now() - state.updatedAt >= POLL_MS * 2)

export default class Performance extends View {
	init(_props, cx) {
		this.sources = Object.fromEntries(
			SOURCES.map((source) => [
				source.key,
				{ dates: null, isPartial: false, updatedAt: null, pending: false, pendingSince: null, status: 'loading' },
			])
		)
		this.folded = readFolded()
		this.paused = false
		if (checking()) return
		this.refreshAll(cx)
		cx.timer.every(POLL_MS, (tickCx) => {
			if (window()?.visible === false) {
				this.paused = true
				return
			}
			this.refreshAll(tickCx)
		})
	}

	/**
	 * Refresh both GitHub and Tangled PR counts.
	 * @param {object} context Current Herdr view context.
	 * @returns {void}
	 */
	refreshAll(context) {
		for (const source of SOURCES) this.pollSource(context, source)
	}

	/**
	 * Poll one source without overlapping in-flight runs; keeps the last reading on failure.
	 * @param {object} context Current Herdr view context.
	 * @param {{ key: string, read: Function }} source Source descriptor.
	 * @returns {void}
	 */
	pollSource(context, source) {
		const state = this.sources[source.key]
		if (state.pending && Date.now() - state.pendingSince < PENDING_LIMIT_MS) return
		const runId = Symbol(source.key)
		state.runId = runId
		state.pending = true
		state.pendingSince = Date.now()
		context.notify()
		context.spawn(async (spawnCx) => {
			try {
				const result = await source.read(exec, new Date())
				if (state.runId !== runId) return
				state.dates = result.dates
				state.isPartial = Boolean(result.isPartial)
				state.updatedAt = Date.now()
				state.status = null
			} catch (error) {
				if (state.runId !== runId) return
				console.log(`performance: ${source.key}: ${error}`)
				state.status = state.dates ? 'stale' : 'unavailable'
			} finally {
				if (state.runId === runId) state.pending = false
				spawnCx.notify()
			}
		})
	}

	/**
	 * Resize the layout block to the content's natural height.
	 * @param {number} height Content height in logical px.
	 * @returns {void}
	 */
	fit(height) {
		const px = Math.ceil(height) + BORDER
		const block = find(layout(), BLOCK_ID)
		if (block && block.size?.px !== px) run('layout.resize', { id: BLOCK_ID, px })
	}

	/**
	 * Toggle folded state and persist it.
	 * @returns {void}
	 */
	toggle() {
		this.folded = !this.folded
		writeFolded(this.folded)
	}

	/**
	 * Compact `today/week` string for the folded header and the narrow rail.
	 * @param {object} source Source descriptor.
	 * @param {Date} now Current time.
	 * @returns {string} Compact reading.
	 */
	compactValue(source, now) {
		const state = this.sources[source.key]
		if (state.dates == null) return state.status === 'loading' ? '…' : '!'
		const { today, week } = summarizePullDates(state.dates, now)
		const suffix = isStale(state) ? '*' : state.isPartial ? '~' : ''
		return `${today}/${week}${suffix}`
	}

	/**
	 * Render one forge row with icon, name, today count, and week count.
	 * @param {object} t Active theme palette.
	 * @param {string} mono Monospace font family.
	 * @param {object} source Source descriptor.
	 * @param {Date} now Current time.
	 * @returns {object} Row element.
	 */
	row(t, mono, source, now) {
		const state = this.sources[source.key]
		const stale = isStale(state)
		const note = stale ? ' · stale' : state.isPartial ? ' · partial' : ''
		const counts = state.dates != null ? summarizePullDates(state.dates, now) : null
		return h_flex()
			.id(`perf-${source.key}`)
			.px(16)
			.py(3)
			.gap(6)
			.items_center()
			.child(
				h_flex()
					.flex_1()
					.min_w(0)
					.gap(7)
					.items_center()
					.child(svg(source.icon).size(13).flex_none().text_color(t.muted))
					.child(div().truncate().text_color(t.muted).child(source.label))
					.when(Boolean(note), (el) => el.child(div().flex_none().text_size(11).text_color(t.dim).child(note)))
			)
			.when(counts !== null, (el) =>
				el
					.child(
						div()
							.w(COL_WIDTH)
							.flex_none()
							.text_right()
							.font_family(mono)
							.text_size(12.5)
							.font_medium()
							.text_color(t.foreground)
							.child(String(counts.today))
					)
					.child(
						div()
							.w(COL_WIDTH)
							.flex_none()
							.text_right()
							.font_family(mono)
							.text_size(12.5)
							.font_medium()
							.text_color(t.foreground)
							.child(String(counts.week))
					)
			)
			.when(counts === null, (el) =>
				el.child(
					div()
						.w(COL_WIDTH * 2 + 6)
						.flex_none()
						.text_right()
						.text_size(11.5)
						.text_color(state.status === 'loading' ? t.dim : t.ansi5)
						.child(state.status === 'loading' ? 'loading…' : 'no data')
				)
			)
	}

	render(cx) {
		if (this.paused && window()?.visible !== false) {
			this.paused = false
			const stale = SOURCES.some((s) => {
				const updated = this.sources[s.key].updatedAt
				return updated == null || Date.now() - updated >= POLL_MS
			})
			if (stale) this.refreshAll(cx)
		}
		const t = theme()
		const mono = settings().font_family ?? 'JetBrains Mono'
		const now = new Date()
		const anyPending = SOURCES.some((s) => this.sources[s.key].pending)
		const root = v_flex().size_full().min_h(0).bg(t.chrome).border_t(1).border_color(t.border).text_size(12.5)
		const content = v_flex()
			.id('performance-content')
			.flex_none()
			.w_full()
			.on_size_change((size) => this.fit(size.height))

		if (narrow()) {
			return root.child(
				content
					.items_center()
					.py(8)
					.gap(6)
					.children(
						SOURCES.map((source) =>
							v_flex()
								.id(`perf-rail-${source.key}`)
								.items_center()
								.gap(2)
								.child(svg(source.icon).size(13).text_color(t.muted))
								.child(div().font_family(mono).text_size(10).text_color(t.dim).child(this.compactValue(source, now)))
						)
					)
			)
		}

		const fold = h_flex()
			.id('performance-fold')
			.flex_1()
			.min_w(0)
			.h_full()
			.items_center()
			.gap(6)
			.hover((s) => s.text_color(t.foreground))
			.on_click((_e, clickCx) => {
				this.toggle()
				clickCx.notify()
			})
			.child(svg(`mods/workspace-chrome/${this.folded ? 'chevron-right' : 'chevron-down'}.svg`).size(12))
			.child(div().text_size(11.5).font_medium().child('Performance'))

		const refresh = div()
			.id('performance-refresh')
			.size(20)
			.flex_none()
			.flex()
			.items_center()
			.justify_center()
			.rounded(4)
			.text_size(12)
			.text_color(t.dim)
			.hover((s) => s.bg(t.hover).text_color(t.foreground))
			.tooltip('Refresh PR counts')
			.on_click((_e, clickCx) => {
				this.refreshAll(clickCx)
			})
			.child(
				anyPending ? svg('mods/workspace-chrome/spinner.svg').size(11).text_color(t.dim).spin(900) : div().child('↻')
			)

		const summary = SOURCES.map((s) => `${s.short} ${this.compactValue(s, now)}`).join(' · ')
		const header = h_flex()
			.id('performance-header')
			.px(16)
			.h(41)
			.pt(14)
			.pb(5)
			.flex_none()
			.items_center()
			.gap(6)
			.text_color(t.dim)
			.child(fold)
			.when(this.folded, (el) => el.child(div().truncate().font_family(mono).text_size(11).child(summary)))
			.when(!this.folded, (el) => el.child(refresh))

		const columns = h_flex()
			.px(16)
			.pb(3)
			.gap(6)
			.items_center()
			.text_size(11)
			.text_color(t.dim)
			.child(div().flex_1().child('PRs opened'))
			.child(div().w(COL_WIDTH).flex_none().text_right().child('Today'))
			.child(div().w(COL_WIDTH).flex_none().text_right().child('Week'))

		return root.child(
			content.child(header).when(!this.folded, (el) =>
				el.child(
					v_flex()
						.pb(LIST_BOTTOM)
						.gap(1)
						.child(columns)
						.children(SOURCES.map((source) => this.row(t, mono, source, now)))
				)
			)
		)
	}
}
