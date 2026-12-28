import localFont from 'next/font/local';
import { Montserrat, Spectral } from 'next/font/google';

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
  src: '../_fonts/jetbrains-mono-latin.woff2', weight: '400 700', style: 'normal',
  variable: '--f-mono',
  display: 'swap',
});

// Landing page de reclutamiento — sin header ni footer para no distraer.
// El audio está embebido en el hero directamente.
export default function ReclutamientoLayout({ children }: { children: React.ReactNode }) {
  return (
    <div
      className={`${montserrat.variable} ${spectral.variable} ${mono.variable}`}
      style={{
        background: '#050505',
        minHeight: '100vh',
        color: '#F2EFE9',
        fontFamily: 'var(--f-texto), Spectral, Georgia, serif',
        WebkitFontSmoothing: 'antialiased',
      }}
    >
      <main>
        {children}
      </main>
    </div>
  );
}
