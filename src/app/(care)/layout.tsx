import { io } from 'next/cache';
import { redirect } from 'next/navigation';
import { Suspense, type ReactNode } from 'react';
import { CareShell } from '@/features/care-shell/components/CareShell';
import { createClient } from '@/lib/supabase/server';

export default function CareLayout({ children }: { children: ReactNode }) {
  return (
    <Suspense fallback={<CareLayoutFallback />}>
      <AuthenticatedCareLayout>{children}</AuthenticatedCareLayout>
    </Suspense>
  );
}

async function AuthenticatedCareLayout({ children }: { children: ReactNode }) {
  await io();

  const supabase = await createClient();
  if (!supabase) redirect('/login');

  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect('/login');

  return <CareShell>{children}</CareShell>;
}

function CareLayoutFallback() {
  return (
    <main
      aria-label="Carregando área de cuidados"
      className="mx-auto min-h-screen max-w-6xl space-y-6 px-4 py-8 sm:px-6"
      role="status"
    >
      <span className="sr-only">Carregando sua área de cuidados…</span>
      <div className="h-16 animate-pulse rounded-2xl bg-stone-200" />
      <div className="h-40 animate-pulse rounded-3xl bg-stone-200" />
      <div className="h-64 animate-pulse rounded-3xl bg-stone-200" />
    </main>
  );
}
