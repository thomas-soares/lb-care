import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AuthForm } from './AuthForm';

const { authState, router } = vi.hoisted(() => ({
  authState: {
    client: null as null | { auth: Record<string, ReturnType<typeof vi.fn>> },
  },
  router: { replace: vi.fn(), refresh: vi.fn() },
}));

vi.mock('next/navigation', () => ({ useRouter: () => router }));
vi.mock('@/lib/supabase/client', () => ({
  createClient: () => authState.client,
}));

function createAuthClient() {
  return {
    auth: {
      signInWithPassword: vi.fn(),
      signUp: vi.fn(),
    },
  };
}

describe('AuthForm', () => {
  beforeEach(() => {
    authState.client = null;
    router.replace.mockReset();
    router.refresh.mockReset();
  });

  it('shows validation messages before attempting an invalid login', async () => {
    const user = userEvent.setup();
    const client = createAuthClient();
    authState.client = client;
    render(<AuthForm mode="login" />);

    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(screen.getByText('Informe um e-mail válido.')).toHaveAttribute(
      'role',
      'alert',
    );
    expect(screen.getByLabelText(/Senha/)).toHaveAttribute(
      'aria-invalid',
      'true',
    );
    expect(client.auth.signInWithPassword).not.toHaveBeenCalled();
  });

  it('shows an actionable message when Supabase is not configured', async () => {
    const user = userEvent.setup();
    render(<AuthForm mode="login" />);
    await user.type(screen.getByLabelText('E-mail'), 'care@example.com');
    await user.type(screen.getByLabelText('Senha'), 'secure-pass');
    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Peça ao responsável pelo app para conectar o Supabase.',
    );
  });

  it('reports sign-in errors without navigating', async () => {
    const user = userEvent.setup();
    const client = createAuthClient();
    client.auth.signInWithPassword.mockResolvedValue({
      error: new Error('invalid'),
    });
    authState.client = client;
    render(<AuthForm mode="login" />);
    await user.type(screen.getByLabelText('E-mail'), 'care@example.com');
    await user.type(screen.getByLabelText('Senha'), 'secure-pass');
    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível entrar. Confira seu e-mail e senha.',
    );
    expect(router.replace).not.toHaveBeenCalled();
  });

  it('navigates after a successful login', async () => {
    const user = userEvent.setup();
    const client = createAuthClient();
    client.auth.signInWithPassword.mockResolvedValue({ error: null });
    authState.client = client;
    render(<AuthForm mode="login" />);
    await user.type(screen.getByLabelText('E-mail'), 'care@example.com');
    await user.type(screen.getByLabelText('Senha'), 'secure-pass');
    await user.click(screen.getByRole('button', { name: 'Entrar' }));

    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/'));
    expect(router.refresh).toHaveBeenCalledOnce();
    expect(client.auth.signInWithPassword).toHaveBeenCalledWith({
      email: 'care@example.com',
      password: 'secure-pass',
    });
  });

  it('validates the name and password on signup', async () => {
    const user = userEvent.setup();
    render(<AuthForm mode="signup" />);
    await user.type(screen.getByLabelText('E-mail'), 'care@example.com');
    await user.click(screen.getByRole('button', { name: 'Criar conta' }));

    expect(screen.getByRole('textbox', { name: /Seu nome/ })).toHaveAttribute(
      'aria-invalid',
      'true',
    );
    expect(screen.getByText('Informe seu nome.')).toHaveAttribute(
      'role',
      'alert',
    );
    expect(
      screen.getByText('A senha precisa ter pelo menos 8 caracteres.'),
    ).toBeInTheDocument();
  });

  it('asks the new user to confirm their email when signup has no session', async () => {
    const user = userEvent.setup();
    const client = createAuthClient();
    client.auth.signUp.mockResolvedValue({
      data: { session: null },
      error: null,
    });
    authState.client = client;
    render(<AuthForm mode="signup" />);
    await user.type(screen.getByLabelText('Seu nome'), 'Ana cuidadora');
    await user.type(screen.getByLabelText('E-mail'), 'ana@example.com');
    await user.type(screen.getByLabelText('Senha'), 'secure-pass');
    await user.click(screen.getByRole('button', { name: 'Criar conta' }));

    expect(await screen.findByRole('status')).toHaveTextContent(
      'Conta criada. Confira seu e-mail para confirmar o acesso.',
    );
    expect(client.auth.signUp).toHaveBeenCalledWith(
      expect.objectContaining({
        email: 'ana@example.com',
        options: expect.objectContaining({
          data: { full_name: 'Ana cuidadora' },
          emailRedirectTo: expect.stringContaining(
            '/auth/callback?next=/today',
          ),
        }),
      }),
    );
    expect(router.replace).not.toHaveBeenCalled();
  });

  it('reports signup errors and navigates when signup creates a session', async () => {
    const user = userEvent.setup();
    const client = createAuthClient();
    client.auth.signUp.mockResolvedValueOnce({
      data: { session: null },
      error: new Error('already registered'),
    });
    client.auth.signUp.mockResolvedValueOnce({
      data: { session: { access_token: 'token' } },
      error: null,
    });
    authState.client = client;
    render(<AuthForm mode="signup" />);
    await user.type(screen.getByLabelText('Seu nome'), 'Ana cuidadora');
    await user.type(screen.getByLabelText('E-mail'), 'ana@example.com');
    await user.type(screen.getByLabelText('Senha'), 'secure-pass');
    await user.click(screen.getByRole('button', { name: 'Criar conta' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'already registered',
    );

    await user.click(screen.getByRole('button', { name: 'Criar conta' }));
    await waitFor(() => expect(router.replace).toHaveBeenCalledWith('/'));
    expect(router.refresh).toHaveBeenCalledOnce();
  });
});
