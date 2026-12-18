import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { Button } from './Button';

describe('Button', () => {
  it('renders its label and calls the action when clicked', async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(<Button onClick={onClick}>Salvar cuidado</Button>);

    await user.click(screen.getByRole('button', { name: 'Salvar cuidado' }));

    expect(onClick).toHaveBeenCalledOnce();
  });

  it('prevents interaction while loading', () => {
    render(<Button isLoading>Salvar cuidado</Button>);

    expect(screen.getByRole('button', { name: 'Aguarde…' })).toBeDisabled();
    expect(screen.getByRole('button')).toHaveAttribute('aria-busy', 'true');
  });

  it('defaults to a non-submit button and forwards native attributes', () => {
    render(
      <Button aria-label="Abrir ajuda" disabled>
        Ajuda
      </Button>,
    );

    expect(screen.getByRole('button', { name: 'Abrir ajuda' })).toHaveAttribute(
      'type',
      'button',
    );
    expect(screen.getByRole('button', { name: 'Abrir ajuda' })).toBeDisabled();
    expect(
      screen.getByRole('button', { name: 'Abrir ajuda' }),
    ).not.toHaveAttribute('aria-busy', 'true');
  });

  it('supports its variants and sizes while keeping the action label', () => {
    const { rerender } = render(
      <Button size="sm" variant="secondary">
        Continuar
      </Button>,
    );
    expect(screen.getByRole('button', { name: 'Continuar' })).toBeEnabled();

    rerender(
      <Button size="md" variant="ghost">
        Continuar
      </Button>,
    );
    expect(screen.getByRole('button', { name: 'Continuar' })).toBeEnabled();

    rerender(
      <Button size="lg" variant="danger" type="submit">
        Continuar
      </Button>,
    );
    expect(screen.getByRole('button', { name: 'Continuar' })).toHaveAttribute(
      'type',
      'submit',
    );
  });
});
