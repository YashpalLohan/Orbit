export function BrandMark({ className = 'size-9' }: { className?: string }) {
  return <svg aria-hidden="true" viewBox="0 0 64 64" fill="none" className={className}>
    <rect width="64" height="64" rx="18" fill="#111111" />
    <ellipse cx="32" cy="32" rx="21" ry="10" transform="rotate(-38 32 32)" stroke="#F8F5EE" strokeWidth="3" />
    <circle cx="32" cy="32" r="6" fill="#A4D61F" />
    <circle cx="48.2" cy="17.7" r="4.5" fill="#F2674A" stroke="#111111" strokeWidth="2" />
  </svg>;
}
