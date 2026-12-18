import { redirect } from 'next/navigation';
import { appRoutes } from '@/lib/routes';
import { createClient } from '@/lib/supabase/server';

export default async function HomePage() {
  const supabase = await createClient();
  if (!supabase) redirect('/login');

  const { data } = await supabase.auth.getClaims();
  redirect(data?.claims ? appRoutes.today : appRoutes.login);
}
