// Issues panel: the open issues of the focused pane's repo, and a button that starts an agent on one in a new worktree.

import { v_flex, h_flex, Scrollbar, TextView } from 'gpui-base'
import { View, div, svg, image } from 'gpui-kit'
import {
	appHome,
	checking,
	exec,
	focused,
	home,
	layout,
	notify,
	panes,
	props,
	readTextFile,
	run,
	settings,
	spaces,
	theme,
	window,
} from 'herdr'
import {
	findRepo,
	LIST_LIMIT,
	listIssues,
	newIssueUrl,
	sortIssues,
	startTask,
	taskWorktrees,
	whoami,
	worktreeRoot,
} from './task.js'

// Used when the layout block gives no `agents` prop. The first one is what Start runs.
const DEFAULT_AGENTS = [
	{ name: 'claude', argv: ['claude'], icon: 'icons/claude.svg' },
	{ name: 'fx', argv: ['fx'], icon: 'mods/agent-launch/fx.png' },
	{ name: 'droid', argv: ['droid'], icon: 'mods/agent-launch/droid.png' },
]
// The layout nodes that decide whether this panel is on screen.
const PANEL_ID = 'panel'
const STACK_ID = 'panel-body'
const BLOCK_ID = 'issues'
// Worktrees are a local git call; issues are a network call, so they refresh less often.
const TICK_MS = 5000
const ISSUES_MAX_AGE_MS = 120_000
const MAX_LABELS = 3
const MINUTE = 60
const HOUR = 3600
const DAY = 86_400
const MONTH = 30 * DAY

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
 * Whether the panel is on screen. A hidden copy keeps its timers, so it must not poll.
 * @returns {boolean} True when shown, or when the layout has no such panel.
 */
const shown = () => {
	const root = layout()
	return !find(root, PANEL_ID)?.hidden && (find(root, STACK_ID)?.active ?? BLOCK_ID) === BLOCK_ID
}

/**
 * The focused pane's folder and machine, falling back to the active space's, as the Changes panel picks it.
 * @returns {{ cwd: string | undefined, on: string | null }} Where the panel looks.
 */
const location = () => {
	const space = spaces().find((s) => s.active)
	const focus = focused()
	const pane = focus?.pane ? panes().find((p) => p.pane === focus.pane) : null
	const block = focus?.pane === null
	const on = block ? (focus.terminal?.includes('/') ? focus.terminal.split('/')[0] : null) : (space?.machine ?? null)
	return { cwd: pane?.cwd || focus?.cwd || space?.folder, on }
}

/**
 * Short age, such as `3d`.
 * @param {number} created Creation time in epoch milliseconds.
 * @returns {string} The age.
 */
const age = (created) => {
	const seconds = (Date.now() - created) / 1000
	if (seconds < HOUR) return `${Math.max(1, Math.round(seconds / MINUTE))}m`
	if (seconds < DAY) return `${Math.round(seconds / HOUR)}h`
	if (seconds < 2 * MONTH) return `${Math.round(seconds / DAY)}d`
	return `${Math.round(seconds / MONTH)}mo`
}

/**
 * The local space whose first terminal is inside a worktree.
 * @param {string} path The worktree's path.
 * @param {object[]} spaceList `spaces()`, read once per render.
 * @param {object[]} paneList `panes()`, read once per render.
 * @returns {object | undefined} The space.
 */
const spaceAt = (path, spaceList, paneList) =>
	spaceList.find((space) => {
		if (space.machine) return false
		const tabs = new Set(space.tabs.map((tab) => tab.id))
		const at = paneList.find((pane) => tabs.has(pane.tab) && pane.cwd)?.cwd || space.folder
		return at === path || at?.startsWith(`${path}/`)
	})

export default class Issues extends View {
	/**
	 * Set up the state and the refresh timer.
	 * @param {object} _props Unused.
	 * @param {object} cx The view context.
	 * @returns {void}
	 */
	init(_props, cx) {
		this.key = null // the location the panel last resolved
		this.repo = null
		this.reason = '' // why there is no repo to show
		this.lists = new Map() // main checkout → { issues, at, loading, error }
		this.trees = new Map() // main checkout → worktree path by issue number
		this.accounts = {} // forge → signed-in account
		this.opened = null // the expanded issue
		this.picking = null // the issue whose agent choice is open
		this.starting = new Map() // issue → agent name
		this.errors = new Map() // issue → why its start failed
		this.busy = new Set() // main checkouts with a start in progress
		if (checking()) return
		cx.timer.every(TICK_MS, (cx) => this.tick(cx))
	}

