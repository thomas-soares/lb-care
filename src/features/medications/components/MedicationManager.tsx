'use client';

import { useState, type ReactNode } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/Button/Button';
import { useCurrentPatient } from '@/features/patients/hooks/useCurrentPatient';
import {
  useDeactivateMedication,
  useMedications,
  useSaveMedication,
} from '../hooks/useMedications';
import {
  medicationSchema,
  type MedicationFormValues,
} from '../schemas/medication.schema';
import type { Tables } from '@/lib/supabase/database.types';

const emptyValues: MedicationFormValues = {
  name: '',
  dosage: '',
  unit: 'comprimido',
  prescribingDoctor: '',
  instructions: '',
  shift: 'M',
  targetTime: '08:00',
};

export function MedicationManager() {
  const patientQuery = useCurrentPatient();
  const [isCreateOpen, setIsCreateOpen] = useState(false);

  if (patientQuery.isPending)
    return (
      <p className="animate-pulse rounded-2xl bg-white p-6 text-stone-500">
        Carregando medicamentos…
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
        Cadastre a pessoa assistida antes de configurar medicamentos.
      </p>
    );

  return (
    <MedicationContent
      isCreateOpen={isCreateOpen}
      onToggleCreate={() => setIsCreateOpen((isOpen) => !isOpen)}
      patientId={patientQuery.data.id}
    />
  );
}

function MedicationContent({
  patientId,
  isCreateOpen,
  onToggleCreate,
}: {
  patientId: string;
  isCreateOpen: boolean;
  onToggleCreate: () => void;
}) {
  const medicationsQuery = useMedications(patientId);
  const [editingId, setEditingId] = useState<string | null>(null);

  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-teal-800">Prescrições</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-stone-900">
            Medicamentos
          </h1>
          <p className="mt-2 text-stone-600">
            Organize doses, horários e profissionais prescritores.
          </p>
        </div>
        <Button onClick={onToggleCreate}>
          {isCreateOpen ? 'Fechar cadastro' : 'Adicionar medicamento'}
        </Button>
      </header>

      {isCreateOpen && (
        <MedicationForm onSaved={onToggleCreate} patientId={patientId} />
      )}
      {medicationsQuery.isPending && (
        <p className="animate-pulse rounded-2xl bg-white p-6 text-stone-500">
          Carregando prescrições…
        </p>
      )}
      {medicationsQuery.isError && (
        <section
          className="rounded-2xl border border-rose-200 bg-white p-6"
          role="alert"
        >
          <p className="font-semibold text-stone-900">
            Não foi possível carregar os medicamentos.
          </p>
          <Button
            className="mt-3"
            onClick={() => void medicationsQuery.refetch()}
            variant="secondary"
          >
            Tentar novamente
          </Button>
        </section>
      )}
      {medicationsQuery.data?.filter((medication) => medication.active)
        .length === 0 && (
        <section className="rounded-2xl border border-stone-200 bg-white p-6 text-center sm:p-8">
          <h2 className="text-lg font-semibold text-stone-900">
            Nenhum medicamento cadastrado
          </h2>
          <p className="mt-2 text-sm text-stone-600">
            Adicione uma prescrição para facilitar os registros da rotina.
          </p>
        </section>
      )}
      {medicationsQuery.data && medicationsQuery.data.length > 0 && (
        <ul className="grid gap-4 md:grid-cols-2">
          {medicationsQuery.data
            .filter((medication) => medication.active)
            .map((medication) => (
              <li
                className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm"
                key={medication.id}
              >
                {editingId === medication.id ? (
                  <MedicationForm
                    medication={medication}
                    onCancel={() => setEditingId(null)}
                    onSaved={() => setEditingId(null)}
                    patientId={patientId}
                  />
                ) : (
                  <MedicationCard
                    medication={medication}
                    onDeactivate={() =>
                      setEditingId(`deactivate:${medication.id}`)
                    }
                    onEdit={() => setEditingId(medication.id)}
                    patientId={patientId}
                  />
                )}
                {editingId === `deactivate:${medication.id}` && (
                  <DeactivateMedication
                    medication={medication}
                    onCancel={() => setEditingId(null)}
                    onDeactivated={() => setEditingId(null)}
                    patientId={patientId}
                  />
                )}
              </li>
            ))}
        </ul>
      )}
    </section>
  );
}

function MedicationCard({
  medication,
  patientId,
  onEdit,
  onDeactivate,
}: {
  medication: Tables<'medications'> & {
    schedule: Tables<'care_schedules'> | null;
  };
  patientId: string;
  onEdit: () => void;
  onDeactivate: () => void;
}) {
  void patientId;
  return (
    <>
      <p className="text-xs font-semibold tracking-wide text-teal-800 uppercase">
        Prescrição ativa
      </p>
      <h2 className="mt-1 text-xl font-semibold text-stone-900">
        {medication.name}
      </h2>
      <p className="mt-2 text-sm text-stone-700">{medication.dosage}</p>
      <p className="mt-3 text-sm text-stone-600">
        {medication.prescribing_doctor
          ? `Prescrito por ${medication.prescribing_doctor}`
          : 'Profissional prescritor não informado'}
      </p>
      <p className="mt-2 text-sm font-medium text-teal-900">
        {medication.schedule?.target_time
          ? `${medication.schedule.target_time.slice(0, 5)} · ${shiftLabel(medication.schedule.shift)}`
          : 'Horário não configurado'}
      </p>
      {medication.instructions && (
        <p className="mt-2 text-sm leading-6 whitespace-pre-wrap text-stone-600">
          {medication.instructions}
        </p>
      )}
      <div className="mt-4 flex flex-wrap gap-2 border-t border-stone-100 pt-3">
        <Button onClick={onEdit} variant="secondary">
          Editar
        </Button>
        <Button onClick={onDeactivate} variant="ghost">
          Desativar
        </Button>
      </div>
    </>
  );
}

