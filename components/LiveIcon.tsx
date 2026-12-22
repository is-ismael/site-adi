/** Ondas de sinal: indica transmissão ao vivo. */
export default function LiveIcon({ className = "", decorative = false }: { className?: string; decorative?: boolean }) {
  return (
    <>
      <svg viewBox="2 2 12 12" aria-hidden="true" focusable="false" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" className={`shrink-0 text-red-600 ${className}`}>
        <circle cx="8" cy="8" r="2.2" fill="currentColor" stroke="none" />
        <path d="M4.3 4.6a5 5 0 0 0 0 6.8M11.7 4.6a5 5 0 0 1 0 6.8" />
      </svg>
      {!decorative && <span className="sr-only">Transmissão ao vivo: </span>}
    </>
  );
}
