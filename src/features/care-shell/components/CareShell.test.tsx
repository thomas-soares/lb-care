import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import { CareShell } from './CareShell';

const { pathname } = vi.hoisted(() => ({ pathname: { value: '/today' } }));

vi.mock('next/navigation', () => ({ usePathname: () => pathname.value }));
vi.mock('./LogoutButton', () => ({
  LogoutButton: () => <button type="button">Sair</button>,
}));

describe('CareShell', () => {
  it('shows the page content and care navigation with the current page marked', () => {
    render(
      <CareShell>
        <h1>Rotina diária</h1>
      </CareShell>,
    );

    expect(
      screen.getByRole('heading', { name: 'Rotina diária' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'LB Care, página inicial' }),
    ).toHaveAttribute('href', '/today');
    expect(
      screen.getByRole('navigation', { name: 'Navegação principal' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('navigation', { name: 'Navegação móvel' }),
    ).toBeInTheDocument();
    expect(screen.getAllByRole('link', { name: 'Hoje' })).toHaveLength(2);
    expect(screen.getAllByRole('link', { name: 'Hoje' })[0]).toHaveAttribute(
      'aria-current',
      'page',
    );
    expect(
      screen.getAllByRole('link', { name: 'Medicamentos' })[0],
    ).not.toHaveAttribute('aria-current', 'page');
    expect(screen.getByRole('button', { name: 'Sair' })).toBeInTheDocument();
  });
});
