import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import type { FC, ReactNode } from 'react';
import './globals.css';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  metadataBase: new URL('https://hieudoanm.github.io/open.md/'),
  title: 'open-md Notes',
  description:
    'A local Markdown vault with wiki-style links and an interactive notes graph.',
  manifest: '/manifest.json',
  icons: {
    icon: [
      { url: '/favicon.svg', type: 'image/svg+xml' },
      { url: '/favicon.ico', sizes: 'any' },
    ],
    apple: '/icon.png',
  },
  openGraph: {
    title: 'open-md Notes',
    description:
      'A local Markdown vault with wiki-style links and an interactive notes graph.',
    images: ['/og.png'],
  },
};

const RootLayout: FC<{ children: ReactNode }> = ({ children }) => (
  <html lang="en" data-theme="open-md" className={inter.className}>
    <body className="bg-base-200 text-base-content flex min-h-screen flex-col">
      {children}
    </body>
  </html>
);

export default RootLayout;
