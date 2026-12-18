import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';
import PatientPage from './page';

vi.mock('@/features/patients/components/PatientForm', () => ({
  PatientForm: () => <form aria-label="Perfil da pessoa assistida" />,
}));

describe('PatientPage', () => {
  it('explains the page and provides the patient form', () => {
    render(<PatientPage />);

    expect(
      screen.getByRole('heading', { name: 'Pessoa assistida' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('form', { name: 'Perfil da pessoa assistida' }),
    ).toBeInTheDocument();
  });
});
