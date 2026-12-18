import { describe, expect, it, vi } from 'vitest';
import { createServerClient } from '@supabase/ssr';
import { NextResponse, type NextRequest } from 'next/server';

const mocks = vi.hoisted(() => ({
  configured: true,
  url: 'https://project.supabase.co' as string | undefined,
  anonKey: 'public-anon-key' as string | undefined,
  getClaims: vi.fn(),
}));

vi.mock('@supabase/ssr', () => ({
  createServerClient: vi.fn((_url, _key, options) => ({
    auth: { getClaims: mocks.getClaims },
    options,
  })),
}));

vi.mock('next/server', () => ({
  NextResponse: {
    next: vi.fn(({ request }) => ({
      kind: 'next',
      request,
      cookies: { set: vi.fn() },
    })),
    redirect: vi.fn((url: URL) => ({ kind: 'redirect', location: url.href })),
  },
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

function makeRequest(pathname: string) {
  const url = `https://lb-care.example${pathname}`;
  return {
    url,
    nextUrl: { pathname },
    cookies: {
      getAll: vi.fn(() => [{ name: 'session', value: 'cookie' }]),
      set: vi.fn(),
    },
  } as unknown as NextRequest;
}

describe('authentication proxy', () => {
  it('continues without Supabase when configuration is disabled', async () => {
    mocks.configured = false;
    const { proxy } = await import('./proxy');

    await expect(proxy(makeRequest('/today'))).resolves.toMatchObject({
      kind: 'next',
    });
    expect(createServerClient).not.toHaveBeenCalled();
  });

  it('continues without creating Supabase when either public credential is absent', async () => {
    mocks.configured = true;
    mocks.url = undefined;
    mocks.anonKey = 'public-anon-key';
    const { proxy } = await import('./proxy');

    await expect(proxy(makeRequest('/today'))).resolves.toMatchObject({
      kind: 'next',
    });
    expect(createServerClient).not.toHaveBeenCalled();
    mocks.url = 'https://project.supabase.co';
    mocks.anonKey = undefined;
    await expect(proxy(makeRequest('/today'))).resolves.toMatchObject({
      kind: 'next',
    });
  });

  it('redirects an unauthenticated private route to login', async () => {
    mocks.configured = true;
    mocks.url = 'https://project.supabase.co';
    mocks.anonKey = 'public-anon-key';
    mocks.getClaims.mockResolvedValue({ data: { claims: null } });
    const { proxy } = await import('./proxy');

    await expect(proxy(makeRequest('/today'))).resolves.toMatchObject({
      kind: 'redirect',
      location: 'https://lb-care.example/login',
    });
  });

  it.each(['/login', '/sign-up', '/offline', '/auth/callback', '/'])(
    'allows unauthenticated access to public route %s',
    async (path) => {
      mocks.getClaims.mockResolvedValue({ data: { claims: null } });
      const { proxy } = await import('./proxy');

      await expect(proxy(makeRequest(path))).resolves.toMatchObject({
        kind: 'next',
      });
    },
  );

  it.each(['/login', '/sign-up', '/'])(
    'redirects an authenticated visitor away from %s',
    async (path) => {
      mocks.getClaims.mockResolvedValue({
        data: { claims: { sub: 'user-1' } },
      });
      const { proxy } = await import('./proxy');

      await expect(proxy(makeRequest(path))).resolves.toMatchObject({
        kind: 'redirect',
        location: 'https://lb-care.example/today',
      });
    },
  );

  it('refreshes request and response cookies then continues for an authenticated private route', async () => {
    mocks.getClaims.mockResolvedValue({ data: { claims: { sub: 'user-1' } } });
    const { proxy } = await import('./proxy');
    const request = makeRequest('/today');

    await expect(proxy(request)).resolves.toMatchObject({
      kind: 'next',
    });
    const options = vi.mocked(createServerClient).mock.calls.at(-1)?.[2];
    options?.cookies.setAll?.(
      [{ name: 'session', value: 'updated', options: { httpOnly: true } }],
      {},
    );
    expect(request.cookies.set).toHaveBeenCalledWith('session', 'updated');
    const refreshedResponse = vi
      .mocked(NextResponse.next)
      .mock.results.at(-1)?.value;
    expect(refreshedResponse.cookies.set).toHaveBeenCalledWith(
      'session',
      'updated',
      { httpOnly: true },
    );
  });
});
