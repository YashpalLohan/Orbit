'use client';

import { useEffect, useState } from 'react';
import { Moon, Sun } from 'lucide-react';

export function ThemeToggle({ className = '' }: { className?: string }) {
  const [dark, setDark] = useState(false);
  useEffect(() => { const saved = localStorage.getItem('teamflow-theme'); const enabled = saved ? saved === 'dark' : window.matchMedia('(prefers-color-scheme: dark)').matches; setDark(enabled); document.documentElement.classList.toggle('dark', enabled); }, []);
  function toggle() { const next = !dark; setDark(next); document.documentElement.classList.toggle('dark', next); localStorage.setItem('teamflow-theme', next ? 'dark' : 'light'); }
  return <button type="button" aria-label={`Switch to ${dark ? 'light' : 'dark'} mode`} aria-pressed={dark} onClick={toggle} className={`inline-flex size-10 items-center justify-center rounded-full border border-line bg-paper text-body transition hover:bg-cream-dark ${className}`}>{dark ? <Sun size={16}/> : <Moon size={16}/>}</button>;
}
