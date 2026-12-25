import type React from 'react'

import { useOpenFamily } from '@/features/family-pages/family-loader'
import { knownSurnames } from '@/features/family-pages/family-people'
import { SuggestingTextField } from '@/presentation/components/suggesting-text-field'

type SurnameFieldProps = {
  description?: string
  label: string
  onChange: (surname: string) => void
  value: string
}

/** A surname, offering the ones the tree already holds so a family's name is spelled one way. */
export const SurnameField: React.FC<SurnameFieldProps> = (props) => {
  const { family: response } = useOpenFamily()

  return (
    <SuggestingTextField
      {...props}
      suggestions={knownSurnames(response.family)}
    />
  )
}
