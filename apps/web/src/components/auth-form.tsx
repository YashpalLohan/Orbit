'use client';

import { useState, type FormEvent } from 'react';
import { signIn } from 'next-auth/react';
import { useRouter } from 'next/navigation';
import { Github, Mail, ArrowRight } from 'lucide-react';
import { Button, Input } from '@/components/ui';

type AuthFormProps = {
  mode: 'login' | 'signup';
  providers: Array<'github' | 'google'>;
  redirectTo?: string;
};

export function AuthForm({ mode, providers, redirectTo = '/app' }: AuthFormProps) {
  const router = useRouter();
  const [error, setError] = useState('');
  const [pending, setPending] = useState(false);
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const signingUp = mode === 'signup';

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError('');
    const values = new FormData(event.currentTarget);
    const emailValue = String(values.get('email') ?? email);
    const passwordValue = String(values.get('password') ?? password);
    try {
      if (signingUp) {
        const response = await fetch('/api/auth/register', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ name: values.get('name'), email: emailValue, password: passwordValue }),
        });
        const result: unknown = await response.json();
        if (!response.ok) {
          const message = typeof result === 'object' && result !== null && 'error' in result && typeof result.error === 'object' && result.error !== null && 'message' in result.error ? result.error.message : 'Could not create the account. Please try again.';
          setError(typeof message === 'string' ? message : 'Could not create the account. Please try again.');
          return;
        }
      }
      const result = await signIn('credentials', { email: emailValue, password: passwordValue, redirect: false, redirectTo });
      if (result?.error) {
        setError(signingUp ? 'Your account was created, but sign-in did not finish. Please sign in.' : 'That email and password combination did not work.');
        return;
      }
      router.push(redirectTo);
      router.refresh();
    } catch {
      setError('We could not reach ORBIT. Check your connection and try again.');
    } finally {
      setPending(false);
    }
  }

  return <>
    {providers.length > 0 ? <><div className="grid grid-cols-2 gap-3">{providers.includes('github') ? <Button type="button" variant="secondary" className="w-full" onClick={() => void signIn('github', { redirectTo })}><Github size={16} />GitHub</Button> : null}{providers.includes('google') ? <Button type="button" variant="secondary" className="w-full" onClick={() => void signIn('google', { redirectTo })}><Mail size={16} />Google</Button> : null}</div><div className="my-6 flex items-center gap-3 text-[11px] font-semibold uppercase tracking-wider text-muted"><span className="h-px flex-1 bg-line" />or continue with email<span className="h-px flex-1 bg-line" /></div></> : null}
    <form onSubmit={submit} autoComplete="off" className="space-y-4">
      {signingUp ? <label className="block space-y-2 text-sm font-semibold">Your name<Input name="name" placeholder="Alex Morgan" autoComplete="name" minLength={2} maxLength={80} required /></label> : null}
      <label className="block space-y-2 text-sm font-semibold">{signingUp ? 'Work email' : 'Email address'}<Input name="email" type="email" placeholder="you@company.com" autoComplete="off" value={email} onChange={(event) => setEmail(event.target.value)} maxLength={254} required /></label>
      <label className="block space-y-2 text-sm font-semibold">{signingUp ? 'Create password' : 'Password'}<Input name="password" type="password" minLength={signingUp ? 8 : 1} maxLength={128} placeholder={signingUp ? 'At least 8 characters' : 'Your password'} autoComplete="new-password" value={password} onChange={(event) => setPassword(event.target.value)} required /></label>
      {!signingUp ? <div className="flex justify-end"><a href="mailto:hello@orbit.example?subject=Password%20help" className="text-xs font-semibold text-muted hover:text-ink">Need help signing in?</a></div> : null}
      {error ? <p role="alert" className="rounded-xl bg-coral/10 px-3 py-2.5 text-sm font-medium text-[#b43f29]">{error}</p> : null}
      <Button type="submit" disabled={pending} className="w-full">{pending ? 'Please wait…' : signingUp ? 'Create your account' : 'Sign in'} <ArrowRight size={15} /></Button>
    </form>
  </>;
}
