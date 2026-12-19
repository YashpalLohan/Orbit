import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Card } from '@/components/ui';
import { Brand, MarketingFooter, MarketingNav } from '@/components/marketing';

export default function PrivacyPage() {
  return <div className="min-h-screen bg-cream"><MarketingNav /><main className="px-5 py-14 sm:px-8 sm:py-20"><Card className="mx-auto max-w-3xl p-6 sm:p-10"><Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-muted"><ArrowLeft size={15} />Home</Link><div className="mt-7"><Brand /></div><h1 className="mt-8 font-display text-4xl font-extrabold tracking-tight">Privacy, with care.</h1><p className="mt-3 text-sm text-muted">Last updated December 19, 2026</p><p className="mt-7 leading-7 text-body">TeamFlow is still being built. This preview does not create accounts or collect personal information through the sample sign-in forms. When account features are available, this page will describe what information the service uses and how people can manage it.</p><h2 className="mt-8 font-display text-xl font-bold">Questions?</h2><p className="mt-2 leading-7 text-body">For now, you can reach the TeamFlow team at <a className="font-semibold underline" href="mailto:hello@teamflow.example">hello@teamflow.example</a>.</p></Card></main><MarketingFooter /></div>;
}
