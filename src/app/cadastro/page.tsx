import { AuthForm } from '@/features/auth/components/AuthForm';
import { isSupabaseConfigured } from '@/env';

export default function SignUpPage() {
  return (
    <main className="bg-canvas flex min-h-screen items-center justify-center px-4 py-10">
      <section className="w-full max-w-md rounded-3xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
        <p className="text-sm font-bold tracking-[0.18em] text-teal-800 uppercase">
          LB Care
        </p>
        <h1 className="mt-4 text-3xl font-semibold tracking-tight text-stone-900">
          Crie seu acesso.
        </h1>
        <p className="mt-3 text-base leading-7 text-stone-600">
          Sua conta é individual. Depois, você poderá cadastrar a pessoa que
          acompanha.
        </p>
        {!isSupabaseConfigured && (
          <p
            className="mt-5 rounded-2xl border border-amber-200 bg-amber-50 p-4 text-sm leading-6 text-amber-950"
            role="status"
          >
            O acesso ainda não está conectado. Configure as variáveis do
            Supabase para habilitar as contas.
          </p>
        )}
        <div className="mt-8">
          <AuthForm mode="signup" />
        </div>
      </section>
    </main>
  );
}
