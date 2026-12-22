"use client";

import { useEffect, useId, useRef, type ReactNode } from "react";

interface ModalProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children: ReactNode;
  footer?: ReactNode;
  hint?: string;
  center?: boolean; // no centro da tela também no celular (o padrão é subir de baixo)
}

export default function Modal({ open, title, onClose, children, footer, hint, center = false }: ModalProps) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!open) return;

    const previouslyFocused = document.activeElement as HTMLElement | null;
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    panelRef.current?.focus();

    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") onCloseRef.current();
    }
    document.addEventListener("keydown", handleKeyDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus?.();
    };
  }, [open]);

  if (!open) return null;

  return (
    <div className={`fixed inset-0 z-50 flex justify-center lg:items-center ${center ? "items-center p-4" : "items-end"}`}>
      <div className="absolute inset-0 bg-navy/60" onClick={onClose} aria-hidden="true" />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={`anim-modal relative flex max-h-[90vh] w-full flex-col bg-surface shadow-2xl outline-none lg:max-w-lg lg:rounded-2xl ${center ? "max-w-md rounded-2xl" : "rounded-t-2xl"}`}
      >
        <div className="flex items-start justify-between gap-4 border-b border-line px-5 py-4">
          <h2 id={titleId} className="text-xl font-bold text-navy">
            {title}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label="Fechar"
            className="inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-[10px] text-2xl leading-none text-text-soft hover:bg-surface-strong"
          >
            <span aria-hidden="true">×</span>
          </button>
        </div>
        <div className="overflow-y-auto px-5 py-4">{children}</div>
        {footer && (
          <div className="flex flex-col gap-2 border-t border-line px-5 py-4">{footer}</div>
        )}
        {hint && <p className="hidden px-5 pb-4 text-sm text-text-soft lg:block">{hint}</p>}
      </div>
    </div>
  );
}
