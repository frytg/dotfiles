import { h_flex } from 'gpui-base'
import { View, div, svg } from 'gpui-kit'
import { spaces, agents, theme, run, window, keys, updates } from 'herdr'

function formatShortcut(keys, mac) {
	const labels = mac
		? { control: '⌃', alt: '⌥', shift: '⇧', platform: '⌘', function: 'Fn' }
		: { control: 'Ctrl', alt: 'Alt', shift: '⇧', platform: 'Super', function: 'Fn' }
	const modifier = new Map([
		['ctrl', 'control'],
		['alt', 'alt'],
		['shift', 'shift'],
		['fn', 'function'],
		['cmd', 'platform'],
		['super', 'platform'],
		['win', 'platform'],
		['secondary', mac ? 'platform' : 'control'],
	])
	const keyLabels = new Map([
		...Object.entries(labels),
		['escape', 'Esc'],
		['pageup', 'Page Up'],
		['pagedown', 'Page Down'],
	])
	const lowerAscii = (text) => text.replace(/[A-Z]/g, (letter) => letter.toLowerCase())

	return (keys ?? '')
		.split(/\p{White_Space}+/u)
		.filter(Boolean)
		.map((stroke) => {
			const parts = stroke.split('-')
			const held = new Set()
			let key
			for (let i = 0; i < parts.length; i++) {
				const part = parts[i]
				const lower = lowerAscii(part)
				const mod = modifier.get(lower)
				if (mod) {
					held.add(mod)
				} else if (i === parts.length - 1) {
					if (/^[A-Z]$/.test(part)) held.add('shift')
					key = lower
				} else if (parts[i + 1] === '' && stroke.endsWith('-')) {
					key = '-'
					break
				} else if (parts[i + 1].length > 1 && parts[i + 1].startsWith('>')) {
					key = part
					i++
				} else {
					return stroke
				}
			}
			// A modifier-only stroke presses the first held key in GPUI's priority order.
			if (key === undefined) {
				key = ['shift', 'control', 'alt', 'platform', 'function'].find((mod) => held.has(mod))
				if (key === undefined) return stroke
				held.delete(key)
			}
			const first = [...key][0] ?? ''
			const label = keyLabels.get(key) ?? first.toUpperCase() + key.slice(first.length)
			return [
				...Object.keys(labels)
					.filter((mod) => held.has(mod))
					.map((mod) => labels[mod]),
				label,
			].join(mac ? '' : ' ')
		})
		.join(', ')
}

export default class WorkspaceStatus extends View {
	// The palette key as actually bound, not a hardcoded one; without a
	// binding the hint stays useful ("commands") instead of lying.
	hint(t) {
		const b = keys().find((k) => k.section === 'global' && k.action === 'app.palette')
		const key = formatShortcut(b?.keys, window()?.platform === 'macos')
		return key ? `${key}  commands` : 'commands'
	}

	/**
	 * A button from the old sidebar footer: icon, label and an optional dot.
	 * @param {object} t the theme
	 * @param {string} id element id
	 * @param {string} icon a `workspace-chrome` icon name
	 * @param {string} text the label
	 * @param {() => void} action what a click runs
	 * @param {boolean} dot show the accent dot (an update is ready)
	 * @returns {object} the button
	 */
	action(t, id, icon, text, action, dot = false) {
		return h_flex()
			.id(id)
			.h(20)
			.px(6)
			.gap(6)
			.items_center()
			.rounded(5)
			.cursor_pointer()
			.hover((s) => s.bg(t.selected).text_color(t.foreground))
			.on_click(action)
			.child(svg(`mods/workspace-chrome/${icon}.svg`).size(13))
			.child(text)
			.when(dot, (el) => el.child(div().size(6).rounded(3).bg(t.accent)))
	}

	render() {
		const t = theme()
		const space = spaces().find((s) => s.active)
		const list = agents()
		const needs = list.filter((a) => a.status === 'blocked').length
		const label = (icon, text) =>
			h_flex()
				.gap(6)
				.items_center()
				.child(svg(`mods/workspace-chrome/${icon}.svg`).size(13))
				.child(text)
		return h_flex()
			.size_full()
			.px(14)
			.gap(16)
			.items_center()
			.bg(t.canvas)
			.text_size(11.8)
			.text_color(t.muted)
			.child(
				h_flex()
					.gap(2)
					.items_center()
					.child(
						this.action(
							t,
							'status-settings',
							'settings',
							'Settings',
							() => run('app.settings'),
							Boolean(updates().app.ready)
						)
					)
					.child(
						this.action(t, 'status-add-machine', 'plus', 'Add machine', () => run('mod.open', { name: 'machine-add' }))
					)
			)
			.child(div().w(1).h(12).bg(t.border))
			.child(label(space?.machine ? 'server' : 'monitor', space?.machine ?? 'This computer'))
			.when(Boolean(space?.branch), (el) => el.child(label('branch', space.branch)))
			.child(
				h_flex()
					.gap(6)
					.items_center()
					.child(div().size(6).rounded(3).bg(t.dim))
					.child(`${list.length} ${list.length === 1 ? 'agent' : 'agents'}`)
					.when(needs > 0, (el) =>
						el.child(
							div()
								.text_color(t.blocked)
								.child(`· ${needs} ${needs === 1 ? 'needs' : 'need'} you`)
						)
					)
			)
			.child(div().flex_1())
			.child(
				div()
					.id('palette')
					.text_color(t.dim)
					.on_click(() => run('app.palette'))
					.child(this.hint(t))
			)
	}
}
