'use client';

import { useState, type ReactNode } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { Button } from '@/components/ui/Button/Button';
import { useCurrentPatient } from '@/features/patients/hooks/useCurrentPatient';
import { useMedications } from '@/features/medications/hooks/useMedications';
import type { Tables } from '@/lib/supabase/database.types';
import {
  useCreateInventoryItem,
  useInventoryItems,
  useRecordInventoryMovement,
} from '../hooks/useInventory';
import {
  inventoryItemSchema,
  inventoryMovementSchema,
  type InventoryItemFormValues,
  type InventoryMovementFormValues,
} from '../schemas/inventory.schema';

const itemDefaults: InventoryItemFormValues = {
  itemType: 'diaper',
  medicationId: '',
  name: '',
  unit: 'unidades',
  initialQuantity: '0',
  minAlertQuantity: '0',
  source: 'manual',
};

export function InventoryManager() {
  const patientQuery = useCurrentPatient();
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  if (patientQuery.isPending)
    return (
      <p className="animate-pulse rounded-2xl bg-white p-6 text-stone-500">
        Carregando estoque…
      </p>
    );
  if (patientQuery.isError)
    return (
      <p className="rounded-2xl bg-white p-6 text-rose-900" role="alert">
        Não foi possível carregar o perfil do paciente.
      </p>
    );
  if (!patientQuery.data)
    return (
      <p className="rounded-2xl bg-white p-6 text-stone-700">
        Cadastre a pessoa assistida antes de configurar o estoque.
      </p>
    );

  return (
    <InventoryContent
      isCreateOpen={isCreateOpen}
      onToggleCreate={() => setIsCreateOpen((isOpen) => !isOpen)}
      patientId={patientQuery.data.id}
    />
  );
}

function InventoryContent({
  patientId,
  isCreateOpen,
  onToggleCreate,
}: {
  patientId: string;
  isCreateOpen: boolean;
  onToggleCreate: () => void;
}) {
  const inventoryQuery = useInventoryItems(patientId);

  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-teal-800">Materiais</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-stone-900">
            Estoque
          </h1>
          <p className="mt-2 text-stone-600">
            Acompanhe medicamentos e fraldas, com alertas de quantidade mínima.
          </p>
        </div>
        <Button onClick={onToggleCreate}>
          {isCreateOpen ? 'Fechar cadastro' : 'Adicionar item'}
        </Button>
      </header>

      {isCreateOpen && (
        <InventoryItemForm onSaved={onToggleCreate} patientId={patientId} />
      )}
      {inventoryQuery.isPending && (
        <p className="animate-pulse rounded-2xl bg-white p-6 text-stone-500">
          Carregando itens…
        </p>
      )}
      {inventoryQuery.isError && (
        <section
          className="rounded-2xl border border-rose-200 bg-white p-6"
          role="alert"
        >
          <p className="font-semibold text-stone-900">
            Não foi possível carregar o estoque.
          </p>
          <Button
            className="mt-3"
            onClick={() => void inventoryQuery.refetch()}
            variant="secondary"
          >
            Tentar novamente
          </Button>
        </section>
      )}
      {inventoryQuery.data?.length === 0 && (
        <section className="rounded-2xl border border-stone-200 bg-white p-6 text-center sm:p-8">
          <h2 className="text-lg font-semibold text-stone-900">
            Seu estoque começa aqui
          </h2>
          <p className="mt-2 text-sm text-stone-600">
            Adicione um medicamento ou um item de fralda para acompanhar
            entradas e saídas.
          </p>
        </section>
      )}
      {inventoryQuery.data && inventoryQuery.data.length > 0 && (
        <ul className="grid gap-4 md:grid-cols-2">
          {inventoryQuery.data.map((item) => (
            <InventoryItemCard
              item={item}
              key={item.id}
              patientId={patientId}
            />
          ))}
        </ul>
      )}
    </section>
  );
}

