'use client';

import Link from 'next/link';
import { useState } from 'react';
import { CareLogForm } from '@/features/care-logs/components/CareLogForm';
import { appRoutes } from '@/lib/routes';
import { useCareLogsForDay } from '@/features/care-logs/hooks/useCareLogs';
import { formatShift } from '@/features/care-logs/utils/care-log.utils';
import { DailyObservationSection } from '@/features/observations/components/DailyObservationSection';
import { useCurrentPatient } from '@/features/patients/hooks/useCurrentPatient';

const shiftOrder = ['M', 'T', 'N', 'Md'] as const;
const categoryLabels = {
  medication: 'Medicamento',
  enteral_diet: 'Dieta enteral',
  water: 'Água',
  diaper: 'Troca de fralda',
  dressing: 'Curativo',
} as const;
const statusLabels = {
  done: 'Realizado',
  delayed: 'Atrasado',
  skipped: 'Não realizado',
  refused: 'Recusado',
} as const;

function getTodayDate() {
  return new Intl.DateTimeFormat('sv-SE').format(new Date());
}

export default function TodayPage() {
  const patientQuery = useCurrentPatient();
  const [isLogOpen, setIsLogOpen] = useState(false);
  const date = getTodayDate();
  const logsQuery = useCareLogsForDay(patientQuery.data?.id, date);

  if (patientQuery.isPending) {
    return (
      <p className="animate-pulse rounded-2xl bg-white p-6 text-stone-500">
        Carregando a rotina de hoje…
      </p>
    );
  }

  if (patientQuery.isError) {
    return (
      <section
        className="rounded-2xl border border-rose-200 bg-white p-6"
        role="alert"
      >
        <h1 className="text-lg font-semibold text-stone-900">
          Não foi possível carregar a rotina.
        </h1>
        <p className="mt-2 text-sm text-stone-600">
          Confira sua conexão e tente novamente.
        </p>
        <button
          className="mt-4 inline-flex min-h-11 items-center rounded-xl border border-stone-300 px-4 text-sm font-semibold text-stone-800 hover:bg-stone-50"
          onClick={() => void patientQuery.refetch()}
          type="button"
        >
          Tentar novamente
        </button>
      </section>
    );
  }

  if (!patientQuery.data) {
    return (
      <section className="mx-auto max-w-2xl rounded-3xl border border-stone-200 bg-white p-6 shadow-sm sm:p-8">
        <p className="text-sm font-semibold text-teal-800">
          Vamos organizar o cuidado
        </p>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight text-stone-900">
          Cadastre a pessoa assistida
        </h1>
        <p className="mt-3 max-w-xl leading-7 text-stone-600">
          Com o perfil inicial, você poderá registrar a rotina diária,
          observações e acompanhamento clínico.
        </p>
        <Link
          className="mt-6 inline-flex min-h-12 items-center justify-center rounded-xl bg-teal-800 px-5 text-base font-semibold text-white hover:bg-teal-900"
          href={appRoutes.patient}
        >
          Cadastrar perfil
        </Link>
      </section>
    );
  }

  const logs = logsQuery.data ?? [];
  const totalWaterMl = logs
    .filter(
      (log) =>
        log.status === 'done' &&
        (log.category === 'water' || log.category === 'enteral_diet'),
    )
    .reduce(
      (total, log) =>
        total +
        (log.volume_ml ?? 0) +
        (log.category === 'enteral_diet' ? (log.flush_water_ml ?? 0) : 0),
      0,
    );
  const goal = patientQuery.data.daily_water_goal_ml;

  return (
    <div className="space-y-6">
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
        <div>
          <p className="text-sm font-semibold text-teal-800">Rotina de hoje</p>
          <h1 className="mt-1 text-3xl font-semibold tracking-tight text-stone-900">
            Olá, cuidador
          </h1>
          <p className="mt-2 text-stone-600">
            Acompanhando{' '}
            <span className="font-semibold text-stone-900">
              {patientQuery.data.name}
            </span>
          </p>
        </div>
        <button
          className="inline-flex min-h-12 items-center justify-center rounded-xl bg-teal-800 px-5 text-base font-semibold text-white hover:bg-teal-900"
          onClick={() => setIsLogOpen(true)}
          type="button"
        >
          + Registrar cuidado
        </button>
      </header>

      <section className="grid gap-4 sm:grid-cols-2">
        <article className="rounded-2xl border border-stone-200 bg-white p-5">
          <p className="text-sm font-semibold text-stone-500">
            Balanço de líquidos
          </p>
          <p className="mt-2 text-2xl font-semibold text-stone-900">
            {totalWaterMl.toLocaleString('pt-BR')}{' '}
            <span className="text-base font-normal text-stone-500">ml</span>
          </p>
          <p className="mt-1 text-sm text-stone-500">
            {goal
              ? `Meta diária: ${goal.toLocaleString('pt-BR')} ml`
              : 'Meta não configurada'}
          </p>
        </article>
        <article className="rounded-2xl border border-stone-200 bg-white p-5">
          <p className="text-sm font-semibold text-stone-500">Acompanhamento</p>
          <p className="mt-2 text-lg font-semibold text-stone-900">
            {patientQuery.data.is_melhor_em_casa
              ? 'Melhor em Casa'
              : 'Rotina de cuidados'}
          </p>
          <Link
            className="mt-2 inline-flex min-h-11 items-center text-sm font-semibold text-teal-800 underline-offset-4 hover:underline"
            href={appRoutes.patient}
          >
            Ver perfil
          </Link>
        </article>
      </section>

      <section className="rounded-2xl border border-stone-200 bg-white p-5 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-semibold text-stone-900">
              Cuidados de hoje
            </h2>
            <p className="mt-1 text-sm text-stone-600">
              Registros organizados por turno.
            </p>
          </div>
          <button
            className="inline-flex min-h-11 items-center rounded-xl px-3 text-sm font-semibold text-teal-800 hover:bg-teal-50"
            onClick={() => setIsLogOpen(true)}
            type="button"
          >
            Adicionar registro
          </button>
        </div>

        {logsQuery.isPending && (
          <p className="mt-5 animate-pulse rounded-xl bg-stone-50 p-4 text-sm text-stone-500">
            Carregando registros…
          </p>
        )}
        {logsQuery.isError && (
          <div className="mt-5 rounded-xl bg-rose-50 p-4" role="alert">
            <p className="text-sm text-rose-900">
              Não foi possível carregar os registros de hoje.
            </p>
            <button
              className="mt-2 min-h-11 text-sm font-semibold text-rose-900 underline"
              onClick={() => void logsQuery.refetch()}
              type="button"
            >
              Tentar novamente
            </button>
          </div>
        )}
        {logsQuery.data?.length === 0 && (
          <p className="mt-5 rounded-xl bg-stone-50 p-4 text-sm text-stone-600">
            Ainda não há cuidados registrados hoje.
          </p>
        )}
        {logsQuery.data && logsQuery.data.length > 0 && (
          <div className="mt-5 space-y-5">
            {shiftOrder.map((shift) => {
              const shiftLogs = logs.filter((log) => log.shift === shift);
              if (shiftLogs.length === 0) return null;
              return (
                <section aria-label={formatShift(shift)} key={shift}>
                  <h3 className="mb-2 text-sm font-semibold text-stone-500">
                    {formatShift(shift)}
                  </h3>
                  <ol className="space-y-2">
                    {shiftLogs.map((log) => (
                      <li
                        className="flex flex-wrap items-start justify-between gap-3 rounded-xl bg-stone-50 p-4"
                        key={log.id}
                      >
                        <div>
                          <p className="font-semibold text-stone-900">
                            {categoryLabels[log.category]}
                          </p>
                          <p className="mt-1 text-sm text-stone-600">
                            {new Date(log.performed_at).toLocaleTimeString(
                              'pt-BR',
                              { hour: '2-digit', minute: '2-digit' },
                            )}{' '}
                            · {log.performed_by_name}
                          </p>
                          {(log.volume_ml || log.location || log.notes) && (
                            <p className="mt-1 text-sm whitespace-pre-wrap text-stone-600">
                              {[
                                log.volume_ml ? `${log.volume_ml} ml` : '',
                                log.location,
                                log.notes,
                              ]
                                .filter(Boolean)
                                .join(' · ')}
                            </p>
                          )}
                        </div>
                        <span className="rounded-full bg-emerald-100 px-3 py-1 text-xs font-semibold text-emerald-900">
                          {statusLabels[log.status]}
                        </span>
                      </li>
                    ))}
                  </ol>
                </section>
              );
            })}
          </div>
        )}
      </section>

      <DailyObservationSection date={date} patientId={patientQuery.data.id} />
      {isLogOpen && (
        <CareLogForm
          onCancel={() => setIsLogOpen(false)}
          onSaved={() => setIsLogOpen(false)}
          patientId={patientQuery.data.id}
        />
      )}
    </div>
  );
}
