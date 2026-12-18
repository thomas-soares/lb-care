import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { MedicationManager } from './MedicationManager';

const state = vi.hoisted(() => ({
  patient: {
    current: {
      isPending: false,
      isError: false,
      data: { id: 'p-1' } as unknown,
    },
  },
  medications: {
    current: {
      isPending: false,
      isError: false,
      data: [] as unknown[] | undefined,
      refetch: vi.fn(),
    },
  },
  save: vi.fn(),
  deactivate: vi.fn(),
}));
vi.mock('@/features/patients/hooks/useCurrentPatient', () => ({
  useCurrentPatient: () => state.patient.current,
}));
vi.mock('../hooks/useMedications', () => ({
  useMedications: () => state.medications.current,
  useSaveMedication: () => ({ mutateAsync: state.save, isPending: false }),
  useDeactivateMedication: () => ({
    mutateAsync: state.deactivate,
    isPending: false,
  }),
}));

describe('MedicationManager', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    state.patient.current = {
      isPending: false,
      isError: false,
      data: { id: 'p-1' },
    };
    state.medications.current = {
      isPending: false,
      isError: false,
      data: [],
      refetch: vi.fn(),
    };
    state.save.mockResolvedValue({ id: 'med-1' });
    state.deactivate.mockResolvedValue(undefined);
  });

  it('shows patient and medication loading/error/empty states with retry', async () => {
    const user = userEvent.setup();
    state.patient.current = {
      isPending: true,
      isError: false,
      data: undefined,
    };
    const { rerender } = render(<MedicationManager />);
    expect(screen.getByText(/Carregando medicamentos/)).toBeInTheDocument();
    state.patient.current = {
      isPending: false,
      isError: true,
      data: undefined,
    };
    rerender(<MedicationManager />);
    expect(screen.getByRole('alert')).toHaveTextContent('perfil do paciente');
    state.patient.current = { isPending: false, isError: false, data: null };
    rerender(<MedicationManager />);
    expect(screen.getByText(/Cadastre a pessoa assistida/)).toBeInTheDocument();
    state.patient.current = {
      isPending: false,
      isError: false,
      data: { id: 'p-1' },
    };
    const refetch = vi.fn();
    state.medications.current = {
      isPending: false,
      isError: true,
      data: undefined,
      refetch,
    };
    rerender(<MedicationManager />);
    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(refetch).toHaveBeenCalledOnce();
    state.medications.current = {
      isPending: false,
      isError: false,
      data: [],
      refetch: vi.fn(),
    };
    rerender(<MedicationManager />);
    expect(
      screen.getByText('Nenhum medicamento cadastrado'),
    ).toBeInTheDocument();
  });

  it('validates and creates a prescription with the selected schedule', async () => {
    const user = userEvent.setup();
    render(<MedicationManager />);
    await user.click(
      screen.getByRole('button', { name: 'Adicionar medicamento' }),
    );
    await user.click(
      screen.getByRole('button', { name: 'Salvar medicamento' }),
    );
    expect(
      await screen.findByText(/Informe o nome do medicamento/),
    ).toBeInTheDocument();
    await user.type(screen.getByLabelText(/^Nome/), 'Dipirona');
    await user.type(screen.getByLabelText(/Dose prescrita/), '500 mg');
    await user.type(
      screen.getByLabelText('Profissional prescritor (opcional)'),
      'Dra. Ana',
    );
    await user.selectOptions(screen.getByLabelText('Turno'), 'T');
    await user.click(
      screen.getByRole('button', { name: 'Salvar medicamento' }),
    );
    await waitFor(() =>
      expect(state.save).toHaveBeenCalledWith(
        expect.objectContaining({
          values: expect.objectContaining({ name: 'Dipirona', shift: 'T' }),
          medicationId: undefined,
        }),
      ),
    );
    expect(
      screen.queryByRole('heading', { name: 'Novo medicamento' }),
    ).not.toBeInTheDocument();
  });

  it('edits a medication and can cancel without saving', async () => {
    const user = userEvent.setup();
    state.medications.current = {
      isPending: false,
      isError: false,
      refetch: vi.fn(),
      data: [
        {
          id: 'med-1',
          name: 'Dipirona',
          dosage: '500 mg',
          unit: 'comprimido',
          prescribing_doctor: '',
          instructions: '',
          active: true,
          schedule: { target_time: '08:30:00', shift: 'M' },
        },
        { id: 'med-old', name: 'Inactive', active: false },
      ],
    };
    render(<MedicationManager />);
    expect(screen.getByText('08:30 · Manhã')).toBeInTheDocument();
    expect(screen.queryByText('Inactive')).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Editar' }));
    expect(
      screen.getByRole('heading', { name: 'Editar prescrição' }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(
      screen.getByRole('heading', { name: 'Dipirona' }),
    ).toBeInTheDocument();
    expect(state.save).not.toHaveBeenCalled();
  });

  it('announces save and deactivation failures and confirms deactivation on success', async () => {
    const user = userEvent.setup();
    state.medications.current = {
      isPending: false,
      isError: false,
      refetch: vi.fn(),
      data: [
        {
          id: 'med-1',
          name: 'Dipirona',
          dosage: '500 mg',
          unit: 'comprimido',
          active: true,
          schedule: null,
        },
      ],
    };
    state.save.mockRejectedValueOnce(new Error('offline'));
    render(<MedicationManager />);
    await user.click(screen.getByRole('button', { name: 'Editar' }));
    await user.click(
      screen.getByRole('button', { name: 'Salvar medicamento' }),
    );
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível salvar a prescrição',
    );
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    await user.click(screen.getByRole('button', { name: 'Desativar' }));
    state.deactivate.mockRejectedValueOnce(new Error('offline'));
    await user.click(screen.getByRole('button', { name: 'Confirmar' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível desativar',
    );
    await user.click(screen.getByRole('button', { name: 'Confirmar' }));
    await waitFor(() => expect(state.deactivate).toHaveBeenCalledWith('med-1'));
  });
});
