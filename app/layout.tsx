import type { Metadata } from 'next';
import { Inter, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-inter',
  display: 'swap',
});

const jbMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-jbmono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'ESPRIT · Secure & Green Campus',
  description: 'Unified front office for ESPRIT University — connectivity, security and energy across every block.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="emerald" data-density="comfortable" data-sky="dusk" className={`${inter.variable} ${jbMono.variable}`}>
      <body suppressHydrationWarning>{children}</body>
    </html>
  );
}
