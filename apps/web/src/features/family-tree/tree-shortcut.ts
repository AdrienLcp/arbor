/** What a key press asks for, wherever the visitor is on the tree. */
export type Shortcut =
  'add' | 'close' | 'fit' | 'redo' | 'search' | 'undo' | 'zoomIn' | 'zoomOut'

/** The keys pressed on their own, as their button's tooltip names them. */
export const SHORTCUT_KEYS = {
  add: 'N',
  fit: '0',
  search: '/',
  zoomIn: '+',
  zoomOut: '-'
} as const

/** Where the keys belong to what has the focus: a field takes back its own typing, a dialog closes itself. */
const OWN_KEYS =
  'textarea, select, [contenteditable="true"], [role="dialog"], [role="alertdialog"], [role="menu"], [role="listbox"]'

/** A closed list picks its option from the letters typed on it. */
const PICKS_BY_TYPING = '[aria-haspopup="listbox"]'

const isTakenBy = (target: EventTarget | null, shortcut: Shortcut) => {
  if (!(target instanceof Element)) return false
  if (target.closest(OWN_KEYS) !== null) return true
  if (shortcut in SHORTCUT_KEYS && target.closest(PICKS_BY_TYPING) !== null)
    return true
  // An empty field has nothing to clear with Escape: the search keeps the focus once someone is found.
  return (
    target instanceof HTMLInputElement &&
    !(shortcut === 'close' && target.value === '')
  )
}

const commandOf = ({
  key,
  shiftKey
}: Pick<KeyboardEvent, 'key' | 'shiftKey'>): Shortcut | null => {
  switch (key.toLowerCase()) {
    case 'y':
      return 'redo'
    case 'z':
      return shiftKey ? 'redo' : 'undo'
    default:
      return null
  }
}

const singleKeyOf = (key: string): Shortcut | null => {
  switch (key.toUpperCase()) {
    case 'ESCAPE':
      return 'close'
    case SHORTCUT_KEYS.add:
      return 'add'
    case SHORTCUT_KEYS.fit:
      return 'fit'
    case SHORTCUT_KEYS.search:
      return 'search'
    // The key that carries "+" gives "=" without Shift.
    case '=':
    case SHORTCUT_KEYS.zoomIn:
      return 'zoomIn'
    case SHORTCUT_KEYS.zoomOut:
      return 'zoomOut'
    default:
      return null
  }
}

/** Ctrl+Z, then Ctrl+Y or Ctrl+Shift+Z, Command on a Mac; Escape closes; `SHORTCUT_KEYS` for the rest. */
export const shortcutOf = (event: KeyboardEvent): Shortcut | null => {
  if (event.defaultPrevented || event.altKey) return null
  const shortcut =
    event.ctrlKey || event.metaKey ? commandOf(event) : singleKeyOf(event.key)
  return shortcut === null || isTakenBy(event.target, shortcut)
    ? null
    : shortcut
}
