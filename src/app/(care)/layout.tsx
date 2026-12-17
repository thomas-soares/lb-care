import { redirect } from 'next/navigation';
import type { ReactNode } from 'react';
import { CareShell } from '@/features/care-shell/components/CareShell';
import { createClient } from '@/lib/supabase/server';

export default async function CareLayout({
  children,
}: {
  children: ReactNode;
}) {
  const supabase = await createClient();
  if (!supabase) redirect('/login');

  const { data } = await supabase.auth.getClaims();
  if (!data?.claims) redirect('/login');

  return <CareShell>{children}</CareShell>;
}
