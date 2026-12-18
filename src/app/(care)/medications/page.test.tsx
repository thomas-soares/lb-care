import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import MedicationsPage from './page';

vi.mock('@/features/medications/components/MedicationManager', () => ({
  MedicationManager: () => <h1>Medicamentos</h1>,
}));

describe('MedicationsPage', () => {
  it('shows the medications experience', () => {
    render(<MedicationsPage />);

    expect(
      screen.getByRole('heading', { name: 'Medicamentos' }),
    ).toBeInTheDocument();
  });
});
