import Link from 'next/link';

export default function AuthCodeErrorPage() {
  return (
    <main className="bg-canvas flex min-h-screen items-center justify-center px-4 py-10">
      <section className="w-full max-w-md rounded-3xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
        <p className="text-sm font-bold tracking-[0.18em] text-teal-800 uppercase">
          LB Care
        </p>
        <h1 className="mt-4 text-2xl font-semibold text-stone-900">
          Não foi possível confirmar seu acesso
        </h1>
        <p className="mt-3 leading-7 text-stone-600">
          O link pode ter expirado ou já ter sido usado. Tente entrar novamente
          ou solicite outro e-mail de confirmação.
        </p>
        <Link
          className="mt-6 inline-flex min-h-11 items-center rounded-xl bg-teal-800 px-4 font-semibold text-white hover:bg-teal-900"
          href="/login"
        >
          Voltar para entrar
        </Link>
      </section>
    </main>
  );
}
