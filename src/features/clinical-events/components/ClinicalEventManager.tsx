'use client';

import { useState, type ReactNode } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm, useWatch } from 'react-hook-form';
import { Button } from '@/components/ui/Button/Button';
import { useCurrentPatient } from '@/features/patients/hooks/useCurrentPatient';
import {
  useCreateClinicalEvent,
  useClinicalEvents,
  type ClinicalEventFilter,
} from '../hooks/useClinicalEvents';
import {
  clinicalEventSchema,
  type ClinicalEventFormValues,
} from '../schemas/clinical-event.schema';
import { getLocalDateTimeValue } from '@/features/care-logs/utils/care-log.utils';
import type { Tables } from '@/lib/supabase/database.types';

const eventLabels: Record<Tables<'clinical_events'>['event_type'], string> = {
  home_visit: 'Visita domiciliar',
  consultation: 'Consulta',
  exam: 'Exame',
};
const eventStatusLabels: Record<Tables<'clinical_events'>['status'], string> = {
  scheduled: 'Agendado',
  completed: 'Realizado',
  canceled: 'Cancelado',
};
const clinicalEventFilters = [
  'all',
  'home_visit',
  'consultation',
  'exam',
] as const;

export function ClinicalEventManager() {
  const patientQuery = useCurrentPatient();
  const [filter, setFilter] = useState<ClinicalEventFilter>('all');
  const [isFormOpen, setIsFormOpen] = useState(false);

  if (patientQuery.isPending)
    return (
      <p className="animate-pulse rounded-2xl bg-white p-6 text-stone-500">
        Carregando histórico clínico…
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
        Cadastre a pessoa assistida antes de registrar o histórico clínico.
      </p>
    );

  return (
    <ClinicalEventContent
      filter={filter}
      isFormOpen={isFormOpen}
      onFilterChange={setFilter}
      onToggleForm={() => setIsFormOpen((open) => !open)}
      patient={patientQuery.data}
    />
  );
}

