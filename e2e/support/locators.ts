import type { Page } from '@playwright/test'

/** Roles and accessible names in one place: a renamed button breaks one line instead of every spec. */
export const homePage = (page: Page) => ({
  createTree: page.getByRole('link', { name: 'Create your family’s tree' }),
  deleted: (familyName: string) =>
    page
      .getByRole('status')
      .filter({ hasText: `“${familyName}” has been deleted.` }),
  rememberedTree: (familyName: string) =>
    page.getByRole('link', { name: new RegExp(familyName) })
})

export const createFamilyPage = (page: Page) => ({
  givenNames: page.getByLabel('Your first name'),
  submit: page.getByRole('button', { name: 'Create the tree' }),
  surname: page.getByLabel('Your last name')
})

export const sharePage = (page: Page) => ({
  /**
   * What the QR code encodes and the share sheet sends. A class rather than a role:
   * the address is prose, with no role of its own.
   */
  familyLink: page
    .getByRole('region', { name: 'The family link' })
    .locator('.shared-link-address'),
  keeperLink: page
    .getByRole('region', { name: 'Your keeper link' })
    .locator('.shared-link-address'),
  openTree: page.getByRole('link', { name: 'Open the tree' })
})

export const familyAppBar = (page: Page) => ({
  familyName: (treeName: string) =>
    page.getByRole('banner').getByRole('link', { name: treeName }),
  /** Everything the bar's one line cannot hold: a row of it is reached once the menu is open. */
  menu: page.getByRole('banner').getByRole('button', { name: 'Menu' }),
  settings: page.getByRole('menuitem', { name: 'Settings' }),
  share: page.getByRole('menuitem', { name: 'Share' })
})

/** "Who are you?" over the page, when the visitor offers to say it. */
export const whoAmIDialog = (page: Page) => ({
  person: (name: string) =>
    page.locator('.who-am-i-dialog').getByRole('button', { name })
})

export const familySettingsPage = (page: Page) => ({
  confirmDelete: formDialog(page).getByRole('button', {
    name: 'Delete for good'
  }),
  /** The dialog repeats the button's name, so the confirmation is found inside it. */
  confirmReplace: page
    .getByRole('alertdialog')
    .getByRole('button', { name: 'Replace the link' }),
  deleteFamily: page.getByRole('button', { name: 'Delete the family…' }),
  deleteName: formDialog(page).getByLabel('The family’s name'),
  familyName: page.getByLabel('Name of the tree'),
  letArborChoose: page.getByRole('button', { name: 'Let Arbor choose' }),
  replaced: page.getByText('The new link is ready. Send it to the family.'),
  replaceLink: page.getByRole('button', { name: 'Replace the link' }),
  saveName: page.getByRole('button', { name: 'Save the name' }),
  startingCouple: page.getByRole('combobox', {
    name: 'Choose a couple or a person'
  }),
  /** What the settings say the tree starts from. */
  startsFrom: (text: string) =>
    page.getByRole('status').filter({ hasText: text })
})

export const linkRefusedScreen = (page: Page) => ({
  keylessTitle: page.getByRole('heading', {
    name: 'This address is not enough'
  }),
  title: page.getByRole('heading', { name: 'This link no longer works' })
})

/** A class, not the `dialog` role: a react-aria `Select`'s popover is a dialog too, still fading out as the form closes. */
export const formDialog = (page: Page) => page.locator('.form-dialog')

export const treePage = (page: Page) => ({
  /** On the bar of a computer, heading the canvas's tools on a phone. */
  add: page.getByRole('button', { exact: true, name: 'Add' }),
  /** "Choose who to show": a row of the view menu. */
  choose: page.getByRole('menuitem', { name: 'Choose who to show' }),
  /** Ends choosing who to show: the tree lays out without the hidden people. */
  chooseDone: page.getByRole('button', { exact: true, name: 'Done' }),
  /** What the last tick did, read out while choosing who to show. */
  chooseSentence: page.locator('.choose-bar-live'),
  /** Finding someone by name turns the tree around them. */
  find: page.getByRole('combobox', { name: 'Find someone' }),
  /** The person the canvas is centred on. */
  focus: (name: string) =>
    page
      .getByRole('button', { name })
      .filter({ has: page.locator('.slot.focus') }),
  /** The menu of what moving people offers, among the canvas's tools. */
  move: page.getByRole('button', { exact: true, name: 'Move' }),
  moveItem: (name: string) => page.getByRole('menuitem', { name }),
  /** Touching a person on the tree opens their sheet. */
  person: (name: string) => page.getByRole('button', { name }).first(),
  /** Whether the stickers carry the photos, on a computer's bar. */
  photosSwitch: page.getByRole('button', { exact: true, name: 'Photos' }),
  /** The invitation of a visitor who has not said who they are yet, on the settings page. */
  sayWhoYouAre: page.getByRole('button', { name: 'Say who you are' }),
  /** The same invitation, a row of the bar's menu. */
  sayWhoYouAreInMenu: page.getByRole('menuitem', { name: /Say who you are/ }),
  /** Someone tied to no one yet, in the tray beside the tree. */
  unplaced: (name: string) =>
    page
      .getByRole('region', { name: 'Not placed yet' })
      .getByRole('button', { name: new RegExp(`^${name}`) }),
  view: (name: string) => page.getByRole('menuitemradio', { name }),
  /** The bar's button naming the view of the tree. */
  viewMenu: page.getByRole('button', { name: /^Show, / }),
  youAre: (name: string) => page.getByText(`You are ${name}.`)
})

