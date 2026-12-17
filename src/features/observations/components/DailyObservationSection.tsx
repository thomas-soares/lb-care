'use client';

import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { Button } from '@/components/ui/Button/Button';
import {
  useCreateDailyObservation,
  useDailyObservations,
} from '../hooks/useDailyObservations';
import {
  dailyObservationSchema,
  type DailyObservationFormValues,
} from '../schemas/daily-observation.schema';

interface DailyObservationSectionProps {
  patientId: string;
  date: string;
}

export function DailyObservationSection({
  patientId,
  date,
}: DailyObservationSectionProps) {
  const [isFormOpen, setIsFormOpen] = useState(false);
  const observationsQuery = useDailyObservations(patientId);
  const mutation = useCreateDailyObservation(patientId);
  const form = useForm<DailyObservationFormValues>({
    resolver: zodResolver(dailyObservationSchema),
    defaultValues: { date, shift: '', mood: '', lucidity: '', notes: '' },
  });

  async function onSubmit(values: DailyObservationFormValues) {
    form.clearErrors('root');
    try {
      await mutation.mutateAsync(values);
      form.reset({ date, shift: '', mood: '', lucidity: '', notes: '' });
      setIsFormOpen(false);
    } catch {
      form.setError('root', {
        type: 'server',
        message: 'Não foi possível salvar. Tente novamente.',
      });
    }
  }

  return (
    <section className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-semibold text-stone-900">
            Observação do dia
          </h2>
          <p className="mt-1 text-sm text-stone-600">
            Registre humor, lucidez e acontecimentos importantes.
          </p>
        </div>
        <Button
          onClick={() => setIsFormOpen((isOpen) => !isOpen)}
          variant="secondary"
        >
          {isFormOpen ? 'Fechar formulário' : 'Adicionar observação'}
        </Button>
      </div>

      {isFormOpen && (
        <form
          className="mt-5 grid gap-4 sm:grid-cols-2"
          noValidate
          onSubmit={form.handleSubmit(onSubmit)}
        >
          <Field
            id="observationDate"
            label="Data"
            error={form.formState.errors.date?.message}
          >
            <input
              id="observationDate"
              type="date"
              aria-invalid={Boolean(form.formState.errors.date)}
              aria-describedby={
                form.formState.errors.date ? 'observationDate-error' : undefined
              }
              {...form.register('date')}
            />
          </Field>
          <Field
            id="observationShift"
            label="Turno (opcional)"
            error={form.formState.errors.shift?.message}
          >
            <select id="observationShift" {...form.register('shift')}>
              <option value="">Dia todo</option>
              <option value="M">Manhã</option>
              <option value="T">Tarde</option>
              <option value="N">Noite</option>
              <option value="Md">Madrugada</option>
            </select>
          </Field>
          <Field
            id="mood"
            label="Humor"
            error={form.formState.errors.mood?.message}
          >
            <select id="mood" {...form.register('mood')}>
              <option value="">Não informado</option>
              <option value="Calmo">Calmo</option>
              <option value="Ansioso">Ansioso</option>
              <option value="Irritado">Irritado</option>
              <option value="Apático">Apático</option>
              <option value="Alegre">Alegre</option>
              <option value="Choroso">Choroso</option>
            </select>
          </Field>
          <Field
            id="lucidity"
            label="Lucidez"
            error={form.formState.errors.lucidity?.message}
          >
            <select id="lucidity" {...form.register('lucidity')}>
              <option value="">Não informado</option>
              <option value="Lúcido e orientado">Lúcido e orientado</option>
              <option value="Parcialmente orientado">
                Parcialmente orientado
              </option>
              <option value="Confuso">Confuso</option>
              <option value="Sonolento">Sonolento</option>
            </select>
          </Field>
          <div className="sm:col-span-2">
            <Field
              id="observationNotes"
              label="Observações"
              error={form.formState.errors.notes?.message}
            >
              <textarea
                id="observationNotes"
                rows={3}
                aria-invalid={Boolean(form.formState.errors.notes)}
                aria-describedby={
                  form.formState.errors.notes
                    ? 'observationNotes-error'
                    : undefined
                }
                {...form.register('notes')}
              />
            </Field>
          </div>
          {form.formState.errors.root?.message && (
            <p className="text-sm text-rose-800 sm:col-span-2" role="alert">
              {form.formState.errors.root.message}
            </p>
          )}
          <div className="sm:col-span-2">
            <Button
              isLoading={form.formState.isSubmitting || mutation.isPending}
              type="submit"
            >
              Salvar observação
            </Button>
          </div>
        </form>
      )}

      <div className="mt-5 border-t border-stone-100 pt-4">
        <h3 className="text-sm font-semibold text-stone-800">
          Observações recentes
        </h3>
        {observationsQuery.isPending && (
          <p className="mt-3 animate-pulse text-sm text-stone-500">
            Carregando observações…
          </p>
        )}
        {observationsQuery.isError && (
          <p className="mt-3 text-sm text-rose-800" role="alert">
            Não foi possível carregar o histórico de observações.
          </p>
        )}
        {observationsQuery.data?.length === 0 && (
          <p className="mt-3 text-sm text-stone-500">
            Nenhuma observação registrada ainda.
          </p>
        )}
        {observationsQuery.data && observationsQuery.data.length > 0 && (
          <ol className="mt-3 space-y-3">
            {observationsQuery.data.map((item) => (
              <li className="rounded-xl bg-stone-50 p-4" key={item.id}>
                <p className="text-xs font-semibold text-teal-800">
                  {new Date(`${item.date}T12:00:00`).toLocaleDateString(
                    'pt-BR',
                  )}
                  {item.shift ? ` · ${item.shift}` : ''}
                </p>
                <p className="mt-1 text-sm font-medium text-stone-800">
                  {[item.mood, item.lucidity].filter(Boolean).join(' · ') ||
                    'Sem classificação de humor ou lucidez'}
                </p>
                {item.notes && (
                  <p className="mt-1 text-sm leading-6 whitespace-pre-wrap text-stone-600">
                    {item.notes}
                  </p>
                )}
              </li>
            ))}
          </ol>
        )}
      </div>
    </section>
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
  children: React.ReactNode;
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
