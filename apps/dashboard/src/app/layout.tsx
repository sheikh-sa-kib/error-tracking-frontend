import './globals.css';
import type { Metadata } from 'next';
import { Manrope, JetBrains_Mono } from 'next/font/google';

const sans = Manrope({ subsets: ['latin'], variable: '--font-manrope', display: 'swap' });
const mono = JetBrains_Mono({ subsets: ['latin'], variable: '--font-jetbrains', display: 'swap' });

export const metadata: Metadata = {
  title: 'Fingerprint | Error tracking',
  description: 'Catch every crash, group duplicates, send one alert.',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" className={`${sans.variable} ${mono.variable}`}>
      <head>
        <meta name="viewport" content="width=device-width, initial-scale=1" />
      </head>
      <body>
        {/* Wakes the free Render backend early; it sleeps after 15 idle minutes. */}
        <img src="https://error-tracking-backend-guca.onrender.com/healthz" alt="" hidden />
        <main>{children}</main>
      </body>
    </html>
  );
}
