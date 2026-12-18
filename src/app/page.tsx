import { io } from 'next/cache';
import { redirect } from 'next/navigation';
import { Suspense } from 'react';
import { appRoutes } from '@/lib/routes';
import { createClient } from '@/lib/supabase/server';

export default function HomePage() {
  return (
    <Suspense fallback={<HomePageFallback />}>
      <AuthenticatedHomePage />
    </Suspense>
  );
}

async function AuthenticatedHomePage() {
  await io();

  const supabase = await createClient();
  if (!supabase) redirect('/login');

  const { data } = await supabase.auth.getClaims();
  return redirect(data?.claims ? appRoutes.today : appRoutes.login);
}

function HomePageFallback() {
  return (
    <main
      aria-label="Carregando LB Care"
      className="grid min-h-screen place-items-center p-6"
      role="status"
    >
      <span className="sr-only">Carregando…</span>
      <div className="h-12 w-48 animate-pulse rounded-xl bg-stone-200" />
    </main>
  );
}
