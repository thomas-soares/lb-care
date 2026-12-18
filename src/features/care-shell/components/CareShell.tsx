'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { appRoutes } from '@/lib/routes';
import type { ReactNode } from 'react';
import { LogoutButton } from './LogoutButton';

const navigation = [
  { href: appRoutes.today, label: 'Hoje' },
  { href: appRoutes.medications, label: 'Medicamentos' },
  { href: appRoutes.inventory, label: 'Estoque' },
  { href: appRoutes.clinicalHistory, label: 'Histórico clínico' },
];

export function CareShell({ children }: { children: ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="min-h-screen pb-24 md:pb-8">
      <header className="border-b border-stone-200 bg-white/90">
        <div className="mx-auto flex min-h-16 max-w-6xl items-center justify-between gap-4 px-4 sm:px-6">
          <Link
            aria-label="LB Care, página inicial"
            className="flex items-center gap-3"
            href={appRoutes.today}
          >
            <span className="grid size-10 place-items-center rounded-xl bg-teal-800 text-lg font-bold text-white">
              +
            </span>
            <span>
              <span className="block text-sm font-bold tracking-[0.15em] text-teal-900 uppercase">
                LB Care
              </span>
              <span className="hidden text-xs text-stone-500 sm:block">
                Rotina de cuidados
              </span>
            </span>
          </Link>
          <nav
            aria-label="Navegação principal"
            className="hidden items-center gap-1 md:flex"
          >
            {navigation.map((item) => {
              const isActive = pathname === item.href;
              return (
                <Link
                  aria-current={isActive ? 'page' : undefined}
                  className={`rounded-lg px-3 py-2 text-sm font-medium transition ${isActive ? 'bg-teal-50 text-teal-900' : 'text-stone-600 hover:bg-stone-100 hover:text-stone-900'}`}
                  href={item.href}
                  key={item.href}
                >
                  {item.label}
                </Link>
              );
            })}
          </nav>
          <LogoutButton />
        </div>
      </header>
      <main className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        {children}
      </main>
      <nav
        aria-label="Navegação móvel"
        className="fixed inset-x-0 bottom-0 z-10 border-t border-stone-200 bg-white/95 px-2 pt-2 pb-[max(env(safe-area-inset-bottom),0.5rem)] backdrop-blur md:hidden"
      >
        <ul className="mx-auto grid max-w-xl grid-cols-4 gap-1">
          {navigation.map((item) => {
            const isActive = pathname === item.href;
            return (
              <li key={item.href}>
                <Link
                  aria-current={isActive ? 'page' : undefined}
                  className={`flex min-h-11 items-center justify-center rounded-lg px-1 text-center text-xs font-semibold ${isActive ? 'bg-teal-50 text-teal-900' : 'text-stone-600'}`}
                  href={item.href}
                >
                  {item.label}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </div>
  );
}
