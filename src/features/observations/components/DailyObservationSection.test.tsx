import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { DailyObservationSection } from './DailyObservationSection';

const state = vi.hoisted(() => ({
  observations: {
    current: {
      isPending: false,
      isError: false,
      data: [] as unknown[] | undefined,
    },
  },
  mutateAsync: vi.fn(),
}));
vi.mock('../hooks/useDailyObservations', () => ({
  useDailyObservations: () => state.observations.current,
  useCreateDailyObservation: () => ({
    mutateAsync: state.mutateAsync,
    isPending: false,
  }),
}));

describe('DailyObservationSection', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    state.observations.current = { isPending: false, isError: false, data: [] };
    state.mutateAsync.mockResolvedValue({ id: 'observation-1' });
  });

  it('renders loading, error, empty, and recorded observation states', () => {
    state.observations.current = {
      isPending: true,
      isError: false,
      data: undefined,
    };
    const { rerender } = render(
      <DailyObservationSection patientId="p-1" date="2026-12-17" />,
    );
    expect(screen.getByText(/Carregando observa/)).toBeInTheDocument();
    state.observations.current = {
      isPending: false,
      isError: true,
      data: undefined,
    };
    rerender(<DailyObservationSection patientId="p-1" date="2026-12-17" />);
    expect(screen.getByRole('alert')).toHaveTextContent(
      'histórico de observações',
    );
    state.observations.current = { isPending: false, isError: false, data: [] };
    rerender(<DailyObservationSection patientId="p-1" date="2026-12-17" />);
    expect(screen.getByText(/Nenhuma observa/)).toBeInTheDocument();
    state.observations.current = {
      isPending: false,
      isError: false,
      data: [
        {
          id: 'o-1',
          date: '2026-12-16',
          shift: null,
          mood: '',
          lucidity: '',
          notes: '',
        },
      ],
    };
    rerender(<DailyObservationSection patientId="p-1" date="2026-12-17" />);
    expect(
      screen.getByText('Sem classificação de humor ou lucidez'),
    ).toBeInTheDocument();
  });

  it('validates and saves a daily observation, then closes the form', async () => {
    const user = userEvent.setup();
    render(<DailyObservationSection patientId="p-1" date="2026-12-17" />);
    await user.click(
      screen.getByRole('button', { name: 'Adicionar observação' }),
    );
    expect(screen.getByLabelText('Data')).toHaveValue('2026-12-17');
    await user.clear(screen.getByLabelText(/Data/));
    await user.click(screen.getByRole('button', { name: 'Salvar observação' }));
    expect(await screen.findByText(/Informe a data/)).toBeInTheDocument();
    await user.type(screen.getByLabelText(/Data/), '2026-12-17');
    await user.selectOptions(screen.getByLabelText('Humor'), 'Calmo');
    await user.selectOptions(screen.getByLabelText('Lucidez'), 'Confuso');
    await user.type(screen.getByLabelText('Observações'), 'Dormiu bem');
    await user.click(screen.getByRole('button', { name: 'Salvar observação' }));
    await waitFor(() =>
      expect(state.mutateAsync).toHaveBeenCalledWith(
        expect.objectContaining({
          date: '2026-12-17',
          mood: 'Calmo',
          lucidity: 'Confuso',
          notes: 'Dormiu bem',
        }),
      ),
    );
    expect(
      screen.queryByRole('button', { name: 'Salvar observação' }),
    ).not.toBeInTheDocument();
  });

  it('keeps the form visible and reports a failed save', async () => {
    const user = userEvent.setup();
    state.mutateAsync.mockRejectedValueOnce(new Error('offline'));
    render(<DailyObservationSection patientId="p-1" date="2026-12-17" />);
    await user.click(
      screen.getByRole('button', { name: 'Adicionar observação' }),
    );
    await user.click(screen.getByRole('button', { name: 'Salvar observação' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível salvar',
    );
  });
});
