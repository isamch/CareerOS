import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import '../index.css';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  metadataBase: new URL('https://careeros.isamchajia.dev'),
  title: 'CareerOS — Job Search & Career Command Center',
  description:
    'Track job applications, manage CVs, plan tasks, set goals and get AI-powered help — all in one private, organized workspace.',
  applicationName: 'CareerOS',
  keywords: [
    'job tracker',
    'job applications',
    'career management',
    'CV manager',
    'job search',
    'AI career assistant',
  ],
  openGraph: {
    title: 'CareerOS — Job Search & Career Command Center',
    description:
      'Track job applications, manage CVs, plan tasks, set goals and get AI-powered help — all in one private, organized workspace.',
    type: 'website',
    siteName: 'CareerOS',
    images: [
      {
        url: '/images/careeros-mockup.png',
        width: 1920,
        height: 1440,
        alt: 'CareerOS platform mockup',
      },
    ],
  },
  twitter: {
    card: 'summary_large_image',
    title: 'CareerOS — Job Search & Career Command Center',
    description:
      'Track job applications, manage CVs, plan tasks, set goals and get AI-powered help — all in one workspace.',
    images: ['/images/careeros-mockup.png'],
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body className={inter.className}>{children}</body>
    </html>
  );
}