function ClinicalEventContent({
  patient,
  filter,
  isFormOpen,
  onFilterChange,
  onToggleForm,
}: {
  patient: Tables<'patients'>;
  filter: ClinicalEventFilter;
  isFormOpen: boolean;
  onFilterChange: (filter: ClinicalEventFilter) => void;
  onToggleForm: () => void;
}) {
  const eventsQuery = useClinicalEvents(patient.id, filter);

  return (
    <section className="space-y-6">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-sm font-semibold text-teal-800">
            {patient.is_melhor_em_casa
              ? 'Melhor em Casa ativo'
              : 'Acompanhamento clínico'}
          </p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-stone-900">
            Histórico clínico
          </h1>
          <p className="mt-2 text-stone-600">
            Visitas domiciliares, consultas e exames de {patient.name}.
          </p>
        </div>
        <Button onClick={onToggleForm}>
          {isFormOpen ? 'Fechar formulário' : 'Registrar evento'}
        </Button>
      </header>

      {isFormOpen && (
        <ClinicalEventForm onSaved={onToggleForm} patientId={patient.id} />
      )}

      <div className="flex flex-col gap-2 sm:max-w-xs">
        <label
          className="text-sm font-semibold text-stone-700"
          htmlFor="clinicalFilter"
        >
          Filtrar histórico
        </label>
        <select
          id="clinicalFilter"
          value={filter}
          onChange={(event) =>
            onFilterChange(
              clinicalEventFilters.find(
                (value) => value === event.target.value,
              ) ?? 'all',
            )
          }
        >
          <option value="all">Todos os eventos</option>
          <option value="home_visit">Visitas</option>
          <option value="consultation">Consultas</option>
          <option value="exam">Exames</option>
        </select>
      </div>

      {eventsQuery.isPending && (
        <p className="animate-pulse rounded-2xl bg-white p-6 text-stone-500">
          Carregando eventos…
        </p>
      )}
      {eventsQuery.isError && (
        <section
          className="rounded-2xl border border-rose-200 bg-white p-6"
          role="alert"
        >
          <p className="font-semibold text-stone-900">
            Não foi possível carregar o histórico.
          </p>
          <Button
            className="mt-3"
            onClick={() => void eventsQuery.refetch()}
            variant="secondary"
          >
            Tentar novamente
          </Button>
        </section>
      )}
      {eventsQuery.data?.length === 0 && (
        <section className="rounded-2xl border border-stone-200 bg-white p-6 text-center sm:p-8">
          <h2 className="text-lg font-semibold text-stone-900">
            Nenhum evento encontrado
          </h2>
          <p className="mt-2 text-sm text-stone-600">
            Os eventos registrados aparecerão aqui em ordem cronológica.
          </p>
        </section>
      )}
      {eventsQuery.data && eventsQuery.data.length > 0 && (
        <ol className="space-y-3">
          {eventsQuery.data.map((event) => (
            <li
              className="rounded-2xl border border-stone-200 bg-white p-5 shadow-sm"
              key={event.id}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <p className="text-xs font-semibold tracking-wide text-teal-800 uppercase">
                    {eventLabels[event.event_type]}
                  </p>
                  <h2 className="mt-1 text-lg font-semibold text-stone-900">
                    {event.title}
                  </h2>
                </div>
                <span className="rounded-full bg-stone-100 px-3 py-1 text-xs font-semibold text-stone-700">
                  {eventStatusLabels[event.status]}
                </span>
              </div>
              <p className="mt-3 text-sm text-stone-700">
                {new Date(event.occurred_at).toLocaleString('pt-BR', {
                  dateStyle: 'medium',
                  timeStyle: 'short',
                })}
                {event.professional_name ? ` · ${event.professional_name}` : ''}
                {event.specialty ? ` · ${event.specialty}` : ''}
              </p>
              {event.location && (
                <p className="mt-1 text-sm text-stone-600">{event.location}</p>
              )}
              {event.summary_notes && (
                <p className="mt-3 border-t border-stone-100 pt-3 text-sm leading-6 whitespace-pre-wrap text-stone-600">
                  {event.summary_notes}
                </p>
              )}
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}

function ClinicalEventForm({
  patientId,
  onSaved,
}: {
  patientId: string;
  onSaved: () => void;
}) {
  const mutation = useCreateClinicalEvent(patientId);
  const form = useForm<ClinicalEventFormValues>({
    resolver: zodResolver(clinicalEventSchema),
    defaultValues: {
      eventType: 'home_visit',
      title: '',
      occurredAt: getLocalDateTimeValue(new Date()),
      professionalName: '',
      specialty: '',
      location: '',
      status: 'completed',
      summaryNotes: '',
    },
  });
  const eventType = useWatch({ control: form.control, name: 'eventType' });

  async function onSubmit(values: ClinicalEventFormValues) {
    form.clearErrors('root');
    try {
      await mutation.mutateAsync(values);
      onSaved();
    } catch {
      form.setError('root', {
        type: 'server',
        message: 'Não foi possível salvar este evento.',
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
        Novo registro clínico
      </h2>
      <div className="mt-4 grid gap-4 sm:grid-cols-2">
        <Field
          id="eventType"
          label="Tipo de evento"
          error={form.formState.errors.eventType?.message}
        >
          <select id="eventType" {...form.register('eventType')}>
            <option value="home_visit">Visita domiciliar</option>
            <option value="consultation">Consulta</option>
            <option value="exam">Exame</option>
          </select>
        </Field>
        <Field
          id="eventStatus"
          label="Situação"
          error={form.formState.errors.status?.message}
        >
          <select id="eventStatus" {...form.register('status')}>
            <option value="completed">Realizado</option>
            <option value="scheduled">Agendado</option>
            <option value="canceled">Cancelado</option>
          </select>
        </Field>
        <div className="sm:col-span-2">
          <Field
            id="eventTitle"
            label={
              eventType === 'exam'
                ? 'Nome do exame'
                : eventType === 'consultation'
                  ? 'Especialidade ou motivo'
                  : 'Motivo da visita'
            }
            error={form.formState.errors.title?.message}
          >
            <input
              id="eventTitle"
              aria-invalid={Boolean(form.formState.errors.title)}
              aria-describedby={
                form.formState.errors.title ? 'eventTitle-error' : undefined
              }
              {...form.register('title')}
            />
          </Field>
        </div>
        <Field
          id="eventDate"
          label="Data e horário"
          error={form.formState.errors.occurredAt?.message}
        >
          <input
            id="eventDate"
            type="datetime-local"
            aria-invalid={Boolean(form.formState.errors.occurredAt)}
            aria-describedby={
              form.formState.errors.occurredAt ? 'eventDate-error' : undefined
            }
            {...form.register('occurredAt')}
          />
        </Field>
        <Field
          id="professionalName"
          label={
            eventType === 'exam' ? 'Laboratório ou serviço' : 'Profissional'
          }
          error={form.formState.errors.professionalName?.message}
        >
          <input
            id="professionalName"
            aria-invalid={Boolean(form.formState.errors.professionalName)}
            aria-describedby={
              form.formState.errors.professionalName
                ? 'professionalName-error'
                : undefined
            }
            {...form.register('professionalName')}
          />
        </Field>
        {eventType !== 'exam' && (
          <Field
            id="specialty"
            label="Função ou especialidade"
            error={form.formState.errors.specialty?.message}
          >
            <input id="specialty" {...form.register('specialty')} />
          </Field>
        )}
        <Field
          id="eventLocation"
          label={eventType === 'home_visit' ? 'Local' : 'Local ou laboratório'}
          error={form.formState.errors.location?.message}
        >
          <input id="eventLocation" {...form.register('location')} />
        </Field>
        <div className="sm:col-span-2">
          <Field
            id="summaryNotes"
            label={
              eventType === 'exam'
                ? 'Observações ou resultado resumido'
                : 'Resumo e conduta'
            }
            error={form.formState.errors.summaryNotes?.message}
          >
            <textarea
              id="summaryNotes"
              rows={4}
              {...form.register('summaryNotes')}
            />
          </Field>
        </div>
      </div>
      {form.formState.errors.root?.message && (
        <p className="mt-3 text-sm text-rose-800" role="alert">
          {form.formState.errors.root.message}
        </p>
      )}
      <Button
        className="mt-5"
        isLoading={form.formState.isSubmitting || mutation.isPending}
        type="submit"
      >
        Salvar evento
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
