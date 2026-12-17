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
  });
});
