import sheet from '../assets/drawings.svg'

/** One drawing of `assets/drawings.svg`, a file of its own that comes once and stays: it weighs nothing on the first load. */
export const Drawing = ({ name, className }: { name: string; className?: string }) => (
  <svg aria-hidden className={className}>
    <use href={`${sheet}#${name}`} />
  </svg>
)
