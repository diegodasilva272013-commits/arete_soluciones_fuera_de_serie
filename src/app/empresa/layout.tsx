import localFont from 'next/font/local';
import type { Metadata } from 'next';
import { Montserrat, Spectral } from 'next/font/google';
import { CorpHeader } from './_header';
import { CorpFooter } from './_footer';
import { WhatsAppFloat } from './_whatsapp';
import { ElevenLabsWidget } from '@/components/ui/elevenlabs-widget';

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

export const metadata: Metadata = {
  openGraph: {
    type: 'website',
    siteName: 'Areté Soluciones',
    locale: 'es_AR',
  },
};

export default function EmpresaLayout({ children }: { children: React.ReactNode }) {
  return (
    <div
      className={`${montserrat.variable} ${spectral.variable} ${mono.variable}`}
      style={{
        background: '#050505',
        minHeight: '100vh',
        color: '#F2EFE9',
        fontFamily: 'var(--f-texto), Georgia, serif',
        WebkitFontSmoothing: 'antialiased',
      }}
    >
      <CorpHeader />
      <main style={{ paddingTop: '68px' }}>
        {children}
      </main>
      <CorpFooter />
      <WhatsAppFloat />
      <ElevenLabsWidget />
    </div>
  );
}