function InventoryItemForm({
  patientId,
  onSaved,
}: {
  patientId: string;
  onSaved: () => void;
}) {
  const medicationQuery = useMedications(patientId);
  const createItem = useCreateInventoryItem(patientId);
  const form = useForm<InventoryItemFormValues>({
    resolver: zodResolver(inventoryItemSchema),
    defaultValues: itemDefaults,
  });
  const itemType = useWatch({ control: form.control, name: 'itemType' });
  const initialQuantity = useWatch({
    control: form.control,
    name: 'initialQuantity',
  });

  async function onSubmit(values: InventoryItemFormValues) {
    form.clearErrors('root');
    try {
      await createItem.mutateAsync(values);
      form.reset(itemDefaults);
      onSaved();
    } catch {
      form.setError('root', {
        type: 'server',
        message: 'Não foi possível cadastrar o item.',
      });
    }
  }

  return (
    <form
      className="rounded-2xl border border-teal-100 bg-white p-5 shadow-sm sm:p-6"
      noValidate
      onSubmit={form.handleSubmit(onSubmit)}
    >
      <h2 className="text-lg font-semibold text-stone-900">
        Novo item de estoque
      </h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Field
          id="itemType"
          label="Categoria"
          error={form.formState.errors.itemType?.message}
        >
          <select id="itemType" {...form.register('itemType')}>
            <option value="medication">Medicamento</option>
            <option value="diaper">Fralda</option>
          </select>
        </Field>
        {itemType === 'medication' && (
          <Field
            id="medicationId"
            label="Medicamento cadastrado"
            error={form.formState.errors.medicationId?.message}
          >
            <select id="medicationId" {...form.register('medicationId')}>
              <option value="">Selecione</option>
              {medicationQuery.data
                ?.filter((medication) => medication.active)
                .map((medication) => (
                  <option key={medication.id} value={medication.id}>
                    {medication.name}
                  </option>
                ))}
            </select>
          </Field>
        )}
        <Field
          id="inventoryName"
          label="Nome do item"
          error={form.formState.errors.name?.message}
        >
          <input id="inventoryName" {...form.register('name')} />
        </Field>
        <Field
          id="inventoryUnit"
          label="Unidade"
          error={form.formState.errors.unit?.message}
        >
          <input
            id="inventoryUnit"
            placeholder="Ex.: comprimidos, frascos, unidades"
            {...form.register('unit')}
          />
        </Field>
        <Field
          id="initialQuantity"
          label="Quantidade inicial"
          error={form.formState.errors.initialQuantity?.message}
        >
          <input
            id="initialQuantity"
            inputMode="decimal"
            min="0"
            step="0.01"
            type="number"
            {...form.register('initialQuantity')}
          />
        </Field>
        <Field
          id="minAlertQuantity"
          label="Alertar quando chegar a"
          error={form.formState.errors.minAlertQuantity?.message}
        >
          <input
            id="minAlertQuantity"
            inputMode="decimal"
            min="0"
            step="0.01"
            type="number"
            {...form.register('minAlertQuantity')}
          />
        </Field>
        {Number(initialQuantity || 0) > 0 && (
          <Field
            id="source"
            label="Origem da quantidade inicial"
            error={form.formState.errors.source?.message}
          >
            <select id="source" {...form.register('source')}>
              <option value="manual">Ajuste manual</option>
              <option value="purchased">Comprado</option>
              <option value="sus_pickup">Retirado no SUS</option>
            </select>
          </Field>
        )}
      </div>
      {form.formState.errors.root?.message && (
        <p className="mt-3 text-sm text-rose-800" role="alert">
          {form.formState.errors.root.message}
        </p>
      )}
      <Button
        className="mt-5"
        isLoading={form.formState.isSubmitting || createItem.isPending}
        type="submit"
      >
        Salvar item
      </Button>
    </form>
  );
}

