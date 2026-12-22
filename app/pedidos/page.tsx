import PageIntro, { Icon, Verse } from "../../components/PageIntro";
import PrayerForm from "../../components/PrayerForm";
import { ICONS } from "../../lib/menu";

const GARANTIAS = [
  { text: "Anônimo: não pedimos seu nome", icon: "M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 0 1 7 0v3" },
  { text: "Apenas presbíteros e pastores leem", icon: "M12 3l7 3v5c0 4.5-3 8.5-7 10-4-1.5-7-5.5-7-10V6zM9 12l2 2 4-4" },
  { text: "Vamos orar por você", icon: "M12 20.5c-6-4-9-7.5-9-11.3A4.7 4.7 0 0 1 12 7a4.7 4.7 0 0 1 9 2.2c0 3.8-3 7.3-9 11.3z" },
];

export default function PedidosPage() {
  return (
    <div className="mx-auto max-w-[1120px] px-4 py-10">
      <PageIntro
        icon={ICONS.pedidos}
        bg="#EDE9FE"
        cor="#6D28D9"
        title="Pedido de Oração Anônimo"
      />

      <section className="card mx-auto mt-8 flex max-w-2xl flex-col gap-4 p-6">
        <p className="text-center text-lg leading-relaxed">
          Você não precisa carregar isso sozinho. Conte o que está no seu coração, do seu jeito: nós queremos orar com você.
        </p>
        <Verse
          text="Lançando sobre ele toda a vossa ansiedade, porque ele tem cuidado de vós."
          reference="1 Pedro 5:7"
          bg="#EDE9FE"
          cor="#6D28D9"
        />
        <PrayerForm />
      </section>

      <ul className="mx-auto mt-4 grid max-w-2xl gap-3 sm:grid-cols-3">
        {GARANTIAS.map((g) => (
          <li key={g.text} className="flex items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3 text-sm font-semibold sm:flex-col sm:text-center">
            <span className="text-violet-700">
              <Icon path={g.icon} size={28} />
            </span>
            {g.text}
          </li>
        ))}
      </ul>
    </div>
  );
}
