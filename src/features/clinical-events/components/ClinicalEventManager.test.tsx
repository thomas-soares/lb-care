import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { ClinicalEventManager } from './ClinicalEventManager';

const state = vi.hoisted(() => ({
  patient: {
    current: {
      isPending: false,
      isError: false,
      data: { id: 'p-1', name: 'Ana', is_melhor_em_casa: true } as unknown,
    },
  },
  events: {
    current: {
      isPending: false,
      isError: false,
      data: [] as unknown[] | undefined,
      refetch: vi.fn(),
    },
  },
  eventsFilter: 'all',
  mutateAsync: vi.fn(),
}));
vi.mock('@/features/patients/hooks/useCurrentPatient', () => ({
  useCurrentPatient: () => state.patient.current,
}));
vi.mock('../hooks/useClinicalEvents', () => ({
  useClinicalEvents: (_id: string, filter: string) => {
    state.eventsFilter = filter;
    return state.events.current;
  },
  useCreateClinicalEvent: () => ({
    mutateAsync: state.mutateAsync,
    isPending: false,
  }),
}));

describe('ClinicalEventManager', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    state.patient.current = {
      isPending: false,
      isError: false,
      data: { id: 'p-1', name: 'Ana', is_melhor_em_casa: true },
    };
    state.events.current = {
      isPending: false,
      isError: false,
      data: [],
      refetch: vi.fn(),
    };
    state.mutateAsync.mockResolvedValue({ id: 'event-1' });
  });

  it('shows patient loading, error, and missing-profile states', () => {
    state.patient.current = {
      isPending: true,
      isError: false,
      data: undefined,
    };
    const { rerender } = render(<ClinicalEventManager />);
    expect(screen.getByText(/Carregando hist/)).toBeInTheDocument();

    state.patient.current = {
      isPending: false,
      isError: true,
      data: undefined,
    };
    rerender(<ClinicalEventManager />);
    expect(screen.getByRole('alert')).toHaveTextContent('perfil do paciente');

    state.patient.current = { isPending: false, isError: false, data: null };
    rerender(<ClinicalEventManager />);
    expect(screen.getByText(/Cadastre a pessoa assistida/)).toBeInTheDocument();
  });

  it('filters the event list and retries after a query error', async () => {
    const user = userEvent.setup();
    const refetch = vi.fn();
    state.events.current = {
      isPending: false,
      isError: true,
      data: undefined,
      refetch,
    };
    render(<ClinicalEventManager />);

    await user.selectOptions(
      screen.getByLabelText('Filtrar histórico'),
      'exam',
    );
    expect(state.eventsFilter).toBe('exam');
    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(refetch).toHaveBeenCalledOnce();
  });

  it('renders event details and the empty state from query results', () => {
    state.events.current = {
      isPending: false,
      isError: false,
      refetch: vi.fn(),
      data: [
        {
          id: 'e-1',
          event_type: 'consultation',
          status: 'scheduled',
          title: 'Consulta cardiológica',
          occurred_at: '2026-12-01T10:00:00.000Z',
          professional_name: 'Dra. Silva',
          specialty: 'Cardiologia',
          location: 'Clínica',
          summary_notes: 'Retorno em 30 dias',
        },
      ],
    };
    const { rerender } = render(<ClinicalEventManager />);
    expect(
      screen.getByRole('heading', { name: 'Consulta cardiológica' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Agendado')).toBeInTheDocument();
    expect(screen.getByText('Retorno em 30 dias')).toBeInTheDocument();

    state.events.current = {
      isPending: false,
      isError: false,
      data: [],
      refetch: vi.fn(),
    };
    rerender(<ClinicalEventManager />);
    expect(screen.getByText('Nenhum evento encontrado')).toBeInTheDocument();
  });

  it('validates and submits a new event, closing the form after success', async () => {
    const user = userEvent.setup();
    render(<ClinicalEventManager />);
    await user.click(screen.getByRole('button', { name: 'Registrar evento' }));
    await user.click(screen.getByRole('button', { name: 'Salvar evento' }));
    expect(await screen.findByText(/Informe o motivo/)).toBeInTheDocument();
    expect(state.mutateAsync).not.toHaveBeenCalled();

    await user.selectOptions(screen.getByLabelText('Tipo de evento'), 'exam');
    expect(screen.getByLabelText(/Nome do exame/)).toBeInTheDocument();
    expect(
      screen.queryByLabelText('Função ou especialidade'),
    ).not.toBeInTheDocument();
    await user.type(screen.getByLabelText(/Nome do exame/), 'Hemograma');
    await user.type(
      screen.getByLabelText(/Laboratório ou serviço/),
      'Lab Central',
    );
    await user.click(screen.getByRole('button', { name: 'Salvar evento' }));

    await waitFor(() =>
      expect(state.mutateAsync).toHaveBeenCalledWith(
        expect.objectContaining({ eventType: 'exam', title: 'Hemograma' }),
      ),
    );
    expect(
      screen.queryByRole('heading', { name: 'Novo registro clínico' }),
    ).not.toBeInTheDocument();
  });

  it('keeps the form open and announces a failed save', async () => {
    const user = userEvent.setup();
    state.mutateAsync.mockRejectedValueOnce(new Error('offline'));
    render(<ClinicalEventManager />);
    await user.click(screen.getByRole('button', { name: 'Registrar evento' }));
    await user.type(
      screen.getByLabelText('Motivo da visita'),
      'Acompanhamento',
    );
    await user.type(screen.getByLabelText('Profissional'), 'Equipe de saúde');
    await user.click(screen.getByRole('button', { name: 'Salvar evento' }));
    expect(await screen.findByText(/salvar este evento/)).toBeInTheDocument();
  });
});
