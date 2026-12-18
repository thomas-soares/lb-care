'use client';

import { zodResolver } from '@hookform/resolvers/zod';
import { useEffect, useState, type ReactNode } from 'react';
import { useForm, useWatch } from 'react-hook-form';
import { Button } from '@/components/ui/Button/Button';
import {
  useCreatePatient,
  useCurrentPatient,
  useUpdatePatient,
} from '../hooks/useCurrentPatient';
import {
  patientSchema,
  type PatientFormValues,
} from '../schemas/patient.schema';

const defaultValues: PatientFormValues = {
  name: '',
  birthDate: '',
  isMelhorEmCasa: false,
  melhorEmCasaStartDate: '',
  melhorEmCasaNotes: '',
  dailyWaterGoalMl: '',
  notes: '',
};

export function PatientForm({
  mode = 'profile',
}: {
  mode?: 'profile' | 'create';
}) {
  const isCreateMode = mode === 'create';
  const patientQuery = useCurrentPatient(!isCreateMode);
  const createPatient = useCreatePatient();
  const updatePatient = useUpdatePatient();
  const [isCreated, setIsCreated] = useState(false);
  const form = useForm<PatientFormValues>({
    resolver: zodResolver(patientSchema),
    defaultValues:
      !isCreateMode && patientQuery.data
        ? {
            name: patientQuery.data.name,
            birthDate: patientQuery.data.birth_date ?? '',
            isMelhorEmCasa: patientQuery.data.is_melhor_em_casa,
            melhorEmCasaStartDate:
              patientQuery.data.melhor_em_casa_start_date ?? '',
            melhorEmCasaNotes: patientQuery.data.melhor_em_casa_notes,
            dailyWaterGoalMl:
              patientQuery.data.daily_water_goal_ml?.toString() ?? '',
            notes: patientQuery.data.notes,
          }
        : defaultValues,
  });
  const { errors, isSubmitting } = form.formState;
  const isEditing = !isCreateMode && Boolean(patientQuery.data);
  const isMelhorEmCasa = useWatch({
    control: form.control,
    name: 'isMelhorEmCasa',
  });

  useEffect(() => {
    if (isCreateMode) return;

    if (patientQuery.data) {
      form.reset({
        name: patientQuery.data.name,
        birthDate: patientQuery.data.birth_date ?? '',
        isMelhorEmCasa: patientQuery.data.is_melhor_em_casa,
        melhorEmCasaStartDate:
          patientQuery.data.melhor_em_casa_start_date ?? '',
        melhorEmCasaNotes: patientQuery.data.melhor_em_casa_notes,
        dailyWaterGoalMl:
          patientQuery.data.daily_water_goal_ml?.toString() ?? '',
        notes: patientQuery.data.notes,
      });
    } else if (patientQuery.data === null) {
      form.reset(defaultValues);
    }
  }, [form, isCreateMode, patientQuery.data]);

  async function onSubmit(values: PatientFormValues) {
    form.clearErrors('root');
    setIsCreated(false);
    try {
      if (!isCreateMode && patientQuery.data) {
        await updatePatient.mutateAsync({
          patientId: patientQuery.data.id,
          values,
        });
      } else {
        await createPatient.mutateAsync(values);
        if (isCreateMode) {
          form.reset(defaultValues);
          setIsCreated(true);
        }
      }
    } catch {
      form.setError('root', {
        type: 'server',
        message:
          'Não foi possível salvar. Verifique a conexão e tente novamente.',
      });
    }
  }

  if (!isCreateMode && patientQuery.isPending) {
    return (
      <p className="animate-pulse text-sm text-stone-500">
        Carregando dados do paciente…
      </p>
    );
  }

  if (!isCreateMode && patientQuery.isError) {
    return (
      <p
        className="rounded-xl bg-rose-50 p-4 text-sm text-rose-900"
        role="alert"
      >
        Não foi possível carregar os dados do paciente.
      </p>
    );
  }

  return (
    <form
      className="space-y-5"
      onSubmit={form.handleSubmit(onSubmit)}
      noValidate
    >
      {!isEditing && (
        <>
          <Field
            id="patientName"
            label="Nome da pessoa assistida"
            error={errors.name?.message}
          >
            <input
              autoComplete="off"
              id="patientName"
              aria-invalid={Boolean(errors.name)}
              aria-describedby={errors.name ? 'patientName-error' : undefined}
              {...form.register('name')}
            />
          </Field>
          <Field
            id="birthDate"
            label="Data de nascimento (opcional)"
            error={errors.birthDate?.message}
          >
            <input
              id="birthDate"
              type="date"
              aria-invalid={Boolean(errors.birthDate)}
              aria-describedby={
                errors.birthDate ? 'birthDate-error' : undefined
              }
              {...form.register('birthDate')}
            />
          </Field>
          <Field
            id="waterGoal"
            label="Meta diária de água em ml (opcional)"
            error={errors.dailyWaterGoalMl?.message}
          >
            <input
              id="waterGoal"
              inputMode="numeric"
              type="number"
              aria-invalid={Boolean(errors.dailyWaterGoalMl)}
              aria-describedby={
                errors.dailyWaterGoalMl ? 'waterGoal-error' : undefined
              }
              {...form.register('dailyWaterGoalMl')}
            />
          </Field>
          <label className="flex min-h-11 items-center gap-3 text-sm font-medium text-stone-800">
            <input
              className="size-5 accent-teal-800"
              type="checkbox"
              aria-invalid={Boolean(errors.isMelhorEmCasa)}
              {...form.register('isMelhorEmCasa')}
            />
            A pessoa participa do Melhor em Casa
          </label>
        </>
      )}

      {isEditing && (
        <>
          <div className="rounded-2xl bg-stone-50 p-4">
            <p className="text-xs font-semibold tracking-wide text-stone-500 uppercase">
              Pessoa assistida
            </p>
            <p className="mt-1 text-lg font-semibold text-stone-900">
              {patientQuery.data?.name}
            </p>
          </div>
          <label className="flex min-h-11 items-center gap-3 text-sm font-medium text-stone-800">
            <input
              className="size-5 accent-teal-800"
              type="checkbox"
              aria-invalid={Boolean(errors.isMelhorEmCasa)}
              {...form.register('isMelhorEmCasa')}
            />
            Participa do Melhor em Casa
          </label>
        </>
      )}

      {isMelhorEmCasa && (
        <>
          <Field
            id="programStart"
            label="Data de início no programa (opcional)"
            error={errors.melhorEmCasaStartDate?.message}
          >
            <input
              id="programStart"
              type="date"
              aria-invalid={Boolean(errors.melhorEmCasaStartDate)}
              aria-describedby={
                errors.melhorEmCasaStartDate ? 'programStart-error' : undefined
              }
              {...form.register('melhorEmCasaStartDate')}
            />
          </Field>
          <Field
            id="programNotes"
            label="Observações do acompanhamento"
            error={errors.melhorEmCasaNotes?.message}
          >
            <textarea
              id="programNotes"
              rows={3}
              aria-invalid={Boolean(errors.melhorEmCasaNotes)}
              aria-describedby={
                errors.melhorEmCasaNotes ? 'programNotes-error' : undefined
              }
              {...form.register('melhorEmCasaNotes')}
            />
          </Field>
        </>
      )}

      {!isEditing && (
        <Field
          id="patientNotes"
          label="Observações gerais (opcional)"
          error={errors.notes?.message}
        >
          <textarea
            id="patientNotes"
            rows={3}
            aria-invalid={Boolean(errors.notes)}
            aria-describedby={errors.notes ? 'patientNotes-error' : undefined}
            {...form.register('notes')}
          />
        </Field>
      )}

      {errors.root?.message && (
        <p className="text-sm text-rose-800" role="alert">
          {errors.root.message}
        </p>
      )}
      {isCreated && (
        <p className="text-sm text-emerald-800" role="status">
          Pessoa assistida cadastrada com sucesso.
        </p>
      )}
      <Button
        isLoading={
          isSubmitting || createPatient.isPending || updatePatient.isPending
        }
        size="lg"
        type="submit"
      >
        {isEditing
          ? 'Salvar perfil'
          : isCreateMode
            ? 'Cadastrar outra pessoa assistida'
            : 'Cadastrar paciente'}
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
