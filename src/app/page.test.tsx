import { describe, expect, it, vi } from 'vitest';
import HomePage from './page';

const { authState, redirect } = vi.hoisted(() => ({
  authState: {
    client: null as null | { auth: { getClaims: () => Promise<unknown> } },
  },
  redirect: vi.fn((destination: string) => {
    throw new Error(`REDIRECT:${destination}`);
  }),
}));

vi.mock('next/navigation', () => ({ redirect }));
vi.mock('@/lib/supabase/server', () => ({
  createClient: async () => authState.client,
}));

describe('HomePage', () => {
  it('sends visitors to login when Supabase is not configured', async () => {
    authState.client = null;

    await expect(HomePage()).rejects.toThrow('REDIRECT:/login');
    expect(redirect).toHaveBeenCalledWith('/login');
  });

  it('sends authenticated visitors to today', async () => {
    authState.client = {
      auth: {
        getClaims: async () => ({ data: { claims: { sub: 'user-1' } } }),
      },
    };

    await expect(HomePage()).rejects.toThrow('REDIRECT:/today');
    expect(redirect).toHaveBeenCalledWith('/today');
  });

  it('sends visitors without claims to login', async () => {
    authState.client = {
      auth: { getClaims: async () => ({ data: { claims: null } }) },
    };

    await expect(HomePage()).rejects.toThrow('REDIRECT:/login');
  });
});
