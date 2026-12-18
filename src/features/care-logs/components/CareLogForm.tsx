'use client';

import { useEffect, useMemo, type ReactNode } from 'react';
import Link from 'next/link';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { Button } from '@/components/ui/Button/Button';
import { appRoutes } from '@/lib/routes';
import { useInventoryItems } from '@/features/inventory/hooks/useInventory';
import { useMedications } from '@/features/medications/hooks/useMedications';
import { createClient } from '@/lib/supabase/client';
import { useCreateCareLog } from '../hooks/useCareLogs';
import {
  careLogSchema,
  type CareLogFormValues,
} from '../schemas/care-log.schema';
import {
  getLocalDateTimeValue,
  getShiftForHour,
} from '../utils/care-log.utils';

const categoryOptions = [
  { value: 'medication', label: 'Medicamento' },
  { value: 'enteral_diet', label: 'Dieta enteral' },
  { value: 'water', label: 'Água' },
  { value: 'diaper', label: 'Troca de fralda' },
  { value: 'dressing', label: 'Curativo' },
] as const;

interface CareLogFormProps {
  patientId: string;
  onSaved: () => void;
  onCancel: () => void;
}

export function CareLogForm({
  patientId,
  onSaved,
  onCancel,
}: CareLogFormProps) {
  const supabase = useMemo(() => createClient(), []);
  const mutation = useCreateCareLog(patientId);
  const inventoryQuery = useInventoryItems(patientId);
  const medicationsQuery = useMedications(patientId);
  const now = new Date();
  const form = useForm<CareLogFormValues>({
    resolver: zodResolver(careLogSchema),
    defaultValues: {
      category: 'medication',
      shift: getShiftForHour(now.getHours()),
      performedAt: getLocalDateTimeValue(now),
      performedByName: 'Cuidador',
      notes: '',
      medicationId: '',
      volumeMl: '',
      infusionType: '',
      flushWaterMl: '',
      diaperType: '',
      aspect: '',
      location: '',
      dressingType: '',
      woundAspect: '',
      consumeInventory: false,
      inventoryItemId: '',
      inventoryQuantity: '1',
    },
  });
  const category = useWatch({ control: form.control, name: 'category' });
  const medicationId = useWatch({
    control: form.control,
    name: 'medicationId',
  });
  const consumeInventory = useWatch({
    control: form.control,
    name: 'consumeInventory',
  });
  const { errors, isSubmitting } = form.formState;

  useEffect(() => {
    if (!supabase) return;
    void supabase.auth.getUser().then(({ data }) => {
      const fullName = data.user?.user_metadata.full_name;
      if (typeof fullName === 'string' && fullName.trim()) {
        form.setValue('performedByName', fullName.trim());
      }
    });
  }, [form, supabase]);

  useEffect(() => {
    if (category !== 'medication' && category !== 'diaper') {
      form.setValue('consumeInventory', false);
      form.setValue('inventoryItemId', '');
    }
  }, [category, form]);

  const availableInventory = (inventoryQuery.data ?? []).filter((item) => {
    if (category === 'medication') {
      return (
        item.item_type === 'medication' &&
        (!medicationId || item.medication_id === medicationId)
      );
    }
    return category === 'diaper' && item.item_type === 'diaper';
  });

  async function onSubmit(values: CareLogFormValues) {
    form.clearErrors('root');
    try {
      await mutation.mutateAsync(values);
      onSaved();
    } catch {
      form.setError('root', {
        type: 'server',
        message:
          'Não foi possível salvar o registro. Confira sua conexão e tente novamente.',
      });
    }
  }

  return (
    <dialog
      aria-labelledby="care-log-title"
      aria-modal="true"
      className="fixed inset-0 z-50 m-0 flex h-full max-h-none w-full max-w-none items-end bg-stone-950/35 p-0 backdrop:bg-stone-950/35 sm:items-center sm:p-4"
      open
      onCancel={(event) => {
        event.preventDefault();
        onCancel();
      }}
    >
      <section className="max-h-[92dvh] w-full overflow-y-auto rounded-t-3xl bg-white p-5 shadow-xl sm:mx-auto sm:max-w-xl sm:rounded-3xl sm:p-7">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-teal-800">
              Registro rápido
            </p>
            <h2
              className="mt-1 text-2xl font-semibold tracking-tight text-stone-900"
              id="care-log-title"
            >
              Registrar cuidado
            </h2>
          </div>
          <Button
            aria-label="Fechar registro"
            onClick={onCancel}
            variant="ghost"
          >
            Fechar
          </Button>
        </div>

        <form
          className="mt-6 space-y-4"
          noValidate
          onSubmit={form.handleSubmit(onSubmit)}
        >
          <Field
            id="category"
            label="Tipo de cuidado"
            error={errors.category?.message}
          >
            <select id="category" {...form.register('category')}>
              {categoryOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </Field>

          {category === 'medication' && (
            <Field
              id="medicationId"
              label="Medicamento (opcional)"
              error={errors.medicationId?.message}
            >
              <select id="medicationId" {...form.register('medicationId')}>
                <option value="">Sem medicamento vinculado</option>
                {medicationsQuery.data
                  ?.filter((medication) => medication.active)
                  .map((medication) => (
                    <option key={medication.id} value={medication.id}>
                      {medication.name} · {medication.dosage}
                    </option>
                  ))}
              </select>
            </Field>
          )}

          {(category === 'medication' || category === 'diaper') && (
            <div className="rounded-xl bg-stone-50 p-4">
              <label className="flex min-h-11 items-center gap-3 text-sm font-medium text-stone-800">
                <input
                  className="size-5 accent-teal-800"
                  type="checkbox"
                  {...form.register('consumeInventory')}
                />
                Dar baixa no estoque deste item
              </label>
              {consumeInventory && (
                <div className="mt-3 grid gap-4 sm:grid-cols-2">
                  <Field
                    id="inventoryItemId"
                    label="Item usado"
                    error={errors.inventoryItemId?.message}
                  >
                    <select
                      id="inventoryItemId"
                      aria-invalid={Boolean(errors.inventoryItemId)}
                      aria-describedby={
                        errors.inventoryItemId
                          ? 'inventoryItemId-error'
                          : undefined
                      }
                      {...form.register('inventoryItemId')}
                    >
                      <option value="">Selecione</option>
                      {availableInventory.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.name} · {item.current_quantity} {item.unit}
                        </option>
                      ))}
                    </select>
                    {availableInventory.length === 0 && (
                      <span className="block text-xs font-normal text-stone-500">
                        Cadastre o item em{' '}
                        <Link
                          className="font-semibold text-teal-800 underline"
                          href={appRoutes.inventory}
                        >
                          Estoque
                        </Link>
                        .
                      </span>
                    )}
                  </Field>
                  <Field
                    id="inventoryQuantity"
                    label="Quantidade consumida"
                    error={errors.inventoryQuantity?.message}
                  >
                    <input
                      id="inventoryQuantity"
                      inputMode="decimal"
                      min="0.01"
                      step="0.01"
                      type="number"
                      aria-invalid={Boolean(errors.inventoryQuantity)}
                      aria-describedby={
                        errors.inventoryQuantity
                          ? 'inventoryQuantity-error'
                          : undefined
                      }
                      {...form.register('inventoryQuantity')}
                    />
                  </Field>
                </div>
              )}
            </div>
          )}

          <div className="grid gap-4 sm:grid-cols-2">
            <Field
              id="performedAt"
              label="Data e horário"
              error={errors.performedAt?.message}
            >
              <input
                id="performedAt"
                type="datetime-local"
                aria-invalid={Boolean(errors.performedAt)}
                aria-describedby={
                  errors.performedAt ? 'performedAt-error' : undefined
                }
                {...form.register('performedAt')}
              />
            </Field>
            <Field id="shift" label="Turno" error={errors.shift?.message}>
              <select id="shift" {...form.register('shift')}>
                <option value="M">Manhã</option>
                <option value="T">Tarde</option>
                <option value="N">Noite</option>
                <option value="Md">Madrugada</option>
              </select>
            </Field>
          </div>

          <Field
            id="performedByName"
            label="Quem realizou"
            error={errors.performedByName?.message}
          >
            <input
              id="performedByName"
              aria-invalid={Boolean(errors.performedByName)}
              aria-describedby={
                errors.performedByName ? 'performedByName-error' : undefined
              }
              {...form.register('performedByName')}
            />
          </Field>

          {(category === 'water' || category === 'enteral_diet') && (
            <div className="grid gap-4 sm:grid-cols-2">
              <Field
                id="volumeMl"
                label="Volume em ml"
                error={errors.volumeMl?.message}
              >
                <input
                  id="volumeMl"
                  inputMode="numeric"
                  type="number"
                  min="1"
                  aria-invalid={Boolean(errors.volumeMl)}
                  aria-describedby={
                    errors.volumeMl ? 'volumeMl-error' : undefined
                  }
                  {...form.register('volumeMl')}
                />
              </Field>
              {category === 'enteral_diet' && (
                <Field
                  id="infusionType"
                  label="Tipo de infusão"
                  error={errors.infusionType?.message}
                >
                  <select id="infusionType" {...form.register('infusionType')}>
                    <option value="">Não informado</option>
                    <option value="bolus">Bolus</option>
                    <option value="gravity">Gravitacional</option>
                    <option value="pump">Bomba de infusão</option>
                  </select>
                </Field>
              )}
            </div>
          )}

          {category === 'enteral_diet' && (
            <Field
              id="flushWaterMl"
              label="Água de lavagem em ml (opcional)"
              error={errors.flushWaterMl?.message}
            >
              <input
                id="flushWaterMl"
                inputMode="numeric"
                type="number"
                min="0"
                aria-invalid={Boolean(errors.flushWaterMl)}
                aria-describedby={
                  errors.flushWaterMl ? 'flushWaterMl-error' : undefined
                }
                {...form.register('flushWaterMl')}
              />
            </Field>
          )}

          {category === 'diaper' && (
            <>
              <Field
                id="diaperType"
                label="Tipo de troca"
                error={errors.diaperType?.message}
              >
                <select
                  id="diaperType"
                  aria-invalid={Boolean(errors.diaperType)}
                  aria-describedby={
                    errors.diaperType ? 'diaperType-error' : undefined
                  }
                  {...form.register('diaperType')}
                >
                  <option value="">Selecione</option>
                  <option value="urine">Urina</option>
                  <option value="bowel">Fezes</option>
                  <option value="both">Urina e fezes</option>
                  <option value="clean">Fralda limpa</option>
                </select>
              </Field>
              <Field
                id="aspect"
                label="Aspecto ou observação (opcional)"
                error={errors.aspect?.message}
              >
                <input id="aspect" {...form.register('aspect')} />
              </Field>
            </>
          )}

          {category === 'dressing' && (
            <>
              <Field
                id="location"
                label="Local do curativo"
                error={errors.location?.message}
              >
                <input
                  id="location"
                  aria-invalid={Boolean(errors.location)}
                  aria-describedby={
                    errors.location ? 'location-error' : undefined
                  }
                  {...form.register('location')}
                />
              </Field>
              <Field
                id="dressingType"
                label="Materiais usados (opcional)"
                error={errors.dressingType?.message}
              >
                <input id="dressingType" {...form.register('dressingType')} />
              </Field>
              <Field
                id="woundAspect"
                label="Aspecto observado (opcional)"
                error={errors.woundAspect?.message}
              >
                <textarea
                  id="woundAspect"
                  rows={2}
                  {...form.register('woundAspect')}
                />
              </Field>
            </>
          )}

          <Field
            id="notes"
            label="Observações (opcional)"
            error={errors.notes?.message}
          >
            <textarea id="notes" rows={3} {...form.register('notes')} />
          </Field>

          {errors.root?.message && (
            <p
              className="rounded-xl bg-rose-50 p-3 text-sm text-rose-900"
              role="alert"
            >
              {errors.root.message}
            </p>
          )}
          <div className="flex flex-col-reverse gap-3 pt-2 sm:flex-row sm:justify-end">
            <Button onClick={onCancel} variant="secondary">
              Cancelar
            </Button>
            <Button
              isLoading={isSubmitting || mutation.isPending}
              size="lg"
              type="submit"
            >
              Salvar registro
            </Button>
          </div>
        </form>
      </section>
    </dialog>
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
