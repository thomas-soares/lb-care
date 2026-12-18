import { afterEach, describe, expect, it, vi } from 'vitest';

const originalSupabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
const originalSupabaseKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

afterEach(() => {
  if (originalSupabaseUrl === undefined) {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
  } else {
    process.env.NEXT_PUBLIC_SUPABASE_URL = originalSupabaseUrl;
  }

  if (originalSupabaseKey === undefined) {
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  } else {
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = originalSupabaseKey;
  }

  vi.resetModules();
});

describe('environment configuration', () => {
  it('allows Supabase variables to be absent for an unconfigured deployment', async () => {
    delete process.env.NEXT_PUBLIC_SUPABASE_URL;
    delete process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
    vi.resetModules();

    const { env, isSupabaseConfigured } = await import('./env');

    expect(env).toEqual({});
    expect(isSupabaseConfigured).toBe(false);
  });

  it('marks Supabase as configured when both valid values are present', async () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://project.supabase.co';
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'public-anon-key';
    vi.resetModules();

    const { env, isSupabaseConfigured } = await import('./env');

    expect(env.NEXT_PUBLIC_SUPABASE_URL).toBe('https://project.supabase.co');
    expect(isSupabaseConfigured).toBe(true);
  });

  it('rejects an invalid Supabase URL during environment parsing', async () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'not-a-url';
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = 'public-anon-key';
    vi.resetModules();

    await expect(import('./env')).rejects.toThrow();
  });

  it('rejects an empty anon key when it is explicitly provided', async () => {
    process.env.NEXT_PUBLIC_SUPABASE_URL = 'https://project.supabase.co';
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY = '';
    vi.resetModules();

    await expect(import('./env')).rejects.toThrow();
  });
});
