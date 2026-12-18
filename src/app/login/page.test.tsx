import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import LoginPage from './page';

const { authConfigured } = vi.hoisted(() => ({
  authConfigured: { value: false },
}));

vi.mock('@/env', () => ({
  get isSupabaseConfigured() {
    return authConfigured.value;
  },
}));
vi.mock('@/features/auth/components/AuthForm', () => ({
  AuthForm: ({ mode }: { mode: string }) => (
    <form aria-label={`${mode} form`} />
  ),
}));

describe('LoginPage', () => {
  beforeEach(() => {
    authConfigured.value = false;
  });

  it('shows login content and a configuration notice when auth is unavailable', () => {
    render(<LoginPage />);

    expect(
      screen.getByRole('heading', { name: 'Cuidar com mais tranquilidade.' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('form', { name: 'login form' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(
      'Configure as variáveis do Supabase',
    );
  });

  it('hides the configuration notice when auth is connected', async () => {
    authConfigured.value = true;
    const { rerender } = render(<LoginPage />);
    rerender(<LoginPage />);

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});
