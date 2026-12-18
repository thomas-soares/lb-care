import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import TodayPage from './page';
import { useCareLogsForDay } from '@/features/care-logs/hooks/useCareLogs';
import { useCurrentPatient } from '@/features/patients/hooks/useCurrentPatient';
import type { Tables } from '@/lib/supabase/database.types';

vi.mock('@/features/patients/hooks/useCurrentPatient', () => ({
  useCurrentPatient: vi.fn(),
}));
vi.mock('@/features/care-logs/hooks/useCareLogs', () => ({
  useCareLogsForDay: vi.fn(),
}));
vi.mock('@/features/care-logs/components/CareLogForm', () => ({
  CareLogForm: ({
    onCancel,
    onSaved,
  }: {
    onCancel: () => void;
    onSaved: () => void;
  }) => (
    <section aria-label="Novo cuidado">
      <button onClick={onSaved} type="button">
        Salvar cuidado
      </button>
      <button onClick={onCancel} type="button">
        Cancelar cuidado
      </button>
    </section>
  ),
}));
vi.mock('@/features/observations/components/DailyObservationSection', () => ({
  DailyObservationSection: () => <section aria-label="Observações do dia" />,
}));

const patient = {
  id: 'patient-1',
  name: 'Maria da Silva',
  daily_water_goal_ml: 1800,
  is_melhor_em_casa: true,
};

function createCareLog(
  overrides: Partial<Tables<'care_logs'>>,
): Tables<'care_logs'> {
  return {
    id: 'log-default',
    created_at: '2026-12-17T00:00:00.000Z',
    patient_id: patient.id,
    schedule_id: null,
    category: 'water',
    medication_id: null,
    shift: 'M',
    performed_at: '2026-12-17T08:00:00.000Z',
    performed_by_id: null,
    performed_by_name: 'Caregiver',
    status: 'done',
    notes: '',
    volume_ml: null,
    infusion_type: null,
    flush_water_ml: null,
    diaper_type: null,
    aspect: '',
    location: '',
    dressing_type: '',
    wound_aspect: '',
    ...overrides,
  };
}

function setPatientQuery(value: object) {
  vi.mocked(useCurrentPatient).mockReturnValue(
    value as ReturnType<typeof useCurrentPatient>,
  );
}

function setLogsQuery(value: object) {
  vi.mocked(useCareLogsForDay).mockReturnValue(
    value as ReturnType<typeof useCareLogsForDay>,
  );
}

