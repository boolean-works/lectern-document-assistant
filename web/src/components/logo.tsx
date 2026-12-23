/** An open book on a reading stand. */
export function LogoMark({ className = "size-7" }: { className?: string }) {
  return (
    <svg viewBox="0 0 32 32" className={className} aria-hidden="true">
      <path d="M4 9c4-1.6 8-1.2 12 1.2V25c-4-2.4-8-2.8-12-1.2z" fill="#8a2432" />
      <path d="M28 9c-4-1.6-8-1.2-12 1.2V25c4-2.4 8-2.8 12-1.2z" fill="#b55765" />
      <path d="M16 25v5M11 30h10" stroke="#1f1a17" strokeWidth="2" strokeLinecap="round" />
    </svg>
  )
}
