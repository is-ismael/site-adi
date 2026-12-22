/** Ícone pequeno de câmera: indica transmissão ao vivo. */
export default function LiveIcon({ className = "", decorative = false }: { className?: string; decorative?: boolean }) {
  return (
    <>
      <svg viewBox="0 0 16 16" aria-hidden="true" focusable="false" fill="currentColor" className={`shrink-0 text-red-600 ${className}`}>
        <rect x="0.5" y="3" width="10.5" height="10" rx="2" />
        <path d="M11.5 6.8 15.5 4v8l-4-2.8z" />
      </svg>
      {!decorative && <span className="sr-only">Transmissão ao vivo: </span>}
    </>
  );
}