describe('TodayPage', () => {
  beforeEach(() => {
    setPatientQuery({
      isPending: false,
      isError: false,
      data: null,
      refetch: vi.fn(),
    });
    setLogsQuery({
      isPending: false,
      isError: false,
      data: [],
      refetch: vi.fn(),
    });
  });

  it('shows a loading state while the patient profile is pending', () => {
    setPatientQuery({
      isPending: true,
      isError: false,
      data: undefined,
      refetch: vi.fn(),
    });

    render(<TodayPage />);

    expect(
      screen.getByText('Carregando a rotina de hoje…'),
    ).toBeInTheDocument();
  });

  it('offers a retry when the patient profile fails to load', async () => {
    const refetch = vi.fn();
    setPatientQuery({
      isPending: false,
      isError: true,
      data: undefined,
      refetch,
    });
    const user = userEvent.setup();
    render(<TodayPage />);

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Não foi possível carregar a rotina.',
    );
    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(refetch).toHaveBeenCalledOnce();
  });

  it('guides the caregiver to create a patient profile', () => {
    render(<TodayPage />);

    expect(
      screen.getByRole('heading', { name: 'Cadastre a pessoa assistida' }),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('link', { name: 'Cadastrar perfil' }),
    ).toHaveAttribute('href', '/patient');
  });

  it('shows an empty daily routine and allows the caregiver to start and cancel a log', async () => {
    setPatientQuery({
      isPending: false,
      isError: false,
      data: patient,
      refetch: vi.fn(),
    });
    const user = userEvent.setup();
    render(<TodayPage />);

    expect(
      screen.getByRole('heading', { name: 'Olá, cuidador' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Maria da Silva')).toBeInTheDocument();
    expect(screen.getByText('Meta diária: 1.800 ml')).toBeInTheDocument();
    expect(screen.getByText('Melhor em Casa')).toBeInTheDocument();
    expect(
      screen.getByText('Ainda não há cuidados registrados hoje.'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('region', { name: 'Observações do dia' }),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: '+ Registrar cuidado' }),
    );
    expect(
      screen.getByRole('region', { name: 'Novo cuidado' }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Cancelar cuidado' }));
    expect(
      screen.queryByRole('region', { name: 'Novo cuidado' }),
    ).not.toBeInTheDocument();
  });

  it('shows a retry action when today’s care logs fail', async () => {
    const refetch = vi.fn();
    setPatientQuery({
      isPending: false,
      isError: false,
      data: patient,
      refetch: vi.fn(),
    });
    setLogsQuery({ isPending: false, isError: true, data: undefined, refetch });
    const user = userEvent.setup();
    render(<TodayPage />);

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Não foi possível carregar os registros de hoje.',
    );
    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(refetch).toHaveBeenCalledOnce();
  });

  it('renders records by shift, sums completed fluids, and opens the form from the list action', async () => {
    setPatientQuery({
      isPending: false,
      isError: false,
      data: patient,
      refetch: vi.fn(),
    });
    setLogsQuery({
      isPending: false,
      isError: false,
      data: [
        createCareLog({
          id: 'log-water',
          category: 'water',
          shift: 'M',
          status: 'done',
          performed_at: '2026-12-17T08:30:00.000Z',
          performed_by_name: 'Ana',
          volume_ml: 200,
        }),
        createCareLog({
          id: 'log-diet',
          category: 'enteral_diet',
          shift: 'T',
          status: 'done',
          performed_at: '2026-12-17T13:15:00.000Z',
          performed_by_name: 'Bia',
          volume_ml: 300,
          flush_water_ml: 50,
          location: 'Quarto',
          notes: 'Bem tolerada',
        }),
        createCareLog({
          id: 'log-diaper',
          category: 'diaper',
          shift: 'N',
          status: 'refused',
          performed_at: '2026-12-17T21:00:00.000Z',
          performed_by_name: 'Caio',
        }),
        createCareLog({
          id: 'log-dressing',
          category: 'dressing',
          shift: 'Md',
          status: 'skipped',
          performed_at: '2026-12-17T02:00:00.000Z',
          performed_by_name: 'Dani',
          location: 'Braço',
        }),
        createCareLog({
          id: 'log-medication',
          category: 'medication',
          shift: 'M',
          status: 'delayed',
          performed_at: '2026-12-17T09:00:00.000Z',
          performed_by_name: 'Eva',
          notes: 'Aguardando',
        }),
      ],
    });
    const user = userEvent.setup();
    render(<TodayPage />);

    expect(screen.getByText('550', { exact: true })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Manhã' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Tarde' })).toBeInTheDocument();
    expect(screen.getByRole('region', { name: 'Noite' })).toBeInTheDocument();
    expect(
      screen.getByRole('region', { name: 'Madrugada' }),
    ).toBeInTheDocument();
    expect(screen.getByText('Medicamento')).toBeInTheDocument();
    expect(screen.getByText('Dieta enteral')).toBeInTheDocument();
    expect(screen.getByText('Troca de fralda')).toBeInTheDocument();
    expect(screen.getByText('Curativo')).toBeInTheDocument();
    expect(screen.getAllByText('Realizado')).toHaveLength(2);
    expect(screen.getByText('Atrasado')).toBeInTheDocument();
    expect(screen.getByText('Não realizado')).toBeInTheDocument();
    expect(screen.getByText('Recusado')).toBeInTheDocument();
    expect(
      screen.getByText('300 ml · Quarto · Bem tolerada'),
    ).toBeInTheDocument();

    await user.click(
      screen.getByRole('button', { name: 'Adicionar registro' }),
    );
    expect(
      screen.getByRole('region', { name: 'Novo cuidado' }),
    ).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Salvar cuidado' }));
    expect(
      screen.queryByRole('region', { name: 'Novo cuidado' }),
    ).not.toBeInTheDocument();
  });

  it('uses the fallback label when the water goal is missing and shows pending logs', () => {
    setPatientQuery({
      isPending: false,
      isError: false,
      data: { ...patient, daily_water_goal_ml: null, is_melhor_em_casa: false },
      refetch: vi.fn(),
    });
    setLogsQuery({
      isPending: true,
      isError: false,
      data: undefined,
      refetch: vi.fn(),
    });
    render(<TodayPage />);

    expect(screen.getByText('Meta não configurada')).toBeInTheDocument();
    expect(screen.getByText('Rotina de cuidados')).toBeInTheDocument();
    expect(screen.getByText('Carregando registros…')).toBeInTheDocument();
  });
});
