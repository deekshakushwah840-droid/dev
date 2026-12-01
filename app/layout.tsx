import type { Metadata } from 'next';
import { Plus_Jakarta_Sans, Public_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const plusJakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['500', '600', '700'],
  variable: '--font-plus-jakarta',
  display: 'swap',
});

const publicSans = Public_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-public-sans',
  display: 'swap',
});

const jetbrainsMono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500'],
  variable: '--font-jetbrains-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'CM Helpline 181 Root-Cause Analytics',
  description:
    'Preventive grievance analytics, bilingual root-cause clustering, and service-delivery intervention tracking for the Public Service Management Department.',
  openGraph: {
    title: 'CM Helpline 181 Root-Cause Analytics',
    description:
      'Preventive grievance analytics, bilingual root-cause clustering, and service-delivery intervention tracking for the Public Service Management Department.',
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'CM Helpline 181 Root-Cause Analytics',
    description:
      'Preventive grievance analytics, bilingual root-cause clustering, and service-delivery intervention tracking for the Public Service Management Department.',
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${plusJakarta.variable} ${publicSans.variable} ${jetbrainsMono.variable}`}
    >
      <body suppressHydrationWarning className="min-h-screen bg-slate-50 text-slate-900">
        <a
          href="#main-content"
          className="sr-only focus:not-sr-only focus:fixed focus:top-3 focus:left-3 focus:z-50 focus:rounded-md focus:bg-slate-900 focus:px-4 focus:py-2 focus:text-sm focus:font-medium focus:text-white focus:outline-none focus:ring-2 focus:ring-blue-600"
        >
          Skip to main workspace
        </a>
        {children}
      </body>
    </html>
  );
}
