'use client';

import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/Button/Button';
import { createClient } from '@/lib/supabase/client';

export function LogoutButton() {
  const router = useRouter();

  async function handleLogout() {
    const supabase = createClient();
    if (supabase) await supabase.auth.signOut();
    router.replace('/login');
    router.refresh();
  }

  return (
    <Button onClick={handleLogout} size="sm" variant="ghost">
      Sair
    </Button>
  );
}
