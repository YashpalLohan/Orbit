import type { Metadata } from 'next';
import { Caveat, Inter, Plus_Jakarta_Sans } from 'next/font/google';
import type { ReactNode } from 'react';
import Script from 'next/script';
import './globals.css';

const heading = Plus_Jakarta_Sans({ subsets: ['latin'], variable: '--font-heading', weight: ['400', '500', '600', '700', '800'] });
const interfaceFont = Inter({ subsets: ['latin'], variable: '--font-ui' });
const handwritten = Caveat({ subsets: ['latin'], variable: '--font-handwritten', weight: ['400', '700'] });

export const metadata: Metadata = { title: 'TeamFlow', description: 'A calm workspace for teams to plan and ship work together.' };

export default function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  return <html lang="en" suppressHydrationWarning><head><Script id="teamflow-theme-init" strategy="beforeInteractive">{`try{var t=localStorage.getItem('teamflow-theme');if(t==='dark'||(!t&&matchMedia('(prefers-color-scheme: dark)').matches))document.documentElement.classList.add('dark')}catch{}`}</Script></head><body className={`${heading.variable} ${interfaceFont.variable} ${handwritten.variable}`}>{children}</body></html>;
}
