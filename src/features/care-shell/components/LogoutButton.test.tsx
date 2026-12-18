import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { LogoutButton } from './LogoutButton';

const { authState, router } = vi.hoisted(() => ({
  authState: {
    client: null as null | { auth: { signOut: ReturnType<typeof vi.fn> } },
  },
  router: { replace: vi.fn(), refresh: vi.fn() },
}));

vi.mock('next/navigation', () => ({ useRouter: () => router }));
vi.mock('@/lib/supabase/client', () => ({
  createClient: () => authState.client,
}));

describe('LogoutButton', () => {
  beforeEach(() => {
    router.replace.mockReset();
    router.refresh.mockReset();
    authState.client = null;
  });

  it('ends the session and returns to login', async () => {
    const user = userEvent.setup();
    const signOut = vi.fn().mockResolvedValue({ error: null });
    authState.client = { auth: { signOut } };
    render(<LogoutButton />);

    await user.click(screen.getByRole('button', { name: 'Sair' }));

    expect(signOut).toHaveBeenCalledOnce();
    expect(router.replace).toHaveBeenCalledWith('/login');
    expect(router.refresh).toHaveBeenCalledOnce();
  });

  it('returns to login when no auth client is configured', async () => {
    const user = userEvent.setup();
    render(<LogoutButton />);

    await user.click(screen.getByRole('button', { name: 'Sair' }));

    expect(router.replace).toHaveBeenCalledWith('/login');
    expect(router.refresh).toHaveBeenCalledOnce();
  });
});