	/**
	 * Refresh what went stale, only while the panel is on screen in the active window.
	 * @param {object} cx The view context.
	 * @returns {void}
	 */
	tick(cx) {
		const state = window()
		if (!state?.active || !state.visible || !shown()) return
		this.follow(cx)
		const repo = this.repo
		if (!repo) return
		cx.spawn(async (cx) => this.loadTrees(repo, cx))
		cx.spawn(async (cx) => this.loadIssues(repo, cx))
	}

	/**
	 * Switch to the focused pane's repo when it changed.
	 * @param {object} cx The view context.
	 * @returns {void}
	 */
	follow(cx) {
		const at = location()
		const key = JSON.stringify(at)
		if (checking() || key === this.key) return
		this.key = key
		cx.spawn(async (cx) => {
			let repo = null
			let reason = ''
			try {
				if (at.on) throw new Error('Issues work for spaces on this computer')
				if (!at.cwd) throw new Error('No folder')
				repo = await findRepo(exec, at.cwd)
			} catch (error) {
				reason = error.message
			}
			if (this.key !== key) return
			this.repo = repo
			this.reason = reason
			cx.notify()
			if (repo) await Promise.all([this.loadTrees(repo, cx), this.loadIssues(repo, cx)])
		})
	}

	/**
	 * Read which issues have a task worktree.
	 * @param {object} repo The repo.
	 * @param {object} cx The calling task's context.
	 * @returns {Promise<void>}
	 */
	async loadTrees(repo, cx) {
		try {
			const trees = await taskWorktrees(exec, repo)
			const before = this.trees.get(repo.main)
			this.trees.set(repo.main, trees)
			if (JSON.stringify([...trees]) !== JSON.stringify([...(before ?? [])])) cx.notify()
		} catch {} // keep the last answer; starting over an existing worktree still fails in git
	}

	/**
	 * Load a repo's issues, unless they are fresh or on their way.
	 * @param {object} repo The repo.
	 * @param {object} cx The calling task's context.
	 * @param {boolean} [force] Load even when fresh.
	 * @returns {Promise<void>}
	 */
	async loadIssues(repo, cx, force = false) {
		const list = this.lists.get(repo.main) ?? { issues: [], at: 0, loading: false, error: '' }
		this.lists.set(repo.main, list)
		if (list.loading || (!force && Date.now() - list.at < ISSUES_MAX_AGE_MS)) return
		list.loading = true
		cx.notify()
		try {
			this.accounts[repo.forge] ??= await whoami(exec, repo.forge)
			list.issues = sortIssues(await listIssues(exec, repo), this.accounts[repo.forge])
			list.error = ''
			list.loaded = true
		} catch (error) {
			list.error = error.message
		}
		list.at = Date.now()
		list.loading = false
		cx.notify()
	}

	/**
	 * Start an agent on an issue in a new worktree. The shown space stays, and the new one appears in the sidebar.
	 * @param {object} repo The issue's repo.
	 * @param {object} issue The issue.
	 * @param {{ name: string, argv: string[] }} agent The agent.
	 * @param {object} cx The view context.
	 * @returns {void}
	 */
	start(repo, issue, agent, cx) {
		if (this.starting.has(issue.url)) return
		this.starting.set(issue.url, agent.name)
		this.errors.delete(issue.url)
		this.picking = null
		cx.notify()
		cx.spawn(async (cx) => {
			// One start per repo at a time: two fetches in one checkout fight over the same ref locks.
			while (this.busy.has(repo.main)) await cx.sleep(200)
			this.busy.add(repo.main)
			try {
				const root = worktreeRoot(await readTextFile(`${appHome()}/settings.json`), home())
				await startTask(exec, { repo, issue, agent, root })
			} catch (error) {
				this.errors.set(issue.url, error.message)
				// The row shows the error; say it again when the panel moved on.
				if (this.repo?.main !== repo.main || !shown())
					notify({ title: `Couldn't start #${issue.number} in ${repo.name}`, body: error.message, level: 'error' })
			} finally {
				this.busy.delete(repo.main)
			}
			await this.loadTrees(repo, cx)
			this.starting.delete(issue.url)
			cx.notify()
		})
	}

	/**
	 * A small bordered button.
	 * @param {string} id The element id.
	 * @param {object} t The theme.
	 * @param {Function} action What a click runs.
	 * @returns {object} The button element, without content.
	 */
	button(id, t, action) {
		return h_flex()
			.id(id)
			.h(24)
			.px(8)
			.gap(5)
			.flex_none()
			.items_center()
			.rounded(6)
			.border_1()
			.border_color(t.border)
			.text_size(11)
			.text_color(t.foreground)
			.cursor_pointer()
			.hover((s) => s.bg(t.hover))
			.on_click(action)
	}