export const personSheet = (page: Page) => ({
  addPhoto: page.getByRole('button', { name: 'Add a photo' }),
  /** The empty slot that ends one of the sheet's groups: "Add a child", "Add a partner"… */
  addRow: (label: string) =>
    page.locator('.person-sheet').getByRole('button', { name: label }),
  bin: page.getByRole('button', { name: 'Put in the bin' }),
  close: page.getByRole('button', { exact: true, name: 'Close' }),
  /** The dialog repeats the button's name, so the confirmation is found inside it. */
  confirmBin: page
    .getByRole('alertdialog')
    .getByRole('button', { name: 'Put in the bin' }),
  editPerson: page.getByRole('button', { name: 'Fix some information' }),
  photo: (caption: string) => page.getByRole('button', { name: caption }),
  /** The `FileTrigger`'s own input: the button opens the phone's picker, which a journey cannot drive. */
  photoInput: page.locator('.person-photos input[type="file"]'),
  /** Inside the sheet, anchored: the tree under it has its own buttons naming the same people, the stickers and "Down to …". */
  relative: (name: string) =>
    page
      .locator('.person-sheet')
      .getByRole('button', { name: new RegExp(`^${name}`) })
})

/** "Add someone": names, how they are related, and the button that says whom it adds. */
export const addPersonDialog = (page: Page) => {
  const dialog = formDialog(page)
  return {
    /** Opens the list of everyone the new person can be tied to instead. */
    changeAnchor: dialog.getByRole('button', { name: 'Change' }),
    givenNames: dialog.getByLabel('Given names'),
    save: dialog.getByRole('button', { name: /^Add / }),
    surname: dialog.getByLabel('Surname'),
    /** One of the tiles that say how they are related: "The child", "Not linked yet"… */
    tie: (label: string) => dialog.locator('.tie-tile', { hasText: label })
  }
}

export const editPersonDialog = (page: Page) => {
  const dialog = formDialog(page)
  const birth = dialog.getByRole('group', { name: 'Date of birth' })
  return {
    birthCertainty: birth.getByRole('button', { name: /How sure/ }),
    /** The first of two: the end of a span waits folded under it. */
    birthYear: birth.getByLabel('Year').first(),
    /** The certainty is a react-aria `Select`: its options live in a popover outside the dialog. */
    certainty: (word: string) => page.getByRole('option', { name: word }),
    givenNames: dialog.getByLabel('Given names'),
    save: dialog.getByRole('button', { name: 'Save' })
  }
}

/** The colour of a person's sticker, picked at the head of their sheet. */
export const inkPicker = (page: Page) => {
  const dialog = page.getByRole('dialog', { name: /^Colour of / })
  return {
    done: dialog.getByRole('button', { name: 'Done' }),
    hue: dialog.getByRole('slider', { name: /Hue/ }),
    open: page.getByRole('button', { exact: true, name: 'Colour' }),
    suggest: dialog.getByRole('button', { name: 'Suggest a colour' })
  }
}

export const addPhotoDialog = (page: Page) => {
  const dialog = formDialog(page)
  return {
    asPortrait: dialog.getByText(/Make it .*’s portrait/),
    caption: dialog.getByLabel('Caption'),
    save: dialog.getByRole('button', { name: 'Add the photo' })
  }
}

export const historyPage = (page: Page) => ({
  /** The family comes back to right after the entry that says this. */
  goBackAfter: (sentence: string) =>
    page
      .locator('.history-entry')
      .filter({ hasText: sentence })
      .getByRole('button', { name: /^Put the tree back as it was at/ }),
  line: (sentence: string) =>
    page.getByRole('listitem').filter({ hasText: sentence }).first(),
  undoneBy: (name: string) => page.getByText(`Undone by ${name} on`)
})

export const restoreDialog = (page: Page) => {
  const dialog = page.getByRole('alertdialog')
  return {
    confirm: dialog.getByRole('button', { name: 'Go back to this moment' }),
    dialog,
    group: (title: string) => dialog.getByRole('region', { name: title })
  }
}
