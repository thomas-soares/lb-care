import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { PatientForm } from './PatientForm';

const state = vi.hoisted(() => ({
  patient: {
    current: { isPending: false, isError: false, data: null as unknown },
  },
  create: vi.fn(),
  update: vi.fn(),
}));
vi.mock('../hooks/useCurrentPatient', () => ({
  useCurrentPatient: () => state.patient.current,
  useCreatePatient: () => ({ mutateAsync: state.create, isPending: false }),
  useUpdatePatient: () => ({ mutateAsync: state.update, isPending: false }),
}));

describe('PatientForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    state.patient.current = { isPending: false, isError: false, data: null };
    state.create.mockResolvedValue('p-1');
    state.update.mockResolvedValue(undefined);
  });

  it('shows loading and recoverable patient-loading errors', () => {
    state.patient.current = {
      isPending: true,
      isError: false,
      data: undefined,
    };
    const { rerender } = render(<PatientForm />);
    expect(
      screen.getByText(/Carregando dados do paciente/),
    ).toBeInTheDocument();
    state.patient.current = {
      isPending: false,
      isError: true,
      data: undefined,
    };
    rerender(<PatientForm />);
    expect(screen.getByRole('alert')).toHaveTextContent(
      'Não foi possível carregar',
    );
  });

  it('requires a name and creates a patient with program details', async () => {
    const user = userEvent.setup();
    render(<PatientForm />);
    await user.click(
      screen.getByRole('button', { name: 'Cadastrar paciente' }),
    );
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    await user.type(
      screen.getByLabelText(/Nome da pessoa assistida/),
      'Maria Silva',
    );
    await user.click(
      screen.getByRole('checkbox', { name: /A pessoa participa/ }),
    );
    expect(screen.getByLabelText(/Data de in/)).toBeInTheDocument();
    await user.click(
      screen.getByRole('button', { name: 'Cadastrar paciente' }),
    );
    await waitFor(() =>
      expect(state.create).toHaveBeenCalledWith(
        expect.objectContaining({ name: 'Maria Silva', isMelhorEmCasa: true }),
      ),
    );
  });

  it('updates an existing profile and displays server errors', async () => {
    const user = userEvent.setup();
    state.patient.current = {
      isPending: false,
      isError: false,
      data: {
        id: 'p-1',
        name: 'Maria',
        birth_date: null,
        is_melhor_em_casa: false,
        melhor_em_casa_start_date: null,
        melhor_em_casa_notes: '',
        daily_water_goal_ml: null,
        notes: '',
      },
    };
    state.update.mockRejectedValueOnce(new Error('offline'));
    render(<PatientForm />);
    expect(screen.getByText('Maria')).toBeInTheDocument();
    expect(
      screen.queryByLabelText('Nome da pessoa assistida'),
    ).not.toBeInTheDocument();
    await user.click(
      screen.getByRole('checkbox', { name: 'Participa do Melhor em Casa' }),
    );
    await user.type(screen.getByLabelText(/Data de in/), '2026-12-01');
    await user.type(screen.getByLabelText(/Observa/), 'Visita semanal');
    await user.click(screen.getByRole('button', { name: 'Salvar perfil' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível salvar',
    );
    expect(state.update).toHaveBeenCalledWith(
      expect.objectContaining({
        patientId: 'p-1',
        values: expect.objectContaining({
          isMelhorEmCasa: true,
          melhorEmCasaStartDate: '2026-12-01',
        }),
      }),
    );
  });
});
