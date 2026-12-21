// Claude Code, Cursor and Factory plan usage plus Baseten spend and Vercel credits (via fx), between the agents list and the footer.

import { Buffer } from 'buffer'
import { v_flex, h_flex } from 'gpui-base'
import { View, div, image, svg } from 'gpui-kit'
import { theme, layout, run, exec, home, readTextFile } from 'herdr'
import { readBasetenKey, readBaseten } from './baseten-usage.js'
import { readFactoryKey, readFactory } from './factory-usage.js'
import { readFxCredits } from './fx-usage.js'

// Written by claude/statusline.sh on every Claude Code status line refresh.
const CLAUDE_CACHE = '.cache/claude-usage.json'
const CURSOR_DB = 'Library/Application Support/Cursor/User/globalStorage/state.vscdb'
const CURSOR_CLI_AUTH = '.cursor/auth.json'
const CURSOR_ORIGIN = 'https://cursor.com'
const CLAUDE_POLL_MS = 60 * 1000
const CURSOR_POLL_MS = 12 * 60 * 1000
const FACTORY_POLL_MS = 12 * 60 * 1000
const FX_POLL_MS = 12 * 60 * 1000
// Baseten updates usage hourly.
const BASETEN_POLL_MS = 15 * 60 * 1000
// From here the bar turns the blocked color.
const WARN_PCT = 80
// The layout block this box sizes to fit, and the top border it draws outside its content.
const BLOCK_ID = 'usage'
const BORDER = 1
const FOLDED_KEY = 'usage.folded'
// Room under the last meter before the performance box below.
const LIST_BOTTOM = 12

function find(node, id) {
	if (node?.id === id) return node
	for (const child of node?.children ?? []) {
		const found = find(child, id)
		if (found) return found
	}
	return null
}

// The sidebar's rail goes by its width, as in the shipped agents mod.
const narrow = () => (find(layout(), 'sidebar')?.size?.px ?? Infinity) < 160

const pct = (n) => (n == null ? '–' : `${Math.floor(n)}%`)

/**
 * Format dollars short enough for the rail: "$4.20", "$420", "$4.2k".
 * @param {number} n Dollars.
 * @returns {string} The formatted amount.
 */
const money = (n) => (n < 100 ? `$${n.toFixed(2)}` : n < 1000 ? `$${Math.round(n)}` : `$${(n / 1000).toFixed(1)}k`)

/**
 * A meter's compact reading for the folded header and the rail, with `*` when stale.
 * @param {object} m A meter with `w.used` or a preformatted `amount`.
 * @returns {string} The compact reading.
 */
const short = (m) => `${m.amount ?? pct(m.w.used)}${m.stale ? '*' : ''}`

/**
 * Resolve a meter's icon name to a path inside Herdr's home.
 * @param {string} icon Either a shipped icon name or a relative path.
 * @returns {string} Path passed to `image()`.
 */
const iconPath = (icon) => (icon.includes('/') ? icon : `icons/${icon}.svg`)

const readFx = () => readFxCredits(exec)

// Providers read with a 1Password API key. `denied` names a key that authenticates but lacks access.
const KEYED = {
	factory: { label: 'Factory', short: 'F', readKey: readFactoryKey, read: readFactory, pollMs: FACTORY_POLL_MS },
	baseten: {
		label: 'Baseten',
		short: 'B',
		readKey: readBasetenKey,
		read: readBaseten,
		pollMs: BASETEN_POLL_MS,
		denied: 'no billing access',
	},
}

// "2h13m" or "4d" until an epoch-seconds reset, "" without one.
function until(resetsAt) {
	if (resetsAt == null) return ''
	const m = Math.max(0, Math.ceil((resetsAt - Date.now() / 1000) / 60))
	if (m >= 48 * 60) return `${Math.floor(m / 1440)}d`
	return m >= 60 ? `${Math.floor(m / 60)}h${m % 60}m` : `${m}m`
}

// Claude drops expired windows from status-line snapshots. Keep both meters after a reset.
function claudeWindow(w) {
	if (!w || (w.resets_at != null && w.resets_at * 1000 <= Date.now())) return { used: 0, resets_at: null }
	return { used: w.used_percentage, resets_at: w.resets_at }
}

async function readClaude() {
	const text = await readTextFile(`${home()}/${CLAUDE_CACHE}`)
	if (!text) return null
	const r = JSON.parse(text)
	if (!r.five_hour && !r.seven_day) return null
	return { five: claudeWindow(r.five_hour), week: claudeWindow(r.seven_day) }
}

