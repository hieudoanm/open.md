import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import type { FC, ReactNode } from 'react';
import Footer from '@/components/molecules/Footer';
import Navbar from '@/components/molecules/Navbar';
import './globals.css';

const THEME_INIT_SCRIPT = `(function(){try{var t=localStorage.getItem('open-md-theme');if(!t){t='open-md-light';}document.documentElement.setAttribute('data-theme',t);}catch(e){}})();`;

const inter = Inter({ subsets: ['latin'] });

const GITHUB = 'https://github.com/hieudoanm/open.md';
const LOGO =
  process.env.NODE_ENV === 'production' ? '/open.md/logo.svg' : '/logo.png';
const NAV_LINKS = [
  { label: 'Features', href: '#features' },
  { label: 'vs docsify', href: '#compare' },
  { label: 'Quickstart', href: '#quickstart' },
  { label: 'Docs', href: '/docs/' },
  { label: 'Downloads', href: '/downloads/' },
];

const BASE = process.env.NODE_ENV === 'production' ? '/open.md' : '';

export const metadata: Metadata = {
  metadataBase: new URL('https://hieudoanm.github.io/open.md/'),
  title: {
    default: 'OpenMD — static site generator for Markdown docs',
    template: '%s — OpenMD',
  },
  description:
    'A single Rust binary that turns a folder of Markdown into a fast, self-contained static site — clean URLs, navigation, themes, a page graph, and a Wikipedia importer. No Node, no runtime.',
  keywords: [
    'static site generator',
    'Markdown',
    'Rust',
    'documentation site',
    'Wikipedia import',
    'MCP server',
    'no Node.js',
  ],
  authors: [{ name: 'hieudoan', url: 'https://github.com/hieudoanm/open.md' }],
  category: 'software',
  icons: {
    icon: [
      { url: `${BASE}/favicon.ico`, sizes: 'any' },
      { url: `${BASE}/favicon.svg`, type: 'image/svg+xml' },
    ],
  },
  openGraph: {
    siteName: 'OpenMD',
    type: 'website',
    title: 'OpenMD — static site generator for Markdown docs',
    description:
      'Markdown folders → static HTML in one Rust binary. Clean URLs, themes, graphs, Wikipedia import, MCP server.',
    url: 'https://hieudoanm.github.io/open.md/',
    images: ['/og.png'],
  },
  twitter: { card: 'summary_large_image', images: ['/og.png'] },
};

const JSON_LD = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebSite',
      name: 'OpenMD',
      url: 'https://hieudoanm.github.io/open.md/',
      description:
        'A single Rust binary that turns a folder of Markdown into a fast, self-contained static site — clean URLs, navigation, themes, a page graph, and a Wikipedia importer. No Node, no runtime.',
    },
    {
      '@type': 'SoftwareApplication',
      name: 'OpenMD',
      applicationCategory: 'DeveloperApplication',
      description:
        'A single Rust binary that turns a folder of Markdown into a fast, self-contained static site — clean URLs, navigation, themes, a page graph, and a Wikipedia importer. No Node, no runtime.',
      url: 'https://hieudoanm.github.io/open.md/',
      codeRepository: 'https://github.com/hieudoanm/open.md',
      offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
    },
  ],
};

interface RootLayoutProps {
  children: ReactNode;
}

const RootLayout: FC<RootLayoutProps> = ({ children }) => (
  <html
    lang="en"
    data-theme="open-md-light"
    suppressHydrationWarning
    className={`scroll-smooth antialiased motion-reduce:scroll-auto ${inter.className}`}>
    <body className="bg-base-100 text-base-content m-0 leading-relaxed">
      <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(JSON_LD) }}
      />
      <Navbar
        name="OpenMD"
        logoSrc={LOGO}
        links={NAV_LINKS}
        githubUrl={GITHUB}
      />
      {children}
      <Footer
        name="open.md"
        tagline="Static sites from Markdown, in one Rust binary · MIT"
        githubUrl={GITHUB}
      />
      
    </body>
  </html>
);

export default RootLayout;
