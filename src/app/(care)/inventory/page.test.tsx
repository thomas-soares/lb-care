import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import InventoryPage from './page';

vi.mock('@/features/inventory/components/InventoryManager', () => ({
  InventoryManager: () => <h1>Estoque</h1>,
}));

describe('InventoryPage', () => {
  it('shows the inventory experience', () => {
    render(<InventoryPage />);

    expect(
      screen.getByRole('heading', { name: 'Estoque' }),
    ).toBeInTheDocument();
  });
});
