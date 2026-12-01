import type { Metadata, Viewport } from 'next';
import './globals.css';
import { AuthProvider } from '@/components/auth/AuthProvider';
import { CommandShell } from '@/components/layout/CommandShell';

export const metadata: Metadata = {
  title: 'Northern Cape CoGHSTA PDMC — Provincial Command Center',
  description:
    'Provincial Disaster Management Centre GIS Hazard Monitor, Offline Field Assessment PWA, and NDMC Loss & Damage Ledger. Engineered by Boraine Tech (Pty) Ltd.',
  manifest: '/manifest.json',
  icons: {
    icon: '/icon.svg',
    apple: '/icon.svg',
  },
};

export const viewport: Viewport = {
  themeColor: '#1E3A8A',
  width: 'device-width',
  initialScale: 1,
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="antialiased selection:bg-blue-600 selection:text-white">
        <AuthProvider>
          <CommandShell>{children}</CommandShell>
        </AuthProvider>
      </body>
    </html>
  );
}