	/**
	 * A quiet text button in the panel's header.
	 * @param {string} id The element id.
	 * @param {string} label The text.
	 * @param {object} t The theme.
	 * @param {Function} action What a click runs.
	 * @returns {object} The button element.
	 */
	headerButton(id, label, t, action) {
		return div()
			.id(id)
			.flex_none()
			.px(6)
			.py(2)
			.rounded(6)
			.text_size(11)
			.text_color(t.muted)
			.cursor_pointer()
			.hover((s) => s.bg(t.hover).text_color(t.foreground))
			.on_click(action)
			.child(label)
	}

	/**
	 * The right end of a row: Start with its agent choice, the running start, or Open for an existing worktree.
	 * @param {object} repo The repo.
	 * @param {object} issue The issue.
	 * @param {object[]} agents The agents Start offers.
	 * @param {{ spaceList: object[], paneList: object[] }} live The spaces and panes of this render.
	 * @param {object} t The theme.
	 * @returns {object} The element.
	 */
	action(repo, issue, agents, live, t) {
		if (this.starting.has(issue.url))
			return h_flex()
				.h(24)
				.gap(5)
				.flex_none()
				.items_center()
				.text_size(11)
				.text_color(t.muted)
				.child(svg('mods/workspace-chrome/spinner.svg').size(12).text_color(t.working).spin(900))
				.child(`Starting ${this.starting.get(issue.url)}`)

		const path = this.trees.get(repo.main)?.get(issue.number)
		if (path) {
			const space = spaceAt(path, live.spaceList, live.paneList)
			return this.button(`open-${issue.number}`, t, () => {
				if (space) run('space.select', { id: space.id })
				else run('space.new', { folder: path, machine: '' })
			})
				.when(Boolean(space?.status), (el) => el.child(div().size(6).rounded(3).bg(t[space.status])))
				.child('Open')
		}

		const picking = this.picking === issue.url
		return h_flex()
			.flex_none()
			.gap(4)
			.child(this.button(`start-${issue.number}`, t, (_e, cx) => this.start(repo, issue, agents[0], cx)).child('Start'))
			.when(agents.length > 1, (el) =>
				el.child(
					this.button(`pick-${issue.number}`, t, (_e, cx) => {
						this.picking = picking ? null : issue.url
						cx.notify()
					})
						.px(5)
						.bg(picking ? t.selected : t.chrome)
						.child(svg('mods/files/chevron-down.svg').size(12).text_color(t.muted))
				)
			)
	}

	/**
	 * One issue: number, title, labels and age, its action, and the body when expanded.
	 * @param {object} repo The repo.
	 * @param {object} issue The issue.
	 * @param {object[]} agents The agents Start offers.
	 * @param {{ spaceList: object[], paneList: object[] }} live The spaces and panes of this render.
	 * @param {object} t The theme.
	 * @returns {object} The row element.
	 */
	row(repo, issue, agents, live, t) {
		const open = this.opened === issue.url
		const error = this.errors.get(issue.url)
		const more = issue.labels.length - MAX_LABELS
		const label = ({ name, color }) =>
			h_flex()
				.gap(4)
				.min_w(0)
				.items_center()
				.child(
					div()
						.size(6)
						.rounded(3)
						.flex_none()
						.bg(color ?? t.dim)
				)
				.child(div().max_w(110).truncate().child(name))
		return v_flex()
			.id(`issue-${issue.number}`)
			.flex_none()
			.border_b(1)
			.border_color(t.border)
			.child(
				h_flex()
					.pr(14)
					.gap(8)
					.items_center()
					.child(
						v_flex()
							.id(`toggle-${issue.number}`)
							.flex_1()
							.min_w(0)
							.pl(14)
							.py(8)
							.gap(3)
							.cursor_pointer()
							.hover((s) => s.bg(t.hover))
							.on_click((_e, cx) => {
								this.opened = open ? null : issue.url
								cx.notify()
							})
							.child(
								h_flex()
									.gap(7)
									.items_start()
									.child(
										div()
											.flex_none()
											.font_family(settings().font_family ?? 'JetBrains Mono')
											.text_size(11)
											.line_height('18px')
											.text_color(t.dim)
											.child(`#${issue.number}`)
									)
									.child(
										div()
											.flex_1()
											.min_w(0)
											.line_height('18px')
											.when(!open, (el) => el.truncate())
											.child(issue.title)
									)
							)
							.child(
								h_flex()
									.gap(8)
									.min_w(0)
									.overflow_hidden()
									.items_center()
									.text_size(11)
									.text_color(t.dim)
									.child(div().flex_none().child(age(issue.created)))
									.when(issue.mine, (el) => el.child(div().flex_none().text_color(t.accent).child('yours')))
									.children(issue.labels.slice(0, MAX_LABELS).map(label))
									.when(more > 0, (el) => el.child(div().flex_none().child(`+${more}`)))
							)
					)
					.child(this.action(repo, issue, agents, live, t))
			)
			.when(this.picking === issue.url, (el) =>
				el.child(
					h_flex()
						.px(14)
						.pb(8)
						.gap(6)
						.items_center()
						.child(div().flex_1().text_size(11).text_color(t.dim).child('Start with'))
						.children(
							agents.map((agent) =>
								this.button(`start-${issue.number}-${agent.name}`, t, (_e, cx) => this.start(repo, issue, agent, cx))
									.when(Boolean(agent.icon), (b) => b.child(image(agent.icon).size(13)))
									.child(agent.name)
							)
						)
				)
			)
			.when(Boolean(error), (el) => el.child(div().px(14).pb(8).text_size(11).text_color(t.ansi1).child(error)))
			.when(open, (el) =>
				el.child(
					v_flex()
						.px(14)
						.pb(12)
						.gap(10)
						.items_start()
						.text_size(12)
						.text_color(t.muted)
						.child(
							div()
								.w_full()
								.child(
									issue.body
										? TextView.markdown(`body-${issue.number}`, issue.body).raw_html(false).selectable(true)
										: 'No description'
								)
						)
						.child(
							this.button(`web-${issue.number}`, t, () => {
								exec('open', [issue.url])
							}).child('Open in browser')
						)
				)
			)
	}