// The JWT's subject and expiry, or null for a token that isn't one.
function claims(token) {
	try {
		const part = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/')
		const c = JSON.parse(Buffer.from(part + '='.repeat((4 - (part.length % 4)) % 4), 'base64').toString('utf8'))
		return typeof c.sub === 'string' && c.sub ? { sub: c.sub, exp: c.exp } : null
	} catch {
		return null
	}
}

// Cursor's access tokens, in the order Orca tries them: cursor-agent's Keychain login,
// the CLI auth file, then the desktop app's state database.
const CURSOR_TOKENS = [
	async () =>
		(await exec('security', ['find-generic-password', '-s', 'cursor-access-token', '-a', 'cursor-user', '-w'])).stdout,
	async () => JSON.parse((await readTextFile(`${home()}/${CURSOR_CLI_AUTH}`)) ?? '{}').accessToken,
	async () =>
		(
			await exec('sqlite3', [
				'-readonly',
				`${home()}/${CURSOR_DB}`,
				"select value from ItemTable where key = 'cursorAuth/accessToken'",
			])
		).stdout,
]

// The first unexpired token with a subject.
async function cursorSession() {
	for (const read of CURSOR_TOKENS) {
		const token = String((await read().catch(() => '')) ?? '').trim()
		const c = token && claims(token)
		if (c && !(c.exp && c.exp * 1000 <= Date.now())) return { token, sub: c.sub }
	}
	return null
}

