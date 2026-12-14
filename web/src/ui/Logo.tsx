/** The mark, in the colours of the theme. */
export function Logo({ className }: { className?: string }) {
  return (
    <svg viewBox="230 230 1472 1472" aria-hidden className={className}>
      <g fill="none" strokeLinecap="round" strokeLinejoin="round">
        <path d="M645 362h763a162 162 0 0 1 162 162v762" stroke="#0f7a5f" strokeWidth="161" />
        <path d="M362 645v763a162 162 0 0 0 162 162h762" stroke="currentColor" strokeWidth="161" />
        <path d="m641 948 194 194 415-415" stroke="#12b886" strokeWidth="145" />
      </g>
    </svg>
  )
}
