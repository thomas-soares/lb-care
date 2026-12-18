import { describe, expect, it, vi } from 'vitest';
import { createBrowserClient } from '@supabase/ssr';

vi.mock('@supabase/ssr', () => ({
  createBrowserClient: vi.fn(() => ({ kind: 'browser-client' })),
}));

vi.mock('@/env', () => ({
  env: {
    NEXT_PUBLIC_SUPABASE_URL: 'https://project.supabase.co',
    NEXT_PUBLIC_SUPABASE_ANON_KEY: 'public-anon-key',
  },
  isSupabaseConfigured: true,
}));

const mockedCreateBrowserClient = vi.mocked(createBrowserClient);

async function loadClient(
  configured: boolean,
  url: string | null = 'https://project.supabase.co',
  anonKey: string | null = 'public-anon-key',
) {
  vi.resetModules();
  vi.doMock('@/env', () => ({
    env: {
      NEXT_PUBLIC_SUPABASE_URL: url ?? undefined,
      NEXT_PUBLIC_SUPABASE_ANON_KEY: anonKey ?? undefined,
    },
    isSupabaseConfigured: configured,
  }));
  return import('./client');
}

describe('browser Supabase client factory', () => {
  it('returns null while Supabase is not configured', async () => {
    mockedCreateBrowserClient.mockClear();
    const { createClient } = await loadClient(false);

    expect(createClient()).toBeNull();
    expect(mockedCreateBrowserClient).not.toHaveBeenCalled();
  });

  it('creates a browser client with the configured public credentials', async () => {
    mockedCreateBrowserClient.mockClear();
    const { createClient } = await loadClient(true);

    expect(createClient()).toEqual({ kind: 'browser-client' });
    expect(mockedCreateBrowserClient).toHaveBeenCalledWith(
      'https://project.supabase.co',
      'public-anon-key',
    );
  });

  it.each([
    ['URL', 'NEXT_PUBLIC_SUPABASE_URL'],
    ['anon key', 'NEXT_PUBLIC_SUPABASE_ANON_KEY'],
  ] as const)(
    'returns null if the configured %s is absent',
    async (_, variable) => {
      mockedCreateBrowserClient.mockClear();
      const { createClient } =
        variable === 'NEXT_PUBLIC_SUPABASE_URL'
          ? await loadClient(true, null)
          : await loadClient(true, 'https://project.supabase.co', null);

      expect(createClient()).toBeNull();
      expect(mockedCreateBrowserClient).not.toHaveBeenCalled();
    },
  );
});
