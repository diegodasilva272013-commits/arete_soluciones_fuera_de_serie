import type { Metadata } from 'next';
export const metadata: Metadata = {
  title: 'Autocrédito · Demo privada',
  description: 'Demostración de voz de acceso por invitación.',
  robots: { index: false, follow: false, nocache: true },
  referrer: 'no-referrer',
};
export default function Layout({ children }: { children: React.ReactNode }) { return <>{children}</>; }
