import type { Metadata } from 'next';
import { ServiceWorkerRegistration } from '@/components/pwa/ServiceWorkerRegistration';
import { QueryProvider } from '@/components/providers/QueryProvider';
import './globals.css';

export const metadata: Metadata = {
  title: 'LB Care — Gestão de Cuidados',
  description: 'Organização diária dos cuidados com quem você ama.',
  applicationName: 'LB Care',
  appleWebApp: { capable: true, statusBarStyle: 'default', title: 'LB Care' },
  formatDetection: { telephone: false },
};

export default function RootLayout({ children }: LayoutProps<'/'>) {
  return (
    <html lang="pt-BR" className="h-full antialiased">
      <body className="bg-canvas text-ink flex min-h-full flex-col">
        <QueryProvider>
          <ServiceWorkerRegistration />
          {children}
        </QueryProvider>
      </body>
    </html>
  );
}
