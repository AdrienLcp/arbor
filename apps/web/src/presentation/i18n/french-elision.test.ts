import { describe, expect, it } from 'vitest'

import { i18n } from './i18n'

const translate = i18n.translator('fr')

describe('French names in the interface’s sentences', () => {
  it.each([
    ['Emma', 'Fiche d’Emma'],
    ['Inès', 'Fiche d’Inès'],
    ['Hélène', 'Fiche d’Hélène'],
    ['René', 'Fiche de René']
  ])('titles the sheet of %s', (name, title) => {
    expect(translate('sheet.title', { name })).toBe(title)
  })

  it('names both ends of a kinship path', () => {
    expect(translate('kinship.chart', { from: 'Anne', to: 'Odile' })).toBe(
      'Le chemin d’Anne à Odile'
    )
  })
})
