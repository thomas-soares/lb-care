import Link from 'next/link';
import { PatientForm } from '@/features/patients/components/PatientForm';
import { appRoutes } from '@/lib/routes';

export default function NewPatientPage() {
  return (
    <section className="mx-auto max-w-2xl space-y-6">
      <header>
        <Link
          className="text-sm font-semibold text-teal-800 hover:underline"
          href={appRoutes.patient}
        >
          Voltar ao perfil
        </Link>
        <p className="mt-5 text-sm font-semibold text-teal-800">
          Novo cadastro
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-stone-900">
          Adicionar outra pessoa assistida
        </h1>
        <p className="mt-2 text-stone-600">
          Preencha os dados para vincular outra pessoa ao seu cuidado.
        </p>
      </header>
      <div className="rounded-3xl border border-stone-200 bg-white p-5 shadow-sm sm:p-7">
        <PatientForm mode="create" />
      </div>
    </section>
  );
}
