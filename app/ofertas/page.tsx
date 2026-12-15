import CopyButton from "../../components/CopyButton";
import { siteConfig } from "../../lib/site-config";

export default function OfertasPage() {
  const { pix, bank } = siteConfig;

  return (
    <div className="mx-auto max-w-[1120px] px-4 py-10">
      <h1 className="font-title text-3xl font-bold md:text-4xl">Dízimos e Ofertas</h1>
      <p className="mt-2 text-base">Contribua com praticidade usando PIX ou dados bancários.</p>

      <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
        <section className="card p-6">
          <h2 className="font-title text-xl font-bold">PIX</h2>
          <p className="mt-4 text-base">
            <span className="font-semibold">Chave:</span>{" "}
            <span className="break-all">{pix.key}</span>
          </p>
          <p className="mt-2 text-base">
            <span className="font-semibold">Favorecido:</span> {pix.beneficiary}
          </p>
          <div className="mt-5">
            <CopyButton value={pix.key} />
          </div>
        </section>

        <section className="card p-6">
          <h2 className="font-title text-xl font-bold">Dados bancários</h2>
          <p className="mt-4 text-base">
            <span className="font-semibold">Banco:</span> {bank.bank}
          </p>
          <p className="mt-2 text-base">
            <span className="font-semibold">Agência:</span> {bank.agency}
          </p>
          <p className="mt-2 text-base">
            <span className="font-semibold">Conta corrente:</span> {bank.account}
          </p>
        </section>
      </div>
    </div>
  );
}
