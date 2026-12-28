import localFont from 'next/font/local';
import type { Metadata } from 'next';
import { Montserrat, Spectral } from 'next/font/google';
import { CorpHeader } from '@/app/empresa/_header';
import { WhatsAppFloat } from '@/app/empresa/_whatsapp';

const montserrat = Montserrat({
  subsets: ['latin'],
  weight: ['500', '700', '800', '900'],
  variable: '--f-display',
  display: 'swap',
});
const spectral = Spectral({
  subsets: ['latin'],
  weight: ['300', '400', '600'],
  style: ['normal', 'italic'],
  variable: '--f-texto',
  display: 'swap',
});
const mono = localFont({
  src: '../_fonts/jetbrains-mono-latin.woff2', weight: '400 500', style: 'normal',
  variable: '--f-mono',
  display: 'swap',
});

// noindex: es una propuesta comercial con precios, no tiene que aparecer en
// buscadores ni en el sitemap.
export const metadata: Metadata = {
  title: { absolute: 'Propuesta — Bombas y motores de agua | Areté Soluciones' },
  robots: { index: false, follow: false, nocache: true },
};

export default function BombasLayout({ children }: { children: React.ReactNode }) {
  return (
    <div
      className={`${montserrat.variable} ${spectral.variable} ${mono.variable}`}
      style={{ background: '#050505', minHeight: '100vh', color: '#F2EFE9', WebkitFontSmoothing: 'antialiased' }}
    >
      <CorpHeader />
      <main style={{ paddingTop: 68 }}>{children}</main>
      <WhatsAppFloat />
    </div>
  );
}
