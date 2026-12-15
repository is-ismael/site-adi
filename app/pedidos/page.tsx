import PrayerForm from "../../components/PrayerForm";

export default function PedidosPage() {
  return (
    <div className="mx-auto max-w-[1120px] px-4 py-10">
      <h1 className="font-title text-3xl font-bold md:text-4xl">Pedido de Oração Anônimo</h1>
      <p className="mt-2 text-base">Escreva seu pedido com liberdade. Não pedimos nome nem dados pessoais.</p>

      <section className="card mt-8 max-w-2xl p-6">
        <PrayerForm />
      </section>
    </div>
  );
}
