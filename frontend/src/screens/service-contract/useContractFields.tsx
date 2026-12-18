import { useState } from 'react'
import { Blank } from './ContractPaper'

/** The values typed into a contract's blanks, by field name. */
export function useContractFields<K extends string>(initial: Record<K, string>) {
  const [values, setValues] = useState(initial)
  /** A blank of `width` em; `label` names it for screen readers. */
  const blank = (key: K, width: number, label: string, block = false) => (
    <Blank
      value={values[key]}
      onChange={(v) => setValues((old) => ({ ...old, [key]: v }))}
      width={width}
      label={label}
      block={block}
    />
  )
  return blank
}
