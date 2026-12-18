import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { CareLogForm } from './CareLogForm';

const { mutateAsync, inventoryData, medicationsData, createClient } =
  vi.hoisted(() => ({
    mutateAsync: vi.fn(),
    inventoryData: { current: [] as unknown[] },
    medicationsData: { current: [] as unknown[] },
    createClient: vi.fn(),
  }));

vi.mock('@/features/care-logs/hooks/useCareLogs', () => ({
  useCreateCareLog: () => ({ mutateAsync, isPending: false }),
}));
vi.mock('@/features/inventory/hooks/useInventory', () => ({
  useInventoryItems: () => ({ data: inventoryData.current }),
}));
vi.mock('@/features/medications/hooks/useMedications', () => ({
  useMedications: () => ({ data: medicationsData.current }),
}));
vi.mock('@/lib/supabase/client', () => ({ createClient }));

describe('CareLogForm', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    inventoryData.current = [];
    medicationsData.current = [];
    createClient.mockReturnValue(null);
    mutateAsync.mockResolvedValue({ id: 'log-1' });
  });

  it('saves a valid care log and notifies the parent', async () => {
    const user = userEvent.setup();
    const onSaved = vi.fn();
    render(
      <CareLogForm
        patientId="patient-1"
        onSaved={onSaved}
        onCancel={vi.fn()}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Salvar registro' }));

    await waitFor(() => expect(mutateAsync).toHaveBeenCalledTimes(1));
    expect(mutateAsync.mock.calls[0][0]).toMatchObject({
      category: 'medication',
      performedByName: 'Cuidador',
    });
    expect(onSaved).toHaveBeenCalledOnce();
  });

  it('shows validation feedback and does not save incomplete water records', async () => {
    const user = userEvent.setup();
    render(
      <CareLogForm
        patientId="patient-1"
        onSaved={vi.fn()}
        onCancel={vi.fn()}
      />,
    );

    await user.selectOptions(screen.getByLabelText('Tipo de cuidado'), 'water');
    await user.click(screen.getByRole('button', { name: 'Salvar registro' }));

    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(mutateAsync).not.toHaveBeenCalled();
  });

  it('filters inventory by medication and clears inventory selection for unrelated categories', async () => {
    const user = userEvent.setup();
    medicationsData.current = [
      { id: 'med-1', name: 'Remédio', dosage: '10 mg', active: true },
    ];
    inventoryData.current = [
      {
        id: 'stock-1',
        name: 'Remédio',
        item_type: 'medication',
        medication_id: 'med-1',
        current_quantity: 3,
        unit: 'comprimidos',
      },
      {
        id: 'stock-2',
        name: 'Outro',
        item_type: 'medication',
        medication_id: 'med-2',
        current_quantity: 4,
        unit: 'unidades',
      },
      {
        id: 'stock-3',
        name: 'Fralda',
        item_type: 'diaper',
        medication_id: null,
        current_quantity: 8,
        unit: 'unidades',
      },
    ];
    render(
      <CareLogForm
        patientId="patient-1"
        onSaved={vi.fn()}
        onCancel={vi.fn()}
      />,
    );

    await user.selectOptions(
      screen.getByLabelText('Medicamento (opcional)'),
      'med-1',
    );
    await user.click(
      screen.getByRole('checkbox', { name: /Dar baixa no estoque/ }),
    );
    expect(
      screen.getByRole('option', { name: /Remédio · 3/ }),
    ).toBeInTheDocument();
    expect(
      screen.queryByRole('option', { name: /Outro/ }),
    ).not.toBeInTheDocument();

    await user.selectOptions(screen.getByLabelText('Tipo de cuidado'), 'water');
    expect(screen.queryByLabelText('Item usado')).not.toBeInTheDocument();
  });

  it('shows the fields that match enteral diet, diaper, and dressing care', async () => {
    const user = userEvent.setup();
    inventoryData.current = [
      {
        id: 'stock-diaper',
        name: 'Fralda',
        item_type: 'diaper',
        medication_id: null,
        current_quantity: 8,
        unit: 'unidades',
      },
    ];
    render(
      <CareLogForm
        patientId="patient-1"
        onSaved={vi.fn()}
        onCancel={vi.fn()}
      />,
    );

    const category = screen.getByLabelText('Tipo de cuidado');
    await user.selectOptions(category, 'enteral_diet');
    expect(screen.getByLabelText('Tipo de infusão')).toBeInTheDocument();
    expect(
      screen.getByLabelText('Água de lavagem em ml (opcional)'),
    ).toBeInTheDocument();
    expect(screen.getByLabelText('Volume em ml')).toBeInTheDocument();

    await user.selectOptions(category, 'diaper');
    expect(screen.getByLabelText('Tipo de troca')).toBeInTheDocument();
    await user.click(
      screen.getByRole('checkbox', { name: /Dar baixa no estoque/ }),
    );
    expect(
      screen.getByRole('option', { name: /Fralda · 8/ }),
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText('Aspecto ou observação (opcional)'),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText('Tipo de infusão')).not.toBeInTheDocument();

    await user.selectOptions(category, 'dressing');
    expect(screen.getByLabelText('Local do curativo')).toBeInTheDocument();
    expect(
      screen.getByLabelText('Materiais usados (opcional)'),
    ).toBeInTheDocument();
    expect(
      screen.getByLabelText('Aspecto observado (opcional)'),
    ).toBeInTheDocument();
    expect(screen.queryByLabelText('Tipo de troca')).not.toBeInTheDocument();
  });

  it('shows conditional validation errors for volume, diaper type, dressing location, and stock', async () => {
    const user = userEvent.setup();
    render(
      <CareLogForm
        patientId="patient-1"
        onSaved={vi.fn()}
        onCancel={vi.fn()}
      />,
    );
    const category = screen.getByLabelText('Tipo de cuidado');
    const submit = screen.getByRole('button', { name: 'Salvar registro' });

    await user.selectOptions(category, 'enteral_diet');
    await user.click(submit);
    expect(
      await screen.findByText('Informe um volume maior que zero.'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('spinbutton', { name: /Volume em ml/ }),
    ).toHaveAttribute('aria-describedby', 'volumeMl-error');

    await user.selectOptions(category, 'diaper');
    await user.click(submit);
    expect(
      await screen.findByText('Selecione o tipo de troca.'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('combobox', { name: /Tipo de troca/ }),
    ).toHaveAttribute('aria-describedby', 'diaperType-error');

    await user.selectOptions(category, 'dressing');
    await user.click(submit);
    expect(
      await screen.findByText('Informe o local do curativo.'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('textbox', { name: /Local do curativo/ }),
    ).toHaveAttribute('aria-describedby', 'location-error');

    await user.selectOptions(category, 'medication');
    await user.click(
      screen.getByRole('checkbox', { name: /Dar baixa no estoque/ }),
    );
    await user.click(submit);
    expect(
      await screen.findByText('Selecione o item de estoque usado.'),
    ).toBeInTheDocument();
    expect(
      screen.getByRole('combobox', { name: /Item usado/ }),
    ).toHaveAttribute('aria-describedby', 'inventoryItemId-error');
    expect(mutateAsync).not.toHaveBeenCalled();
  });

  it('uses a trimmed caregiver name from the signed-in account', async () => {
    const getUser = vi.fn().mockResolvedValue({
      data: { user: { user_metadata: { full_name: '  Ana Silva  ' } } },
    });
    createClient.mockReturnValue({ auth: { getUser } });
    render(
      <CareLogForm
        patientId="patient-1"
        onSaved={vi.fn()}
        onCancel={vi.fn()}
      />,
    );

    await waitFor(() =>
      expect(screen.getByLabelText('Quem realizou')).toHaveValue('Ana Silva'),
    );
    expect(getUser).toHaveBeenCalledOnce();
  });

  it('keeps the default caregiver when the account has no full name', async () => {
    const getUser = vi.fn().mockResolvedValue({ data: { user: null } });
    createClient.mockReturnValue({ auth: { getUser } });
    render(
      <CareLogForm
        patientId="patient-1"
        onSaved={vi.fn()}
        onCancel={vi.fn()}
      />,
    );

    await waitFor(() => expect(getUser).toHaveBeenCalledOnce());
    expect(screen.getByLabelText('Quem realizou')).toHaveValue('Cuidador');
  });

  it('shows a recoverable message when the save request fails', async () => {
    const user = userEvent.setup();
    mutateAsync.mockRejectedValueOnce(new Error('offline'));
    render(
      <CareLogForm
        patientId="patient-1"
        onSaved={vi.fn()}
        onCancel={vi.fn()}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Salvar registro' }));

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Não foi possível salvar',
    );
  });

  it('lets the user close the dialog from its close and cancel controls', async () => {
    const user = userEvent.setup();
    const onCancel = vi.fn();
    render(
      <CareLogForm
        patientId="patient-1"
        onSaved={vi.fn()}
        onCancel={onCancel}
      />,
    );

    await user.click(screen.getByRole('button', { name: 'Fechar registro' }));
    await user.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(onCancel).toHaveBeenCalledTimes(2);
  });
});
