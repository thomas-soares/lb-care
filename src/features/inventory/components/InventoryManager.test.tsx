import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { InventoryManager } from './InventoryManager';

const state = vi.hoisted(() => ({
  patient: {
    current: {
      isPending: false,
      isError: false,
      data: { id: 'p-1' } as unknown,
    },
  },
  inventory: {
    current: {
      isPending: false,
      isError: false,
      data: [] as unknown[] | undefined,
      refetch: vi.fn(),
    },
  },
  medications: { current: [] as unknown[] },
  createItem: vi.fn(),
  movement: vi.fn(),
}));
vi.mock('@/features/patients/hooks/useCurrentPatient', () => ({
  useCurrentPatient: () => state.patient.current,
}));
vi.mock('@/features/medications/hooks/useMedications', () => ({
  useMedications: () => ({ data: state.medications.current }),
}));
vi.mock('../hooks/useInventory', () => ({
  useInventoryItems: () => state.inventory.current,
  useCreateInventoryItem: () => ({
    mutateAsync: state.createItem,
    isPending: false,
  }),
  useRecordInventoryMovement: () => ({
    mutateAsync: state.movement,
    isPending: false,
  }),
}));

describe('InventoryManager', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    state.patient.current = {
      isPending: false,
      isError: false,
      data: { id: 'p-1' },
    };
    state.inventory.current = {
      isPending: false,
      isError: false,
      data: [],
      refetch: vi.fn(),
    };
    state.medications.current = [
      {
        id: '00000000-0000-4000-8000-000000000001',
        name: 'Dipirona',
        active: true,
      },
    ];
    state.createItem.mockResolvedValue('item-1');
    state.movement.mockResolvedValue('movement-1');
  });

  it('shows loading, error, missing-patient, and query retry states', async () => {
    const user = userEvent.setup();
    state.patient.current = {
      isPending: true,
      isError: false,
      data: undefined,
    };
    const { rerender } = render(<InventoryManager />);
    expect(screen.getByText(/Carregando estoque/)).toBeInTheDocument();
    state.patient.current = {
      isPending: false,
      isError: true,
      data: undefined,
    };
    rerender(<InventoryManager />);
    expect(screen.getByRole('alert')).toHaveTextContent('perfil do paciente');
    state.patient.current = { isPending: false, isError: false, data: null };
    rerender(<InventoryManager />);
    expect(screen.getByText(/Cadastre a pessoa assistida/)).toBeInTheDocument();

    state.patient.current = {
      isPending: false,
      isError: false,
      data: { id: 'p-1' },
    };
    state.inventory.current = {
      isPending: false,
      isError: true,
      data: undefined,
      refetch: vi.fn(),
    };
    rerender(<InventoryManager />);
    await user.click(screen.getByRole('button', { name: 'Tentar novamente' }));
    expect(state.inventory.current.refetch).toHaveBeenCalledOnce();
  });

  it('creates a medication stock item and reveals its initial-stock source', async () => {
    const user = userEvent.setup();
    render(<InventoryManager />);
    await user.click(screen.getByRole('button', { name: 'Adicionar item' }));
    await user.selectOptions(screen.getByLabelText('Categoria'), 'medication');
    expect(screen.getByLabelText('Medicamento cadastrado')).toBeInTheDocument();
    await user.selectOptions(
      screen.getByLabelText('Medicamento cadastrado'),
      '00000000-0000-4000-8000-000000000001',
    );
    await user.type(screen.getByLabelText('Nome do item'), 'Dipirona');
    await user.clear(screen.getByLabelText('Quantidade inicial'));
    await user.type(screen.getByLabelText('Quantidade inicial'), '12');
    expect(
      screen.getByLabelText('Origem da quantidade inicial'),
    ).toBeInTheDocument();
    await user.selectOptions(
      screen.getByLabelText('Origem da quantidade inicial'),
      'purchased',
    );
    await user.click(screen.getByRole('button', { name: 'Salvar item' }));

    await waitFor(() =>
      expect(state.createItem).toHaveBeenCalledWith(
        expect.objectContaining({
          itemType: 'medication',
          medicationId: '00000000-0000-4000-8000-000000000001',
          initialQuantity: '12',
          source: 'purchased',
        }),
      ),
    );
    expect(
      screen.queryByRole('heading', { name: 'Novo item de estoque' }),
    ).not.toBeInTheDocument();
  });

  it('shows validation and server feedback for item creation', async () => {
    const user = userEvent.setup();
    state.createItem.mockRejectedValueOnce(new Error('offline'));
    render(<InventoryManager />);
    await user.click(screen.getByRole('button', { name: 'Adicionar item' }));
    await user.click(screen.getByRole('button', { name: 'Salvar item' }));
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    await user.type(screen.getByLabelText(/Nome do item/), 'Fralda');
    await user.click(screen.getByRole('button', { name: 'Salvar item' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível cadastrar o item',
    );
  });

  it('renders low-stock feedback and handles successful and rejected movements', async () => {
    const user = userEvent.setup();
    state.inventory.current = {
      isPending: false,
      isError: false,
      refetch: vi.fn(),
      data: [
        {
          id: 'stock-1',
          item_type: 'diaper',
          name: 'Fralda M',
          current_quantity: 2,
          min_alert_quantity: 3,
          unit: 'unidades',
        },
      ],
    };
    render(<InventoryManager />);
    expect(screen.getByText('Estoque baixo')).toBeInTheDocument();
    await user.click(screen.getByText(/Registrar entrada ou saída/));
    await user.click(screen.getByRole('button', { name: 'Salvar movimento' }));
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    await user.type(screen.getByLabelText(/Quantidade/), '4');
    await user.selectOptions(screen.getByLabelText('Movimento'), 'out');
    await user.click(screen.getByRole('button', { name: 'Salvar movimento' }));
    await waitFor(() =>
      expect(state.movement).toHaveBeenCalledWith(
        expect.objectContaining({
          inventoryItemId: 'stock-1',
          values: expect.objectContaining({
            movementType: 'out',
            quantity: '4',
          }),
        }),
      ),
    );

    state.movement.mockRejectedValueOnce(new Error('negative balance'));
    await user.type(screen.getByLabelText(/Quantidade/), '1');
    await user.click(screen.getByRole('button', { name: 'Salvar movimento' }));
    expect(await screen.findByRole('alert')).toHaveTextContent(
      'A quantidade não pode deixar o saldo negativo',
    );
  });
});
