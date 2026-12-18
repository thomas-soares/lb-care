import { beforeEach, describe, expect, it, vi } from 'vitest';
import { createServerClient } from '@supabase/ssr';
import { cookies } from 'next/headers';

const mocks = vi.hoisted(() => ({
  configured: true,
  url: 'https://project.supabase.co' as string | undefined,
  anonKey: 'public-anon-key' as string | undefined,
  cookieStore: {
    getAll: vi.fn(() => [{ name: 'session', value: 'cookie' }]),
    set: vi.fn(),
  },
}));

vi.mock('@supabase/ssr', () => ({
  createServerClient: vi.fn((_url, _key, options) => ({ options })),
}));

vi.mock('next/headers', () => ({
  cookies: vi.fn(async () => mocks.cookieStore),
}));

vi.mock('@/env', () => ({
  env: {
    get NEXT_PUBLIC_SUPABASE_URL() {
      return mocks.url;
    },
    get NEXT_PUBLIC_SUPABASE_ANON_KEY() {
      return mocks.anonKey;
    },
  },
  get isSupabaseConfigured() {
    return mocks.configured;
  },
}));

async function loadServerClient() {
  vi.resetModules();
  return import('./server');
}

describe('server Supabase client factory', () => {
  beforeEach(() => {
    mocks.configured = true;
    mocks.url = 'https://project.supabase.co';
    mocks.anonKey = 'public-anon-key';
    mocks.cookieStore.getAll.mockClear();
    mocks.cookieStore.set.mockClear();
    vi.mocked(cookies).mockClear();
    vi.mocked(createServerClient).mockClear();
  });

  it('returns null when Supabase is not configured', async () => {
    mocks.configured = false;

    const { createClient } = await loadServerClient();

    await expect(createClient()).resolves.toBeNull();
    expect(cookies).not.toHaveBeenCalled();
  });

  it.each([
    ['URL', 'NEXT_PUBLIC_SUPABASE_URL'],
    ['anon key', 'NEXT_PUBLIC_SUPABASE_ANON_KEY'],
  ] as const)('returns null when the %s is missing', async (_, variable) => {
    if (variable === 'NEXT_PUBLIC_SUPABASE_URL') mocks.url = undefined;
    else mocks.anonKey = undefined;

    const { createClient } = await loadServerClient();

    await expect(createClient()).resolves.toBeNull();
    expect(cookies).not.toHaveBeenCalled();
  });

  it('creates a server client with cookies from the request store', async () => {
    const { createClient } = await loadServerClient();

    await createClient();

    const options = vi.mocked(createServerClient).mock.calls[0]?.[2];
    expect(createServerClient).toHaveBeenCalledWith(
      'https://project.supabase.co',
      'public-anon-key',
      expect.any(Object),
    );
    expect(options?.cookies.getAll()).toEqual([
      { name: 'session', value: 'cookie' },
    ]);
    options?.cookies.setAll?.(
      [{ name: 'session', value: 'updated', options: { httpOnly: true } }],
      {},
    );
    expect(mocks.cookieStore.set).toHaveBeenCalledWith('session', 'updated', {
      httpOnly: true,
    });
  });

  it('ignores cookie writes rejected by a Server Component context', async () => {
    mocks.cookieStore.set.mockImplementationOnce(() => {
      throw new Error('Cookies can only be modified in a Server Action');
    });
    const { createClient } = await loadServerClient();

    await createClient();

    const options = vi.mocked(createServerClient).mock.calls[0]?.[2];
    expect(() =>
      options?.cookies.setAll?.(
        [{ name: 'session', value: 'updated', options: {} }],
        {},
      ),
    ).not.toThrow();
  });
});
