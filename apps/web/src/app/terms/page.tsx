import Link from 'next/link';
import { ArrowLeft } from 'lucide-react';
import { Card } from '@/components/ui';
import { Brand, MarketingFooter, MarketingNav } from '@/components/marketing';

export default function TermsPage() {
  return <div className="min-h-screen bg-cream"><MarketingNav /><main className="px-5 py-14 sm:px-8 sm:py-20"><Card className="mx-auto max-w-3xl p-6 sm:p-10"><Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-muted"><ArrowLeft size={15} />Home</Link><div className="mt-7"><Brand /></div><h1 className="mt-8 font-display text-4xl font-extrabold tracking-tight">A few ground rules.</h1><p className="mt-3 text-sm text-muted">Last updated December 19, 2026</p><p className="mt-7 leading-7 text-body">This TeamFlow preview is a product demonstration. The pricing and account pages show planned interface designs; no paid plans are offered and the sample account forms do not submit or create an account yet.</p><h2 className="mt-8 font-display text-xl font-bold">Using the preview</h2><p className="mt-2 leading-7 text-body">Please use only fictional information while exploring the public pages. Product features and availability may change while TeamFlow is in development.</p><h2 className="mt-8 font-display text-xl font-bold">Questions?</h2><p className="mt-2 leading-7 text-body">For now, you can reach the TeamFlow team at <a className="font-semibold underline" href="mailto:hello@teamflow.example">hello@teamflow.example</a>.</p></Card></main><MarketingFooter /></div>;
}
