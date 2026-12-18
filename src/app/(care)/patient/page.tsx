import { PatientForm } from '@/features/patients/components/PatientForm';
import Link from 'next/link';
import { appRoutes } from '@/lib/routes';

export default function PatientPage() {
  return (
    <section className="mx-auto max-w-2xl space-y-6">
      <header>
        <p className="text-sm font-semibold text-teal-800">
          Perfil de acompanhamento
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-stone-900">
          Pessoa assistida
        </h1>
        <p className="mt-2 text-stone-600">
          Mantenha os dados básicos e o acompanhamento do Melhor em Casa
          atualizados.
        </p>
      </header>
      <div className="rounded-3xl border border-stone-200 bg-white p-5 shadow-sm sm:p-7">
        <PatientForm />
      </div>
      <Link
        className="inline-flex min-h-11 items-center rounded-xl border border-teal-800 px-4 text-sm font-semibold text-teal-900 hover:bg-teal-50"
        href={appRoutes.newPatient}
      >
        Adicionar outro paciente
      </Link>
    </section>
  );
}
