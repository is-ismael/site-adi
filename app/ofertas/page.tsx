import CopyButton from "../../components/CopyButton";
import PageIntro, { Icon } from "../../components/PageIntro";
import { ICONS } from "../../lib/menu";
import { siteConfig } from "../../lib/site-config";

const CHAVE = "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h2v2h-2zM18 18h2v2h-2zM18 14h2M14 18v2";
const BANCO = "M3 10l9-6 9 6zM5 10v7M9.5 10v7M14.5 10v7M19 10v7M3 20h18";

const PASSOS = ["Copie a chave PIX.", "No app do seu banco, escolha PIX e cole a chave.", "Confira o favorecido e confirme."];

function CardTitle({ icon, children }: { icon: string; children: string }) {
  return (
    <h2 className="font-title flex items-center gap-3 text-xl font-bold">
      <span className="flex h-11 w-11 items-center justify-center rounded-full bg-amber-100 text-amber-700">
        <Icon path={icon} />
      </span>
      {children}
    </h2>
  );
}

export default function OfertasPage() {
  const { pix } = siteConfig;

  return (
    <div className="mx-auto max-w-[1120px] px-4 py-10">
      <PageIntro
        icon={ICONS.ofertas}
        bg="#FEF3C7"
        cor="#B45309"
        title="Dízimos e Ofertas"
        text="Que bom que você quer contribuir! Cada dízimo e oferta ajuda a manter a obra de Deus em Itajubá e região."
        verse="Deus ama ao que dá com alegria."
        reference="2 Coríntios 9:7"
      />

      <div className="mx-auto mt-8 grid max-w-4xl grid-cols-1 gap-6 md:grid-cols-2">
        <section className="card p-6">
          <CardTitle icon={CHAVE}>PIX</CardTitle>
          <p className="mt-4 text-sm font-semibold text-slate-600">Chave</p>
          <p className="mt-1 break-all rounded-[10px] border border-dashed border-amber-400 bg-amber-50 px-3 py-3 text-center text-xl font-bold">
            {pix.key}
          </p>
          <p className="mt-3 text-base">
            <span className="font-semibold">Favorecido:</span> {pix.beneficiary}
          </p>
          <div className="mt-5 flex justify-center">
            <CopyButton value={pix.key} />
          </div>
          <ol className="mt-6 flex flex-col gap-3 border-t border-line pt-5">
            {PASSOS.map((p, i) => (
              <li key={p} className="flex items-start gap-3">
                <span aria-hidden="true" className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-navy text-sm font-bold text-white">
                  {i + 1}
                </span>
                <span>{p}</span>
              </li>
            ))}
          </ol>
        </section>

        <section className="card flex flex-col p-6">
          <CardTitle icon={BANCO}>Dados bancários</CardTitle>
          <div className="flex flex-1 flex-col items-center justify-center gap-3 py-8 text-center text-slate-500">
            <Icon path={BANCO} size={64} />
            <p className="text-2xl font-bold">Em breve</p>
            <p className="text-sm">Por enquanto, contribua pela chave PIX.</p>
          </div>
        </section>
      </div>
    </div>
  );
}
