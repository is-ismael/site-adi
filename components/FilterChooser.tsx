"use client";

import Modal from "./Modal";
import { DEPT_COLORS, FILTER_DEPARTMENTS, deptLabel } from "@/lib/departments";
import type { EventDepartment } from "@/lib/types";

// Quem é cada grupo, para quem não conhece as siglas.
const QUEM: Partial<Record<EventDepartment, string>> = {
  UFADI: "Mulheres",
  UVADI: "Homens",
  UMADI: "Jovens",
  UCADI: "Crianças",
  GERAL: "Toda a igreja",
  SEDE: "Cultos na Sede",
};

const btn = "flex flex-col items-center justify-center rounded-2xl border-2 px-2 text-slate-900 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-blue-600";

/** Janela que abre no celular para a pessoa escolher o que quer ver. "Todos" fica por último. */
export default function FilterChooser({
  open,
  onPick,
  onClose,
}: {
  open: boolean;
  onPick: (f: "Todos" | EventDepartment) => void;
  onClose: () => void;
}) {
  return (
    <Modal open={open} center title="O que você quer ver?" onClose={onClose}>
      <p className="mb-4 text-base text-slate-600">Toque em um grupo. Dá para trocar depois, nos botões do alto da tela.</p>
      <div className="grid grid-cols-2 gap-3">
        {FILTER_DEPARTMENTS.map((d) => {
          const c = DEPT_COLORS[d];
          return (
            <button key={d} type="button" onClick={() => onPick(d)} style={{ backgroundColor: c.bg, borderColor: c.border }} className={`${btn} min-h-20`}>
              <span className="flex items-center gap-2 text-xl font-bold">
                <span aria-hidden="true" style={{ backgroundColor: c.strong }} className="h-3 w-3 rounded-full" />
                {deptLabel(d)}
              </span>
              <span className="text-sm">{QUEM[d]}</span>
            </button>
          );
        })}
        <button type="button" onClick={() => onPick("Todos")} className={`${btn} col-span-2 min-h-16 border-[#2563EB] bg-white`}>
          <span className="text-xl font-bold text-[#2563EB]">Todos</span>
          <span className="text-sm">Ver tudo junto</span>
        </button>
      </div>
    </Modal>
  );
}
