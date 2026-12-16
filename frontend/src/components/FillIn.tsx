import './FillIn.css'

interface FillInProps {
  value: string
  /** Width of the blank line, in em, when there is no value. */
  width?: number
}

/** A value on a printed form, or a blank line to write on when it is empty. */
export function FillIn({ value, width = 8 }: FillInProps) {
  if (value.trim() !== '') return <>{value}</>
  return <span className="fill-in" style={{ width: `${width}em` }} />
}