function MedicationForm({
  patientId,
  medication,
  onSaved,
  onCancel,
}: {
  patientId: string;
  medication?: Tables<'medications'> & {
    schedule: Tables<'care_schedules'> | null;
  };
  onSaved: () => void;
  onCancel?: () => void;
}) {
  const mutation = useSaveMedication(patientId);
  const form = useForm<MedicationFormValues>({
    resolver: zodResolver(medicationSchema),
    defaultValues: medication
      ? {
          name: medication.name,
          dosage: medication.dosage,
          unit: medication.unit,
          prescribingDoctor: medication.prescribing_doctor,
          instructions: medication.instructions,
          shift: medication.schedule?.shift ?? 'M',
          targetTime: medication.schedule?.target_time?.slice(0, 5) ?? '08:00',
        }
      : emptyValues,
  });

  async function onSubmit(values: MedicationFormValues) {
    form.clearErrors('root');
    try {
      await mutation.mutateAsync({ values, medicationId: medication?.id });
      onSaved();
    } catch {
      form.setError('root', {
        type: 'server',
        message: 'Não foi possível salvar a prescrição.',
      });
    }
  }

  return (
    <form
      className="space-y-4"
      noValidate
      onSubmit={form.handleSubmit(onSubmit)}
    >
      <h2 className="text-lg font-semibold text-stone-900">
        {medication ? 'Editar prescrição' : 'Novo medicamento'}
      </h2>
      <Field
        id="medicationName"
        label="Nome"
        error={form.formState.errors.name?.message}
      >
        <input
          id="medicationName"
          aria-invalid={Boolean(form.formState.errors.name)}
          aria-describedby={
            form.formState.errors.name ? 'medicationName-error' : undefined
          }
          {...form.register('name')}
        />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          id="dosage"
          label="Dose prescrita"
          error={form.formState.errors.dosage?.message}
        >
          <input id="dosage" {...form.register('dosage')} />
        </Field>
        <Field
          id="unit"
          label="Unidade de estoque"
          error={form.formState.errors.unit?.message}
        >
          <input id="unit" {...form.register('unit')} />
        </Field>
      </div>
      <Field
        id="prescribingDoctor"
        label="Profissional prescritor (opcional)"
        error={form.formState.errors.prescribingDoctor?.message}
      >
        <input id="prescribingDoctor" {...form.register('prescribingDoctor')} />
      </Field>
      <div className="grid gap-4 sm:grid-cols-2">
        <Field
          id="targetTime"
          label="Horário"
          error={form.formState.errors.targetTime?.message}
        >
          <input id="targetTime" type="time" {...form.register('targetTime')} />
        </Field>
        <Field
          id="medicationShift"
          label="Turno"
          error={form.formState.errors.shift?.message}
        >
          <select id="medicationShift" {...form.register('shift')}>
            <option value="M">Manhã</option>
            <option value="T">Tarde</option>
            <option value="N">Noite</option>
            <option value="Md">Madrugada</option>
          </select>
        </Field>
      </div>
      <Field
        id="instructions"
        label="Orientações (opcional)"
        error={form.formState.errors.instructions?.message}
      >
        <textarea
          id="instructions"
          rows={3}
          {...form.register('instructions')}
        />
      </Field>
      {form.formState.errors.root?.message && (
        <p className="text-sm text-rose-800" role="alert">
          {form.formState.errors.root.message}
        </p>
      )}
      <div className="flex flex-wrap gap-2">
        <Button
          isLoading={form.formState.isSubmitting || mutation.isPending}
          type="submit"
        >
          Salvar medicamento
        </Button>
        {onCancel && (
          <Button onClick={onCancel} variant="secondary">
            Cancelar
          </Button>
        )}
      </div>
    </form>
  );
}

function DeactivateMedication({
  patientId,
  medication,
  onCancel,
  onDeactivated,
}: {
  patientId: string;
  medication: Tables<'medications'> & {
    schedule: Tables<'care_schedules'> | null;
  };
  onCancel: () => void;
  onDeactivated: () => void;
}) {
  const mutation = useDeactivateMedication(patientId);
  const [error, setError] = useState('');

  async function handleDeactivate() {
    setError('');
    try {
      await mutation.mutateAsync(medication.id);
      onDeactivated();
    } catch {
      setError('Não foi possível desativar o medicamento.');
    }
  }

  return (
    <div className="mt-4 rounded-xl bg-amber-50 p-4">
      <p className="text-sm text-amber-950">
        Desativar {medication.name}? Os registros já feitos serão mantidos.
      </p>
      {error && (
        <p className="mt-2 text-sm text-rose-800" role="alert">
          {error}
        </p>
      )}
      <div className="mt-3 flex gap-2">
        <Button
          isLoading={mutation.isPending}
          onClick={handleDeactivate}
          size="sm"
          variant="danger"
        >
          Confirmar
        </Button>
        <Button onClick={onCancel} size="sm" variant="secondary">
          Cancelar
        </Button>
      </div>
    </div>
  );
}

function shiftLabel(shift: Tables<'care_schedules'>['shift']): string {
  const labels: Record<Tables<'care_schedules'>['shift'], string> = {
    M: 'Manhã',
    T: 'Tarde',
    N: 'Noite',
    Md: 'Madrugada',
  };
  return labels[shift];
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