function InventoryItemCard({
  item,
  patientId,
}: {
  item: Tables<'inventory_items'>;
  patientId: string;
}) {
  const isLow = item.current_quantity <= item.min_alert_quantity;

  return (
    <li className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-4">
        <div>
          <p className="text-xs font-semibold tracking-wide text-stone-500 uppercase">
            {item.item_type === 'medication' ? 'Medicamento' : 'Fralda'}
          </p>
          <h2 className="mt-1 text-lg font-semibold text-stone-900">
            {item.name}
          </h2>
        </div>
        {isLow && (
          <span className="rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-900">
            Estoque baixo
          </span>
        )}
      </div>
      <p className="mt-4 text-3xl font-semibold text-stone-900">
        {item.current_quantity.toLocaleString('pt-BR')}{' '}
        <span className="text-sm font-medium text-stone-500">{item.unit}</span>
      </p>
      <p className="mt-1 text-sm text-stone-500">
        Mínimo configurado: {item.min_alert_quantity.toLocaleString('pt-BR')}{' '}
        {item.unit}
      </p>
      <details className="mt-4 border-t border-stone-100 pt-3">
        <summary className="flex min-h-11 cursor-pointer items-center text-sm font-semibold text-teal-800">
          Registrar entrada ou saída
        </summary>
        <InventoryMovementForm
          inventoryItemId={item.id}
          itemName={item.name}
          patientId={patientId}
        />
      </details>
    </li>
  );
}

function InventoryMovementForm({
  patientId,
  inventoryItemId,
  itemName,
}: {
  patientId: string;
  inventoryItemId: string;
  itemName: string;
}) {
  const mutation = useRecordInventoryMovement(patientId);
  const form = useForm<InventoryMovementFormValues>({
    resolver: zodResolver(inventoryMovementSchema),
    defaultValues: {
      movementType: 'in',
      quantity: '',
      source: 'manual',
      notes: '',
    },
  });

  async function onSubmit(values: InventoryMovementFormValues) {
    form.clearErrors('root');
    try {
      await mutation.mutateAsync({ inventoryItemId, values });
      form.reset({
        movementType: 'in',
        quantity: '',
        source: 'manual',
        notes: '',
      });
    } catch {
      form.setError('root', {
        type: 'server',
        message:
          'Não foi possível registrar. A quantidade não pode deixar o saldo negativo.',
      });
    }
  }

  return (
    <form
      className="mt-3 space-y-3"
      noValidate
      onSubmit={form.handleSubmit(onSubmit)}
    >
      <p className="text-sm text-stone-600">{itemName}</p>
      <div className="grid gap-3 sm:grid-cols-2">
        <Field
          id={`movementType-${inventoryItemId}`}
          label="Movimento"
          error={form.formState.errors.movementType?.message}
        >
          <select
            id={`movementType-${inventoryItemId}`}
            {...form.register('movementType')}
          >
            <option value="in">Entrada</option>
            <option value="out">Saída</option>
            <option value="adjustment">Ajustar saldo para</option>
          </select>
        </Field>
        <Field
          id={`movementQuantity-${inventoryItemId}`}
          label="Quantidade"
          error={form.formState.errors.quantity?.message}
        >
          <input
            id={`movementQuantity-${inventoryItemId}`}
            inputMode="decimal"
            min="0.01"
            step="0.01"
            type="number"
            {...form.register('quantity')}
          />
        </Field>
        <Field
          id={`movementSource-${inventoryItemId}`}
          label="Origem"
          error={form.formState.errors.source?.message}
        >
          <select
            id={`movementSource-${inventoryItemId}`}
            {...form.register('source')}
          >
            <option value="manual">Manual</option>
            <option value="purchased">Comprado</option>
            <option value="sus_pickup">Retirado no SUS</option>
          </select>
        </Field>
        <Field
          id={`movementNotes-${inventoryItemId}`}
          label="Observação"
          error={form.formState.errors.notes?.message}
        >
          <input
            id={`movementNotes-${inventoryItemId}`}
            {...form.register('notes')}
          />
        </Field>
      </div>
      {form.formState.errors.root?.message && (
        <p className="text-sm text-rose-800" role="alert">
          {form.formState.errors.root.message}
        </p>
      )}
      <Button
        isLoading={form.formState.isSubmitting || mutation.isPending}
        size="sm"
        type="submit"
      >
        Salvar movimento
      </Button>
    </form>
  );
}

function Field({
  id,
  label,
  error,
  children,
}: {
  id: string;
  label: string;
  error?: string;
  children: ReactNode;
}) {
  return (
    <label
      className="block space-y-2 text-sm font-medium text-stone-700"
      htmlFor={id}
    >
      {label}
      {children}
      {error && (
        <span
          className="block text-sm font-normal text-rose-800"
          id={`${id}-error`}
          role="alert"
        >
          {error}
        </span>
      )}
    </label>
  );
}
