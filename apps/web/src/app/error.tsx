'use client';

import { useEffect } from 'react';
import Link from 'next/link';
import { AlertTriangle, RotateCw } from 'lucide-react';
import { Button, Card } from '@/components/ui';

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => { console.error('TeamFlow route error', error); }, [error]);
  return <main className="flex min-h-screen items-center justify-center bg-cream px-5 py-12"><Card className="w-full max-w-lg p-8 text-center"><span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-coral/15 text-coral"><AlertTriangle size={21}/></span><h1 className="mt-4 font-display text-2xl font-extrabold">That page hit a snag.</h1><p className="mt-2 text-sm leading-6 text-muted">Your work is still here. Try loading this page again or return to your workspace.</p>{error.digest ? <p className="mt-2 text-[10px] text-muted">Reference {error.digest}</p> : null}<div className="mt-5 flex justify-center gap-2"><Button onClick={() => reset()}><RotateCw size={15}/>Try again</Button><Link href="/app/workspaces" className="inline-flex min-h-11 items-center rounded-full border border-line bg-paper px-4 text-sm font-semibold">My workspaces</Link></div></Card></main>;
}
