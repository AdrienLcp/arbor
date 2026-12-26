/** What a key press asks for, wherever the visitor is on the tree. */
export type Shortcut = 'close' | 'redo' | 'undo'

/** Where the keys belong to what has the focus: a field takes back its own typing, a dialog closes itself. */
const OWN_KEYS =
  'textarea, select, [contenteditable="true"], [role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"]'

const isTakenBy = (target: EventTarget | null, shortcut: Shortcut) => {
  if (!(target instanceof Element)) return false
  if (target.closest(OWN_KEYS) !== null) return true
  // An empty field has nothing to clear with Escape: the search keeps the focus once someone is found.
  return (
    target instanceof HTMLInputElement &&
    !(shortcut === 'close' && target.value === '')
  )
}

/** Ctrl+Z, then Ctrl+Y or Ctrl+Shift+Z, Command on a Mac; Escape closes. */
export const shortcutOf = (event: KeyboardEvent): Shortcut | null => {
  if (event.defaultPrevented || event.altKey) return null
  const key = event.key.toLowerCase()
  const isCommand = event.ctrlKey || event.metaKey
  const shortcut =
    key === 'escape' && !isCommand
      ? 'close'
      : isCommand && key === 'z'
        ? event.shiftKey
          ? 'redo'
          : 'undo'
        : isCommand && key === 'y'
          ? 'redo'
          : null
  return shortcut === null || isTakenBy(event.target, shortcut)
    ? null
    : shortcut
}