	/**
	 * Draw the header and the issue list.
	 * @param {object} cx The view context.
	 * @returns {object} The panel.
	 */
	render(cx) {
		if (shown()) this.follow(cx)
		const t = theme()
		const { bare = false, agents = DEFAULT_AGENTS } = props() ?? {}
		const repo = this.repo
		const list = repo ? this.lists.get(repo.main) : null
		const issues = list?.issues ?? []
		// Read the spaces and panes once: every host read copies the whole list into JS.
		const live = { spaceList: spaces(), paneList: panes() }
		let empty = this.reason || 'Loading issues…'
		if (list?.error) empty = ''
		else if (list?.loaded) empty = 'No open issues'
		return v_flex()
			.id('issues')
			.size_full()
			.min_h(0)
			.overflow_hidden()
			.text_color(t.foreground)
			.text_size(13)
			.when(!bare, (el) => el.rounded(10).bg(t.background).border_1().border_color(t.border))
			.child(
				h_flex()
					.h(bare ? 32 : 42)
					.flex_none()
					.px(14)
					.gap(8)
					.items_center()
					.when(bare, (el) => el.text_size(12.5))
					.child(div().font_medium().child('Issues'))
					.when(Boolean(list?.loaded), (el) =>
						el.child(
							div()
								.px(5)
								.py(1)
								.rounded(4)
								.border_1()
								.border_color(t.border)
								.text_size(10)
								.text_color(t.muted)
								.child(`${issues.length}${issues.length === LIST_LIMIT ? '+' : ''} open`)
						)
					)
					.child(
						div()
							.flex_1()
							.min_w(0)
							.truncate()
							.text_size(11)
							.text_color(t.dim)
							.child(repo?.name ?? '')
					)
					.when(Boolean(repo), (el) =>
						el
							.child(
								this.headerButton('refresh', list?.loading ? 'Loading…' : 'Refresh', t, (_e, cx) => {
									cx.spawn(async (cx) => this.loadIssues(repo, cx, true))
									cx.spawn(async (cx) => this.loadTrees(repo, cx))
								})
							)
							.child(
								this.headerButton('new-issue', 'New issue', t, () => {
									exec('open', [newIssueUrl(repo)])
								})
							)
					)
			)
			.when(Boolean(list?.error), (el) =>
				el.child(div().px(14).py(8).text_size(11).text_color(t.ansi1).child(list.error))
			)
			.child(
				div()
					.flex_1()
					.min_h(0)
					.relative()
					.border_t(1)
					.border_color(t.border)
					.child(
						v_flex()
							.id('issues-list')
							.absolute()
							.inset_0()
							.overflow_y_scroll()
							.children(repo ? issues.map((issue) => this.row(repo, issue, agents, live, t)) : [])
							.when(!issues.length && Boolean(empty), (el) =>
								el.child(div().px(14).py(10).text_color(t.dim).child(empty))
							)
					)
					.child(Scrollbar.vertical('issues-list').absolute().inset_0())
			)
	}
}