// Cursor's web session cookie is "<JWT subject>::<access token>".
async function cursorGet(session, url, method = 'GET') {
	const res = await fetch(url, {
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

const seconds = (v) => {
	const n = typeof v === 'string' && /^\d+$/.test(v) ? Number(v) : v
	const ms = typeof n === 'number' ? (n > 1e12 ? n : n * 1000) : Date.parse(n)
	return Number.isFinite(ms) ? ms / 1000 : null
}

// The plan's used percentage, or null when it reports none.
function planUsed(plan) {
	if (!plan || plan.enabled === false) return null
	if (plan.totalPercentUsed != null) return Number(plan.totalPercentUsed)
	return plan.limit > 0 ? (plan.used / plan.limit) * 100 : null
}

async function readCursor() {
	const session = await cursorSession()
	if (!session) return null
	const r = await cursorGet(session, `${CURSOR_ORIGIN}/api/usage-summary`)
	if (r.isUnlimited === true) return null
	const plan = r.individualUsage?.plan
	let used = planUsed(plan),
		end = seconds(r.billingCycleEnd)
	// Unified plans, and summaries that read all zero, carry the real numbers in the dashboard's period usage.
	const buckets = [plan?.autoPercentUsed, plan?.apiPercentUsed].filter((p) => p != null)
	const zero = buckets.length > 0 && buckets.every((p) => Number(p) === 0)
	if (String(r.membershipType ?? '').startsWith('unified_') || zero) {
		const p = await cursorGet(session, `${CURSOR_ORIGIN}/api/dashboard/get-current-period-usage`, 'POST').catch(
			() => null
		)
		const periodUsed = planUsed(p?.planUsage)
		if (periodUsed != null) {
			used = periodUsed
			end = seconds(p.billingCycleEnd) ?? end
		}
	}
	return used == null ? null : { used: Math.min(100, Math.max(0, used)), resets_at: end }
}

export default class Usage extends View {
	init(_props, cx) {
		this.claude = null
		this.cursor = null
		this.fx = null
		this.pending = { claude: false, cursor: false, fx: false }
		// Per keyed provider: last reading, its time, a pending flag, and a status note.
		this.keyed = Object.fromEntries(
			Object.keys(KEYED).map((name) => [name, { value: null, updatedAt: null, pending: false, status: 'loading' }])
		)
		try {
			this.folded = Boolean(localStorage.getItem(FOLDED_KEY))
		} catch {
			this.folded = false
		}
		this.refreshAll(cx)
		cx.timer.every(CLAUDE_POLL_MS, (tickCx) => this.poll(tickCx, 'claude', readClaude))
		cx.timer.every(CURSOR_POLL_MS, (tickCx) => this.poll(tickCx, 'cursor', readCursor))
		cx.timer.every(FX_POLL_MS, (tickCx) => this.poll(tickCx, 'fx', readFx))
		for (const [name, p] of Object.entries(KEYED)) cx.timer.every(p.pollMs, (tickCx) => this.pollKeyed(tickCx, name))
	}

	/**
	 * Refresh a keyed provider without overlapping requests or logging credentials and API bodies.
	 * @param {object} context This callback's Herdr view context.
	 * @param {string} name The provider's key in `KEYED`.
	 * @returns {void}
	 */
	pollKeyed(context, name) {
		const p = KEYED[name]
		const state = this.keyed[name]
		if (state.pending) {
			context.notify()
			return
		}
		state.pending = true
		context.notify()
		context.spawn(async (cx) => {
			try {
				const key = await p.readKey(exec)
				if (!key) {
					Object.assign(state, { value: null, updatedAt: null, status: 'key needed' })
					return
				}
				state.value = await p.read(fetch, key)
				state.updatedAt = Date.now()
				state.status = null
			} catch (e) {
				const denied = p.denied && (e?.status === 401 || e?.status === 403)
				state.status = state.value ? 'stale' : denied ? p.denied : 'unavailable'
			} finally {
				state.pending = false
				cx.notify()
			}
		})
	}

	/**
	 * Refresh every usage provider without overlapping in-flight requests.
	 * @param {object} context Current Herdr view context.
	 * @returns {void}
	 */
	refreshAll(context) {
		this.poll(context, 'claude', readClaude)
		this.poll(context, 'cursor', readCursor)
		this.poll(context, 'fx', readFx)
		for (const name of Object.keys(KEYED)) this.pollKeyed(context, name)
	}

	/**
	 * Whether a keyed provider's reading is older than two refreshes or its last refresh failed.
	 * @param {string} name The provider's key in `KEYED`.
	 * @returns {boolean} True when the reading is stale.
	 */
	keyedStale(name) {
		const state = this.keyed[name]
		return (
			state.status === 'stale' || (state.updatedAt != null && Date.now() - state.updatedAt >= KEYED[name].pollMs * 2)
		)
	}

	// Keeps the last good reading when a read fails (offline, Cursor signed out).
	poll(context, field, read) {
		if (this.pending[field]) return
		this.pending[field] = true
		context.notify()
		context.spawn(async (cx) => {
			try {
				const value = await read()
				if (value) this[field] = value
			} catch (e) {
				console.log(`usage: ${field}: ${e}`)
			} finally {
				this.pending[field] = false
				cx.notify()
			}
		})
	}

	// One meter: icon, name, percentage (or amount) and reset, with a thin bar below for percentages.
	row(t, { id, icon, name, w, stale = false, amount }) {
		const used = Math.min(100, Math.max(0, w.used ?? 0))
		const reset = until(w.resets_at)
		return v_flex()
			.id(id)
			.gap(4)
			.px(8)
			.py(3)
			.child(
				h_flex()
					.gap(8)
					.items_center()
					.child(image(iconPath(icon)).size(14).flex_none())
					.child(
						div()
							.flex_1()
							.truncate()
							.text_color(t.muted)
							.child(`${name}${stale ? ' · stale' : ''}`)
					)
					.when(Boolean(reset), (el) => el.child(div().flex_none().text_size(11).text_color(t.dim).child(`↻ ${reset}`)))
					.child(
						div()
							.flex_none()
							.text_color(t.foreground)
							.child(amount ?? pct(w.used))
					)
			)
			.when(amount == null, (el) =>
				el.child(
					div()
						.w_full()
						.h(3)
						.rounded(2)
						.bg(t.border)
						.child(
							div()
								.h(3)
								.rounded(2)
								.w(`${used}%`)
								.bg(used >= WARN_PCT ? t.ansi5 : t.accent) // ansi5: the theme's orange, the board app's warning color
						)
				)
			)
	}

	// The block follows the content's height: header and meters, or the header alone when folded.
	fit(height) {
		const px = Math.ceil(height) + BORDER
		const block = find(layout(), BLOCK_ID)
		if (block && block.size?.px !== px) run('layout.resize', { id: BLOCK_ID, px })
	}

	toggle() {
		this.folded = !this.folded
		try {
			localStorage.setItem(FOLDED_KEY, this.folded ? '1' : '')
		} catch {}
	}

	render() {
		const t = theme()
		const { factory, baseten } = this.keyed
		// Providers without a reading show their status instead: still loading, missing key, or failed.
		const notes = Object.entries(KEYED)
			.filter(([name]) => !this.keyed[name].value && this.keyed[name].status)
			.map(([name, p]) => ({ ...p, status: this.keyed[name].status }))
		const meters = [
			this.claude?.five && { id: 'claude-5h', icon: 'claude', name: 'Claude 5h', w: this.claude.five },
			this.claude?.week && { id: 'claude-7d', icon: 'claude', name: 'Claude 7d', w: this.claude.week },
			this.cursor && { id: 'cursor', icon: 'cursor', name: 'Cursor', w: this.cursor },
			...(factory.value ?? []).map((m) => ({ ...m, icon: 'agent', stale: this.keyedStale('factory') })),
			baseten.value && {
				id: 'baseten',
				icon: 'program',
				name: 'Baseten month',
				w: { resets_at: baseten.value.resets_at },
				amount: money(baseten.value.spend),
				stale: this.keyedStale('baseten'),
			},
			this.fx?.balance != null && {
				id: 'fx-credits',
				icon: 'mods/agent-launch/fx.png',
				name: 'Vercel credits',
				w: {},
				amount: money(this.fx.balance),
			},
			this.fx?.tokenPass && {
				id: 'fx-token-pass',
				icon: 'mods/agent-launch/fx.png',
				name: 'Vercel pass',
				w: { resets_at: this.fx.tokenPass.resets_at },
				amount: money(this.fx.tokenPass.remaining),
			},
			this.fx?.tokenPass?.window && {
				id: 'fx-token-pass-5h',
				icon: 'mods/agent-launch/fx.png',
				name: 'Vercel pass 5h',
				w: this.fx.tokenPass.window,
			},
		].filter(Boolean)
		const root = v_flex().size_full().min_h(0).bg(t.chrome).border_t(1).border_color(t.border).text_size(12.5)
		// Natural height, never stretched by the block, so its size is what the block should be.
		const content = v_flex()
			.id('usage-content')
			.flex_none()
			.w_full()
			.on_size_change((size) => this.fit(size.height))
		if (narrow()) {
			const rail = content
				.items_center()
				.py(8)
				.gap(6)
				.children(
					meters.map((m) =>
						v_flex()
							.id(m.id)
							.items_center()
							.gap(2)
							.child(image(iconPath(m.icon)).size(14))
							.child(div().text_size(10).text_color(t.dim).child(short(m)))
					)
				)
			return root.child(
				rail.children(
					notes.map((n) =>
						div()
							.text_size(10)
							.text_color(t.dim)
							.child(`${n.short}: ${n.status === 'key needed' ? 'key' : n.status === 'loading' ? '…' : '!'}`)
					)
				)
			)
		}
		const anyPending =
			Object.values(this.pending).some(Boolean) || Object.values(this.keyed).some((state) => state.pending)
		const fold = h_flex()
			.id('usage-fold')
			.flex_1()
			.min_w(0)
			.h_full()
			.items_center()
			.gap(6)
			.hover((s) => s.text_color(t.foreground))
			.on_click((_e, cx) => {
				this.toggle()
				cx.notify()
			})
			.child(svg(`mods/workspace-chrome/${this.folded ? 'chevron-right' : 'chevron-down'}.svg`).size(12))
			.child(div().text_size(11.5).font_medium().child('Usage'))
		const refresh = div()
			.id('usage-refresh')
			.size(20)
			.flex_none()
			.flex()
			.items_center()
			.justify_center()
			.rounded(4)
			.text_size(12)
			.text_color(t.dim)
			.hover((s) => s.bg(t.hover).text_color(t.foreground))
			.tooltip('Refresh usage')
			.on_click((_e, cx) => {
				this.refreshAll(cx)
			})
			.child(
				anyPending ? svg('mods/workspace-chrome/spinner.svg').size(11).text_color(t.dim).spin(900) : div().child('↻')
			)
		const header = h_flex()
			.id('usage-header')
			.px(16)
			.h(41)
			.pt(14)
			.pb(5)
			.flex_none()
			.items_center()
			.gap(6)
			.text_color(t.dim)
			.child(fold)
			.when(this.folded && meters.length > 0, (el) =>
				el.child(div().truncate().text_size(11).child(meters.map(short).join(' · ')))
			)
			.when(!this.folded, (el) => el.child(refresh))
		return root.child(
			content
				.child(header)
				.when(!this.folded && meters.length === 0, (el) =>
					el.child(div().px(16).pb(10).text_size(12).text_color(t.dim).child('No usage yet.'))
				)
				.when(!this.folded && meters.length > 0, (el) =>
					el.child(
						v_flex()
							.px(8)
							.pb(LIST_BOTTOM)
							.gap(2)
							.children(meters.map((m) => this.row(t, m)))
					)
				)
				.children(notes.map((n) => div().px(16).pb(8).text_size(11).text_color(t.dim).child(`${n.label}: ${n.status}`)))
		)
	}
}
