import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import ClinicalHistoryPage from './page';

vi.mock('@/features/clinical-events/components/ClinicalEventManager', () => ({
  ClinicalEventManager: () => <h1>Histórico clínico</h1>,
}));

describe('ClinicalHistoryPage', () => {
  it('shows the clinical history experience', () => {
    render(<ClinicalHistoryPage />);

    expect(
      screen.getByRole('heading', { name: 'Histórico clínico' }),
    ).toBeInTheDocument();
  });
});
