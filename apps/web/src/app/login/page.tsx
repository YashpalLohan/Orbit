import Link from 'next/link';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { Card } from '@/components/ui';
import { Brand } from '@/components/marketing';
import { AuthForm } from '@/components/auth-form';

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ redirectTo?: string; callbackUrl?: string }> }) {
  const query = await searchParams;
  const redirectTo = safeReturnPath(query.redirectTo ?? query.callbackUrl);
  const providers: Array<'github' | 'google'> = [];
  if (process.env.AUTH_GITHUB_ID && process.env.AUTH_GITHUB_SECRET) providers.push('github');
  if (process.env.AUTH_GOOGLE_ID && process.env.AUTH_GOOGLE_SECRET) providers.push('google');
  return <main className="grid min-h-screen bg-cream lg:grid-cols-[.95fr_1.05fr]"><section className="flex flex-col px-5 py-6 sm:px-10"><Brand /><div className="mx-auto my-auto w-full max-w-md py-12"><Link href="/" className="inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-ink"><ArrowLeft size={15} />Back to home</Link><h1 className="mt-8 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">Welcome back.</h1><p className="mt-2 text-sm leading-6 text-muted">Your team’s next good idea is waiting.</p><div className="mt-7"><AuthForm mode="login" providers={providers} redirectTo={redirectTo} /></div><p className="mt-6 text-center text-sm text-muted">New to TeamFlow? <Link href={`/signup?redirectTo=${encodeURIComponent(redirectTo)}`} className="font-bold text-ink hover:text-coral">Create an account</Link></p></div><p className="text-xs text-muted">© {new Date().getFullYear()} TeamFlow</p></section><section data-testid="auth-login-panel" className="relative hidden overflow-hidden bg-[#111111] p-12 text-white dark:bg-[#1e1c17] dark:text-[#f8f5ee] lg:flex lg:flex-col lg:justify-between"><span className="absolute -right-24 -top-20 size-96 rounded-full border-[40px] border-lime/15" /><span className="absolute -bottom-20 -left-16 size-72 rounded-full border-[36px] border-coral/15" /><div className="relative"><span className="flex size-12 items-center justify-center rounded-2xl bg-lime text-[#263506]"><ArrowRight size={23} /></span><p className="mt-10 max-w-lg font-display text-5xl font-extrabold leading-tight tracking-[-.04em]">“The clearest plan is the one we make <span className="text-lime">together.</span>”</p></div><Card className="relative max-w-sm border-white/10 bg-white/5 p-5 text-white shadow-none dark:border-white/10 dark:bg-white/5 dark:text-[#f8f5ee]"><p className="text-sm leading-6 text-white/80 dark:text-[#ded8cb]">Good work deserves a place where everyone can see how it is coming together.</p><p className="mt-4 text-xs font-semibold text-white/55 dark:text-[#aaa293]">A note from the TeamFlow team</p></Card></section></main>;
}

function safeReturnPath(value: string | undefined): string {
  return value?.startsWith('/') && !value.startsWith('//') ? value : '/app';
}
