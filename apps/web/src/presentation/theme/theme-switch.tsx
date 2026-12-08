import {
  THEME_PREFERENCES,
  type ThemePreference
} from '@adrienlcp/theme-preference'
import { useThemePreference } from '@adrienlcp/theme-preference/react'
import type React from 'react'
import { flushSync } from 'react-dom'

import { Radio, RadioGroup } from '@/presentation/components/radio-group'
import { useTranslate } from '@/presentation/i18n/i18n-context'

import { themeStore } from './theme-store'

const LABEL_KEY_FOR = {
  dark: 'theme.dark',
  light: 'theme.light',
  system: 'theme.system'
} as const satisfies Record<ThemePreference, string>

const isThemePreference = (value: string): value is ThemePreference =>
  THEME_PREFERENCES.some((preference) => preference === value)

/** The new scheme opens as a circle from the choice picked (`theme-turns` in `globals.sass`), found by its value: at `onChange`, focus has not reached it yet. */
const turnThemeFrom = ({
  picked,
  turn
}: {
  picked: ThemePreference
  turn: () => void
}): void => {
  const choice = document
    .querySelector(`.theme-switch input[value="${picked}"]`)
    ?.closest('.radio')
  if (
    choice === null ||
    choice === undefined ||
    !('startViewTransition' in document)
  ) {
    turn()
    return
  }

  const { height, left, top, width } = choice.getBoundingClientRect()
  const root = document.documentElement
  root.style.setProperty('--press-x', `${left + width / 2}px`)
  root.style.setProperty('--press-y', `${top + height / 2}px`)
  root.dataset.themeTurns = ''
  const transition = document.startViewTransition(() => flushSync(turn))
  void transition.finished.finally(() => {
    delete root.dataset.themeTurns
  })
}

/** Light, dark, or whatever the phone is set to — the last is the default. */
export const ThemeSwitch: React.FC = () => {
  const translate = useTranslate()
  const { preference, setPreference } = useThemePreference(themeStore)

  return (
    <RadioGroup
      className='theme-switch'
      label={translate('theme.label')}
      onChange={(value) => {
        if (isThemePreference(value)) {
          turnThemeFrom({ picked: value, turn: () => setPreference(value) })
        }
      }}
      value={preference}
    >
      {THEME_PREFERENCES.map((choice) => (
        <Radio key={choice} value={choice}>
          {translate(LABEL_KEY_FOR[choice])}
        </Radio>
      ))}
    </RadioGroup>
  )
}
