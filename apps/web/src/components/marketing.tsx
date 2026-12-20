'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useState } from 'react';
import {
  ArrowDownRight, ArrowRight, ArrowUpRight, Bell, CalendarDays, Check, ChevronDown, CirclePlay,
  ClipboardCheck, Command, Globe2, HeartHandshake, LayoutDashboard, Menu, MessageCircle,
  MoreHorizontal, PencilLine, ShieldCheck, Sparkles, Users, Workflow, X,
} from 'lucide-react';
import { Avatar, Badge, Button, Card } from '@/components/ui';
import { ThemeToggle } from '@/components/theme-toggle';

const links = [
  { label: 'Home', href: '/' },
  { label: 'About Us', href: '/about' },
  { label: 'Features', href: '/features', dropdown: true },
  { label: 'Pricing', href: '/pricing' },
  { label: 'Blog', href: '/blog' },
];

export function Brand({ dark = false }: { dark?: boolean }) {
  return <Link href="/" className={'group flex shrink-0 items-center gap-2.5 font-display text-[19px] font-extrabold tracking-[-0.045em] ' + (dark ? 'text-white' : 'text-ink')}>
    <span className="flex size-9 items-center justify-center rounded-[11px] bg-[#111111] text-white shadow-sm transition group-hover:-rotate-3 dark:bg-[#f8f5ee] dark:text-[#14130f]"><Check size={19} strokeWidth={3.1} /></span>
    TeamFlow
  </Link>;
}

