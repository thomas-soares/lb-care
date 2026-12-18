import { render, screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import AuthCodeErrorPage from './page';

describe('AuthCodeErrorPage', () => {
  it('explains the expired link and offers a way back to login', () => {
    render(<AuthCodeErrorPage />);

    expect(
      screen.getByRole('heading', {
        name: 'Não foi possível confirmar seu acesso',
      }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Voltar para entrar' }),
    ).toHaveAttribute('href', '/login');
  });
});
