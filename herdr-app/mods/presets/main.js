// Buttons that type a preset (a slash command) into the focused terminal, under the agents list.
// With auto-submit on, they press Enter after it.

import { v_flex, h_flex } from 'gpui-base'
import { View, div, svg } from 'gpui-kit'
import { theme, layout, run, focused, notify, props, settings } from 'herdr'

// Used when the layout block gives no `presets` prop.
const DEFAULT_PRESETS = [
	'/auto-commit',
	'/auto-pr',
	'/bump-version',
	'/changelog-release',
	'/close-worktree',
	'/main-switch',
	'/mk-branch',
]
// The layout block this box sizes to fit, and the top border it draws outside its content.
const BLOCK_ID = 'presets'
const BORDER = 1
const FOLDED_KEY = 'presets.folded'
const SUBMIT_KEY = 'presets.submit'
// Room under the last row of buttons, as under the usage meters.
const LIST_BOTTOM = 16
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
 * One character as a key in keys.json syntax.
 * @param {string} ch The character.
 * @returns {string} The key name.
 */
const keyOf = (ch) => (ch === ' ' ? 'space' : ch)

/**
 * Read a remembered flag.
 * @param {string} key The localStorage key.
 * @returns {boolean} The flag, false when unset or unreadable.
 */
const readFlag = (key) => {
	try {
		return Boolean(localStorage.getItem(key))
	} catch {
		return false
	}
}

/**
 * Remember a flag.
 * @param {string} key The localStorage key.
 * @param {boolean} on The flag.
 * @returns {void}
 */
const writeFlag = (key, on) => {
	try {
		localStorage.setItem(key, on ? '1' : '')
	} catch {}
}

/**
 * Type text into the focused terminal. Without submit it leaves Enter to the person, so they can add arguments first.
 * @param {string} text The preset text.
 * @param {boolean} submit Whether to press Enter after the text.
 * @returns {void}
 */
const insert = (text, submit) => {
	const terminal = focused()?.terminal
	if (!terminal) {
		notify({ title: 'No terminal focused', body: 'Click a terminal, then pick a preset.', level: 'warning' })
		return
	}
	for (const ch of text) run('terminal.send_key', { keys: keyOf(ch), terminal })
	if (submit) run('terminal.send_key', { keys: 'enter', terminal })
	run('pane.focus', { terminal })
}

export default class Presets extends View {
	init() {
		this.folded = readFlag(FOLDED_KEY)
		this.submit = readFlag(SUBMIT_KEY)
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
		writeFlag(FOLDED_KEY, this.folded)
	}

	/**
	 * Turn auto-submit on or off and remember it.
	 * @returns {void}
	 */
	toggleSubmit() {
		this.submit = !this.submit
		writeFlag(SUBMIT_KEY, this.submit)
	}

	render() {
		const t = theme()
		const root = v_flex().size_full().min_h(0).bg(t.chrome).border_t(1).border_color(t.border).text_size(12.5)
		if (narrow()) return root
		const mono = settings().font_family ?? 'JetBrains Mono'
		const presets = (props()?.presets ?? DEFAULT_PRESETS).toSorted((a, b) => a.localeCompare(b))
		// The fold and the checkbox are siblings, so a checkbox click never folds the box.
		const fold = h_flex()
			.id('presets-fold')
			.flex_1()
			.h_full()
			.items_center()
			.gap(6)
			.hover((s) => s.text_color(t.foreground))
			.on_click((_e, cx) => {
				this.toggle()
				cx.notify()
			})
			.child(svg(`mods/workspace-chrome/${this.folded ? 'chevron-right' : 'chevron-down'}.svg`).size(12))
			.child(div().text_size(11.5).font_medium().child('Presets'))
		const box = div()
			.size(12)
			.flex()
			.items_center()
			.justify_center()
			.rounded(3)
			.border(1)
			.border_color(this.submit ? t.accent : t.input)
			.when(this.submit, (el) =>
				el.bg(t.accent).text_color(t.accent_foreground).child(svg('mods/workspace-chrome/check.svg').size(10))
			)
		const autoSubmit = h_flex()
			.id('presets-submit')
			.flex_none()
			.items_center()
			.gap(6)
			.text_size(11)
			.hover((s) => s.text_color(t.foreground))
			.on_click((_e, cx) => {
				this.toggleSubmit()
				cx.notify()
			})
			.child(box)
			.child('Auto-submit')
		const header = h_flex()
			.id('presets-header')
			.px(16)
			.h(41)
			.pt(14)
			.pb(5)
			.flex_none()
			.items_center()
			.gap(6)
			.text_color(t.dim)
			.child(fold)
			.when(!this.folded, (el) => el.child(autoSubmit))
		// One button per line, each the column's full width.
		const buttons = v_flex()
			.gap(4)
			.px(16)
			.pb(LIST_BOTTOM)
			.children(
				presets.map((text, i) =>
					div()
						.id(`preset-${i}`)
						.h(24)
						.px(8)
						.flex()
						.items_center()
						.rounded(5)
						.bg(t.raised)
						.font_family(mono)
						.text_size(12)
						.text_color(t.muted)
						.hover((s) => s.bg(t.hover).text_color(t.foreground))
						.on_click(() => insert(text, this.submit))
						.child(text)
				)
			)
		// Natural height, never stretched by the block, so its size is what the block should be.
		return root.child(
			v_flex()
				.id('presets-content')
				.flex_none()
				.w_full()
				.on_size_change((size) => this.fit(size.height))
				.child(header)
				.when(!this.folded, (el) => el.child(buttons))
		)
	}
}
