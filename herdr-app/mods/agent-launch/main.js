// Quick buttons above the presets box that open a new tab in the shown space running an agent.

import { v_flex, h_flex } from 'gpui-base'
import { View, div, svg, image } from 'gpui-kit'
import { theme, layout, run, spaces, props } from 'herdr'

// Used when the layout block gives no `agents` prop. Icons are paths in Herdr's home.
const DEFAULT_AGENTS = [
	{ name: 'fx', argv: ['fx'], icon: 'mods/agent-launch/fx.png' },
	{ name: 'pi', argv: ['pi'], icon: 'icons/pi.svg' },
	{ name: 'claude', argv: ['claude'], icon: 'icons/claude.svg' },
	{ name: 'droid', argv: ['droid'], icon: 'mods/agent-launch/droid.png' },
]
// The layout block this box sizes to fit, and the top border it draws outside its content.
const BLOCK_ID = 'launch'
const BORDER = 1
const FOLDED_KEY = 'agent-launch.folded'
const PER_ROW = 2
// Room under the last row of buttons, as under the presets.
const LIST_BOTTOM = 12
// Below this sidebar width the shipped mods draw a rail, and this column shrinks to nothing.
const RAIL_PX = 160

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
 * Whether the sidebar is folded to its rail, as the shipped agents mod decides it.
 * @returns {boolean} True on the rail.
 */
const narrow = () => (find(layout(), 'sidebar')?.size?.px ?? Infinity) < RAIL_PX

/**
 * Read the remembered fold state.
 * @returns {boolean} True when folded, false when unset or unreadable.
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
 * Open a new tab in the shown space that runs the agent.
 * @param {{ name: string, argv: string[] }} agent The agent to start.
 * @returns {void}
 */
const launch = (agent) => {
	const space = spaces().find((s) => s.active)
	run('tab.new', { space: space?.id, argv: agent.argv })
}

/**
 * Split a list into rows of a fixed length.
 * @param {Array} items The items.
 * @param {number} size The row length.
 * @returns {Array[]} The rows.
 */
const rows = (items, size) =>
	Array.from({ length: Math.ceil(items.length / size) }, (_, i) => items.slice(i * size, (i + 1) * size))

export default class AgentLaunch extends View {
	init() {
		this.folded = readFolded()
	}

	/**
	 * Resize the layout block to the content's natural height.
	 * @param {number} height The content height in px.
	 * @returns {void}
	 */
	fit(height) {
		const px = Math.ceil(height) + BORDER
		const block = find(layout(), BLOCK_ID)
		if (block && block.size?.px !== px) run('layout.resize', { id: BLOCK_ID, px })
	}

	/**
	 * Fold or unfold the buttons and remember it.
	 * @returns {void}
	 */
	toggle() {
		this.folded = !this.folded
		writeFolded(this.folded)
	}

	/**
	 * One launch button: the agent's icon and name.
	 * @param {{ name: string, argv: string[], icon: string }} agent The agent.
	 * @param {number} i The button index, for a stable element id.
	 * @returns {object} The button element.
	 */
	button(agent, i) {
		const t = theme()
		return h_flex()
			.id(`launch-${i}`)
			.flex_1()
			.min_w(0)
			.h(28)
			.px(8)
			.gap(7)
			.items_center()
			.rounded(5)
			.bg(t.raised)
			.text_size(12)
			.text_color(t.muted)
			.hover((s) => s.bg(t.hover).text_color(t.foreground))
			.tooltip(`New tab with ${agent.argv.join(' ')}`)
			.on_click(() => launch(agent))
			.child(image(agent.icon).size(14).flex_none())
			.child(div().truncate().child(agent.name))
	}

	render() {
		const t = theme()
		const root = v_flex().size_full().min_h(0).bg(t.chrome).border_t(1).border_color(t.border).text_size(12.5)
		if (narrow()) return root
		const agents = props()?.agents ?? DEFAULT_AGENTS
		const header = h_flex()
			.id('launch-fold')
			.px(16)
			.h(41)
			.pt(14)
			.pb(5)
			.flex_none()
			.items_center()
			.gap(6)
			.text_color(t.dim)
			.hover((s) => s.text_color(t.foreground))
			.on_click((_e, cx) => {
				this.toggle()
				cx.notify()
			})
			.child(svg(`mods/workspace-chrome/${this.folded ? 'chevron-right' : 'chevron-down'}.svg`).size(12))
			.child(div().text_size(11.5).font_medium().child('New agent tab'))
		const grid = v_flex()
			.gap(4)
			.px(16)
			.pb(LIST_BOTTOM)
			.children(
				rows(agents, PER_ROW).map((row, r) =>
					h_flex()
						.gap(4)
						.children(row.map((agent, c) => this.button(agent, r * PER_ROW + c)))
						// Keep a lone last button at half width, in line with the row above.
						.when(row.length < PER_ROW, (el) => el.child(div().flex_1()))
				)
			)
		// Natural height, never stretched by the block, so its size is what the block should be.
		return root.child(
			v_flex()
				.id('launch-content')
				.flex_none()
				.w_full()
				.on_size_change((size) => this.fit(size.height))
				.child(header)
				.when(!this.folded, (el) => el.child(grid))
		)
	}
}
