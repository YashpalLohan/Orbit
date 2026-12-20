import Link from 'next/link';
import { ArrowLeft, SearchX } from 'lucide-react';
import { Button, Card } from '@/components/ui';

export default function NotFound() { return <main className="flex min-h-[65vh] items-center justify-center px-5 py-12"><Card className="w-full max-w-md p-8 text-center"><span className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-lime/20"><SearchX size={22}/></span><h1 className="mt-4 font-display text-2xl font-extrabold">We couldn’t find that page.</h1><p className="mt-2 text-sm text-muted">It may have moved, or the link may be out of date.</p><Link href="/" className="mt-5 inline-block"><Button><ArrowLeft size={15}/>Back to TeamFlow</Button></Link></Card></main>; }
