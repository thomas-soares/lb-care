import { render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import SignUpPage from './page';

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

describe('SignUpPage', () => {
  beforeEach(() => {
    authConfigured.value = false;
  });

  it('shows account creation instructions and the signup form', () => {
    render(<SignUpPage />);

    expect(
      screen.getByRole('heading', { name: 'Crie seu acesso.' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('form', { name: 'signup form' }),
    ).toBeInTheDocument();
    expect(screen.getByRole('status')).toHaveTextContent(
      'Configure as variáveis do Supabase',
    );
  });

  it('hides the configuration notice when auth is connected', () => {
    authConfigured.value = true;
    const { rerender } = render(<SignUpPage />);
    rerender(<SignUpPage />);

    expect(screen.queryByRole('status')).not.toBeInTheDocument();
  });
});