export function MarketingNav() {
  const path = usePathname();
  const [open, setOpen] = useState(false);
  return <header className="relative z-40 mx-auto mt-4 w-[calc(100%-2rem)] max-w-[1420px] rounded-[24px] border border-white/80 bg-paper/95 dark:border-line shadow-[0_8px_28px_rgba(17,17,17,0.045)] backdrop-blur-xl sm:mt-5 sm:w-[calc(100%-3rem)]">
    <div className="flex h-[68px] items-center justify-between gap-5 px-4 sm:px-7">
      <Brand />
      <nav aria-label="Main navigation" className="hidden items-center gap-7 lg:flex">
        {links.map((item) => {
          const active = path === item.href || (item.href !== '/' && path.startsWith(item.href));
          return <Link key={item.label} href={item.href} className={'relative flex h-[68px] items-center gap-1.5 text-[13px] font-semibold transition hover:text-coral ' + (active ? 'text-ink after:absolute after:bottom-[12px] after:left-1/2 after:h-0.5 after:w-11 after:-translate-x-1/2 after:bg-ink after:content-[""]' : 'text-body')}>
            {item.label}{item.dropdown ? <ChevronDown size={14} /> : null}{active ? <span className="absolute bottom-[10px] left-1/2 size-1.5 -translate-x-1/2 rounded-full bg-coral" /> : null}
          </Link>;
        })}
      </nav>
      <div className="hidden items-center gap-3 lg:flex">
        <ThemeToggle />
        <button className="flex h-10 items-center gap-2 rounded-full border border-line bg-paper px-3.5 text-xs font-semibold text-body transition hover:bg-cream-dark" aria-label="Language: English"><Globe2 size={15} />EN<ChevronDown size={13} /></button>
        <Link href="/login"><Button size="sm" className="px-5"><span className="flex size-5 items-center justify-center rounded-full border border-white/25"><Users size={12} /></span>My Account</Button></Link>
      </div>
      <div className="flex items-center gap-2 lg:hidden"><ThemeToggle/><button aria-label={open ? 'Close navigation menu' : 'Open navigation menu'} aria-expanded={open} onClick={() => setOpen((current) => !current)} className="flex size-10 items-center justify-center rounded-full border border-line text-ink transition hover:bg-cream-dark">{open ? <X size={19} /> : <Menu size={19} />}</button></div>
    </div>
    <div className={'grid overflow-hidden transition-[grid-template-rows,opacity] duration-300 lg:hidden ' + (open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0')}>
      <nav aria-label="Mobile navigation" className="min-h-0 px-4 sm:px-7"><div className="border-t border-line py-3">{links.map((item) => <Link key={item.href} onClick={() => setOpen(false)} href={item.href} className={'flex items-center justify-between rounded-xl px-3 py-3 text-sm font-semibold ' + (path === item.href ? 'bg-cream-dark text-ink' : 'text-body')}>{item.label}<ArrowUpRight size={14} /></Link>)}<div className="mt-3 grid grid-cols-2 gap-2 border-t border-line pt-3"><Link href="/login" onClick={() => setOpen(false)}><Button className="w-full">Log in</Button></Link><Link href="/signup" onClick={() => setOpen(false)}><Button variant="secondary" className="w-full">Get started</Button></Link></div></div></nav>
    </div>
  </header>;
}

export function MarketingFooter() {
  return <footer className="bg-cream px-5 pb-8 pt-16 sm:px-8"><div className="mx-auto max-w-7xl"><div className="grid gap-10 border-b border-line pb-12 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr]"><div><Brand /><p className="mt-4 max-w-xs text-sm leading-6 text-muted">Make good work feel a little easier. TeamFlow brings projects, people, and plans together.</p><div className="mt-5 flex items-center gap-2"><span className="flex size-8 items-center justify-center rounded-full bg-lime/30 text-ink"><HeartHandshake size={16} /></span><span className="text-xs font-semibold text-body">Made for teams that care</span></div></div><FooterColumn title="Product" items={[["Features", "/features"], ["Pricing", "/pricing"], ["Design system", "/design-system"]]} /><FooterColumn title="Company" items={[["About us", "/about"], ["Blog", "/blog"], ["Contact", "mailto:hello@teamflow.example"]]} /><FooterColumn title="Get started" items={[["Create an account", "/signup"], ["Sign in", "/login"], ["Help center", "/about#faq"]]} /></div><div className="flex flex-col gap-3 pt-5 text-xs text-muted sm:flex-row sm:items-center sm:justify-between"><span>© {new Date().getFullYear()} TeamFlow. Made for work that moves forward.</span><div className="flex gap-5"><Link href="/privacy" className="hover:text-ink">Privacy</Link><Link href="/terms" className="hover:text-ink">Terms</Link></div></div></div></footer>;
}
function FooterColumn({ title, items }: { title: string; items: Array<[string, string]> }) {
  return <div><h3 className="text-sm font-bold text-ink">{title}</h3><ul className="mt-4 space-y-3">{items.map(([label, href]) => <li key={label}><Link href={href} className="text-sm text-muted transition hover:text-coral">{label}</Link></li>)}</ul></div>;
}

export function HeroIllustration() {
  return <div className="relative mx-auto h-[490px] w-full max-w-[650px] sm:h-[560px] lg:h-[600px]">
    <svg aria-hidden="true" viewBox="0 0 650 580" className="absolute inset-0 size-full overflow-visible">
      <path d="M174 96 C270 22 404 56 398 146 S302 206 325 264" fill="none" stroke="#111" strokeWidth="1.5" strokeDasharray="4 7" />
      <path d="M114 316 C48 366 98 430 190 410 S262 457 223 507" fill="none" stroke="#111" strokeWidth="1.5" strokeDasharray="4 7" />
      <path d="M508 282 C590 292 583 392 507 405 S453 473 531 510" fill="none" stroke="#111" strokeWidth="1.5" strokeDasharray="4 7" />
      <path d="M318 117 l12 8 -12 4 3 -7z M213 492 l10 7 -11 4 4 -6z M524 496 l11 6 -12 4 4 -6z" fill="#a4d61f" stroke="#111" strokeWidth="1.3" />
      <path d="M523 72c8-15 10 20 19 2s7 17 17-4 6 16 17-4" fill="none" stroke="#f2674a" strokeWidth="3" strokeLinecap="round" />
      <path d="M40 470c7-11 10 13 17 0s8 14 17 0" fill="none" stroke="#f5b82e" strokeWidth="3" strokeLinecap="round" />
      <path d="M547 185l4 9 11 1-9 6 2 11-9-6-9 5 3-10-8-7 11 1z" fill="#f2674a" />
    </svg>
    <Card className="absolute left-[5%] top-[4%] flex w-[224px] items-center gap-3 rounded-[20px] border-0 p-3.5 shadow-[0_14px_38px_rgba(17,17,17,0.09)] animate-[float_7s_ease-in-out_infinite] sm:left-[6%] sm:w-[242px]">
      <Avatar name="Sarah Chen" tone="amber" className="size-14" /><div className="min-w-0"><p className="text-[13px] font-bold text-ink">Great progress! 🎉</p><p className="mt-1 text-xs font-semibold text-body">Sarah</p><p className="text-[11px] text-muted">Designer</p></div><Sparkles size={16} className="ml-auto text-coral" />
    </Card>
    <Card className="absolute right-[1%] top-[22%] w-[min(90%,350px)] rounded-[22px] border-0 p-4 shadow-[0_16px_45px_rgba(17,17,17,0.1)] animate-[float_8s_ease-in-out_infinite] sm:right-[0%] sm:w-[368px] sm:p-5">
      <div className="flex items-center gap-3"><span className="flex size-10 items-center justify-center rounded-xl bg-coral text-white"><CalendarDays size={18} /></span><div><p className="text-sm font-bold text-ink">Website Redesign</p><p className="text-[11px] text-muted">Sprint 04 · 8 tasks</p></div><MoreHorizontal size={18} className="ml-auto text-muted" /></div>
      <div className="mt-4 grid gap-2.5 text-xs font-medium text-body">{['Wireframes', 'Design system', 'Landing page'].map((task, index) => <div key={task} className="flex items-center gap-2.5"><span className={'flex size-[17px] items-center justify-center rounded-full ' + (index < 2 ? 'bg-lime text-ink' : 'border border-coral text-coral')}>{index < 2 ? <Check size={11} strokeWidth={3} /> : <span className="size-1.5 rounded-full bg-coral" />}</span>{task}<span className="ml-auto text-[10px] text-muted">{index < 2 ? 'Done' : 'Today'}</span></div>)}</div>
      <div className="mt-4 flex items-center justify-between border-t border-line pt-3"><span className="text-[11px] text-muted">Project progress</span><div className="h-1.5 w-24 rounded-full bg-cream-dark"><div className="h-full w-2/3 rounded-full bg-lime" /></div><span className="text-[11px] font-bold">67%</span></div>
      <div className="absolute -bottom-3 -right-3 hidden size-[42px] rotate-12 items-center justify-center rounded-[12px] border-2 border-ink bg-lime shadow-sm sm:flex"><ArrowDownRight size={24} /></div>
    </Card>
    <Card className="absolute bottom-[16%] left-[3%] w-[218px] rounded-[20px] border-0 p-4 shadow-[0_14px_38px_rgba(17,17,17,0.08)] animate-[float_7.5s_ease-in-out_infinite] sm:bottom-[13%] sm:left-[4%] sm:w-[232px]">
      <div className="flex items-center justify-between"><p className="text-xs font-bold text-ink">May 2025</p><div className="flex gap-1"><span className="flex size-6 items-center justify-center rounded-full text-muted">‹</span><span className="flex size-6 items-center justify-center rounded-full text-muted">›</span></div></div><div className="mt-2 grid grid-cols-7 gap-y-1 text-center text-[9px] text-muted"><>{['S','M','T','W','T','F','S'].map((d, i) => <span key={i} className="py-1 font-semibold">{d}</span>)}</>{Array.from({ length: 35 }, (_, i) => { const d = i - 3; const active = d === 8 || d === 17; return <span key={i} className={'mx-auto flex size-6 items-center justify-center rounded-full ' + (active ? (d === 8 ? 'bg-amber font-bold text-ink' : 'bg-lime font-bold text-ink') : (d > 0 && d < 32 ? 'text-body' : 'text-muted/50'))}>{d > 0 && d < 32 ? d : ''}</span>; })}</div>
    </Card>
    <Card className="absolute bottom-[6%] right-[1%] w-[min(83%,330px)] rounded-[20px] border-0 p-4 shadow-[0_14px_38px_rgba(17,17,17,0.08)] animate-[float_8.5s_ease-in-out_infinite] sm:bottom-[7%] sm:right-[2%] sm:w-[330px]">
      <div className="flex items-center gap-2.5"><Avatar name="Conway Reed" tone="coral" className="size-9" /><div className="min-w-0 flex-1"><p className="truncate text-xs font-bold text-ink">Conway Reed</p><p className="text-[10px] text-muted">2 min ago · Website refresh</p></div><Badge variant="coral">3</Badge></div><div className="mt-3 rounded-2xl rounded-tl-sm bg-cream-dark px-3 py-2.5 text-[11px] leading-5 text-body">The new flow looks great. I left a few thoughts on the last screen.</div>
    </Card>
    <div className="absolute bottom-[0%] left-[47%] hidden size-12 items-center justify-center rounded-full bg-lime text-ink shadow-md sm:flex"><MessageCircle size={21} /><span className="absolute -right-1 -top-1 size-3 rounded-full border-2 border-cream bg-coral" /></div>
    <PersonIllustration className="absolute bottom-[24%] right-[26%] hidden h-[188px] w-[164px] sm:block" />
    <div className="absolute right-[25%] top-[8%] hidden -rotate-12 font-hand text-2xl text-coral sm:block">you’ve got this!</div>
  </div>;
}

function PersonIllustration({ className }: { className?: string }) {
  return <svg aria-hidden="true" viewBox="0 0 180 210" className={className} fill="none">
    <path d="M33 183c9-39 24-59 58-60s51 27 57 60H33z" fill="#a4d61f" stroke="#111" strokeWidth="3" strokeLinejoin="round" />
    <path d="M70 119c2-11 0-20-5-27l44-4c-2 14 2 22 10 31-12 18-34 22-49 0z" fill="#f1c49e" stroke="#111" strokeWidth="3" />
    <path d="M62 70c-2-24 11-40 31-40 21 0 34 15 31 41l-5 24c-4 16-17 25-30 25-15 0-27-13-29-29l2-21z" fill="#f3c7a4" stroke="#111" strokeWidth="3" />
    <path d="M60 72c-7-28 9-53 35-53 15 0 26 8 31 24 5 2 7 8 5 13l-3 17-8-2-3-20c-14-1-29-8-36-17-4 10-12 17-22 22l1 18-8 1-2-13z" fill="#171612" stroke="#111" strokeWidth="3" strokeLinejoin="round" />
    <path d="M80 76h1m23 0h1" stroke="#111" strokeWidth="4" strokeLinecap="round" /><path d="M89 92c6 5 12 4 16-1" stroke="#111" strokeWidth="2.6" strokeLinecap="round" /><path d="M71 81l7 2m36-3-7 2" stroke="#f2674a" strokeWidth="2" strokeLinecap="round" />
    <path d="M28 178h94l13 14H25l3-14z" fill="#fff" stroke="#111" strokeWidth="3" strokeLinejoin="round" /><path d="M87 182l18 7" stroke="#a4d61f" strokeWidth="5" strokeLinecap="round" />
  </svg>;
}

export function TrustStrip() {
  return <section className="relative overflow-hidden bg-paper px-5 pb-12 pt-14 sm:px-8 sm:pb-16"><svg aria-hidden="true" viewBox="0 0 1440 50" preserveAspectRatio="none" className="absolute -top-1 left-0 h-8 w-full fill-cream"><path d="M0 0h1440v8c-180 26-260 17-420 5S706 9 530 24 232 34 0 10V0z" /></svg><div className="mx-auto max-w-6xl pt-4 text-center"><p className="text-sm font-semibold text-body">Trusted by <span className="font-extrabold text-coral">10,000+</span> teams finding their flow</p><div className="mt-8 flex flex-wrap items-center justify-center gap-x-10 gap-y-5 text-xl font-extrabold tracking-tight text-ink/55 grayscale sm:gap-x-16"><span className="font-serif text-2xl">Northwind</span><span className="flex items-center gap-2"><span className="grid grid-cols-2 gap-0.5">{Array.from({ length: 4 }, (_, i) => <i key={i} className="size-2.5 bg-current" />)}</span>Globex</span><span className="text-[17px] font-black tracking-[.12em]">ACME</span><span className="font-serif italic">Papertrail</span><span className="font-bold tracking-widest">SUNROOM</span></div></div></section>;
}

export const marketingIcons = { ClipboardCheck, LayoutDashboard, Workflow, MessageCircle, Command, ShieldCheck, PencilLine, Users, Bell };

export function MarketingCTA({ compact = false }: { compact?: boolean }) {
  return <section className="px-5 py-14 sm:px-8 sm:py-20"><div data-testid="marketing-cta-panel" className="relative mx-auto max-w-7xl overflow-hidden rounded-[28px] bg-[#111111] px-6 py-10 text-white sm:px-12 sm:py-14 dark:bg-[#1e1c17] dark:text-[#f8f5ee]"><span className="absolute -right-12 -top-20 size-64 rounded-full border-[34px] border-lime/20" /><span className="absolute -bottom-20 right-1/3 size-48 rounded-full border-[22px] border-coral/20" /><div className="relative flex flex-col items-start justify-between gap-8 md:flex-row md:items-center"><div className="max-w-2xl"><Badge variant="lime" className="bg-lime/15 text-lime"><Sparkles size={13} />Make work flow</Badge><h2 className="mt-4 font-display text-3xl font-extrabold tracking-[-0.04em] sm:text-5xl">A calmer way to get great work done.</h2><p className="mt-3 max-w-xl text-sm leading-6 text-white/70 sm:text-base dark:text-[#ded8cb]">Bring your people, projects, and plans together. Start with a workspace that feels ready for your team.</p></div><Link href="/signup"><Button size={compact ? 'md' : 'lg'} className="shrink-0 bg-lime text-[#263506] hover:bg-lime-hover">Get started free <span className="flex size-7 items-center justify-center rounded-full bg-[#111111] text-lime dark:bg-[#14130f]"><ArrowRight size={16} /></span></Button></Link></div></div></section>;
}
