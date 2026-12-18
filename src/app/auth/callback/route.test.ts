import { afterEach, describe, expect, it, vi } from 'vitest';
import { NextRequest } from 'next/server';

const { createClientMock, exchangeCodeMock } = vi.hoisted(() => ({
  createClientMock: vi.fn(),
  exchangeCodeMock: vi.fn(),
}));

vi.mock('@/lib/supabase/server', () => ({
  createClient: createClientMock,
}));

function makeRequest(query = '') {
  return new NextRequest(`https://lb-care.example/auth/callback${query}`);
}

describe('authentication callback route', () => {
  afterEach(() => {
    createClientMock.mockReset();
    exchangeCodeMock.mockReset();
  });

  it('redirects to the auth error route when the code is missing', async () => {
    createClientMock.mockResolvedValue({
      auth: { exchangeCodeForSession: exchangeCodeMock },
    });

    const { GET } = await import('./route');
    const response = await GET(makeRequest());

    expect(response.headers.get('location')).toBe(
      'https://lb-care.example/auth/auth-code-error',
    );
    expect(exchangeCodeMock).not.toHaveBeenCalled();
  });

  it('redirects to the auth error route when Supabase is unavailable', async () => {
    createClientMock.mockResolvedValue(null);

    const { GET } = await import('./route');
    const response = await GET(makeRequest('?code=valid-code'));

    expect(response.headers.get('location')).toBe(
      'https://lb-care.example/auth/auth-code-error',
    );
  });

  it('redirects to the auth error route when code exchange fails', async () => {
    exchangeCodeMock.mockResolvedValue({ error: new Error('Invalid code') });
    createClientMock.mockResolvedValue({
      auth: { exchangeCodeForSession: exchangeCodeMock },
    });

    const { GET } = await import('./route');
    const response = await GET(makeRequest('?code=invalid-code'));

    expect(exchangeCodeMock).toHaveBeenCalledWith('invalid-code');
    expect(response.headers.get('location')).toBe(
      'https://lb-care.example/auth/auth-code-error',
    );
  });

  it('redirects to the safe requested path after exchanging a valid code', async () => {
    exchangeCodeMock.mockResolvedValue({ error: null });
    createClientMock.mockResolvedValue({
      auth: { exchangeCodeForSession: exchangeCodeMock },
    });

    const { GET } = await import('./route');
    const response = await GET(
      makeRequest('?code=valid-code&next=%2Fpatient%3Ftab%3Dnotes'),
    );

    expect(response.headers.get('location')).toBe(
      'https://lb-care.example/patient?tab=notes',
    );
  });
});
