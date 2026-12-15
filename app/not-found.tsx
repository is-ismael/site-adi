import Link from "next/link";

export default function NotFound() {
  return (
    <div className="mx-auto flex w-full max-w-[1120px] flex-col items-center gap-6 px-4 py-20 text-center">
      <h1 className="text-3xl font-black sm:text-4xl">Página não encontrada</h1>
      <p className="text-lg">O endereço que você acessou não existe ou foi movido.</p>
      <Link href="/" className="btn-primary">
        Voltar para o início
      </Link>
    </div>
  );
}
