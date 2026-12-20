'use client';

import * as AvatarPrimitive from '@radix-ui/react-avatar';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import * as DropdownMenuPrimitive from '@radix-ui/react-dropdown-menu';
import * as PopoverPrimitive from '@radix-ui/react-popover';
import * as SelectPrimitive from '@radix-ui/react-select';
import * as TabsPrimitive from '@radix-ui/react-tabs';
import * as TooltipPrimitive from '@radix-ui/react-tooltip';
import { cva, type VariantProps } from 'class-variance-authority';
import { Check, ChevronDown, ChevronLeft, ChevronRight, CircleHelp, LoaderCircle, X } from 'lucide-react';
import { DayPicker } from 'react-day-picker';
import { createContext, useCallback, useContext, useMemo, useState, type ButtonHTMLAttributes, type HTMLAttributes, type InputHTMLAttributes, type ReactNode } from 'react';
import { cn } from '@/lib/cn';

const buttonStyles = cva('inline-flex items-center justify-center gap-2 rounded-full font-semibold transition-all duration-150 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-lime/30 disabled:pointer-events-none disabled:opacity-45', {
  variants: {
    variant: {
      primary: 'bg-ink text-white shadow-sm hover:-translate-y-px hover:shadow-soft dark:bg-lime dark:text-[#172006] dark:hover:bg-lime-hover',
      secondary: 'border border-line bg-paper text-ink hover:-translate-y-px hover:bg-cream-dark',
      ghost: 'text-body hover:bg-cream-dark hover:text-ink',
      danger: 'bg-coral text-white hover:bg-[#dd553a]',
      lime: 'bg-lime text-[#263506] hover:bg-lime-hover',
    },
    size: { sm: 'min-h-9 px-4 text-xs', md: 'min-h-11 px-5 text-sm', lg: 'min-h-13 px-6 text-base' },
  },
  defaultVariants: { variant: 'primary', size: 'md' },
});

export interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement>, VariantProps<typeof buttonStyles> {}
export function Button({ className, variant, size, ...props }: ButtonProps) {
  return <button className={cn(buttonStyles({ variant, size }), className)} {...props} />;
}

export function IconButton({ icon, label, className, ...props }: ButtonHTMLAttributes<HTMLButtonElement> & { icon: ReactNode; label: string }) {
  return <button aria-label={label} title={label} className={cn('inline-flex size-10 items-center justify-center rounded-full text-body transition hover:bg-cream-dark hover:text-ink disabled:opacity-40', className)} {...props}>{icon}</button>;
}

const badgeStyles = cva('inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold', {
  variants: { variant: { default: 'bg-cream-dark text-body', lime: 'bg-lime/20 text-[#435b0a] dark:text-[#c5e879]', coral: 'bg-coral/12 text-[#c64e35] dark:text-[#ff9076]', amber: 'bg-amber/20 text-[#795700] dark:text-[#f5cf68]', outline: 'border border-line bg-paper text-muted' } },
  defaultVariants: { variant: 'default' },
});
export function Badge({ variant, className, ...props }: HTMLAttributes<HTMLSpanElement> & VariantProps<typeof badgeStyles>) {
  return <span className={cn(badgeStyles({ variant }), className)} {...props} />;
}

export function Card({ className, ...props }: HTMLAttributes<HTMLDivElement>) {
  return <div className={cn('rounded-card border border-line bg-paper shadow-soft', className)} {...props} />;
}

export function Avatar({ name, src, tone = 'lime', className }: { name: string; src?: string; tone?: 'lime' | 'coral' | 'amber' | 'cream'; className?: string }) {
  const initials = name.trim().split(/\s+/).slice(0, 2).map((part) => part[0]?.toUpperCase()).join('');
  const tones = { lime: 'bg-lime text-[#263506]', coral: 'bg-coral text-white', amber: 'bg-amber text-[#3c2a00]', cream: 'bg-cream-dark text-ink' };
  return <AvatarPrimitive.Root className={cn('relative inline-flex size-10 shrink-0 overflow-hidden rounded-full border-2 border-white shadow-sm', tones[tone], className)}>
    {src ? <AvatarPrimitive.Image src={src} alt={name} className="size-full object-cover" /> : null}
    <AvatarPrimitive.Fallback aria-label={name} className="flex size-full items-center justify-center text-xs font-bold">{initials || '?'}</AvatarPrimitive.Fallback>
  </AvatarPrimitive.Root>;
}

export function AvatarStack({ people, limit = 4, className }: { people: Array<{ name: string; tone?: 'lime' | 'coral' | 'amber' | 'cream'; src?: string }>; limit?: number; className?: string }) {
  const shown = people.slice(0, limit);
  return <div aria-label={people.map(({ name }) => name).join(', ')} className={cn('flex -space-x-2', className)}>
    {shown.map((person) => <Avatar key={person.name} {...person} className="size-9" />)}
    {people.length > limit ? <span className="z-10 flex size-9 items-center justify-center rounded-full border-2 border-white bg-cream-dark text-[10px] font-bold text-body">+{people.length - limit}</span> : null}
  </div>;
}

export function Input({ className, ...props }: InputHTMLAttributes<HTMLInputElement>) {
  // Autofill and accessibility extensions may add inline styles before React hydrates native inputs.
  return <input suppressHydrationWarning className={cn('h-11 w-full rounded-xl border border-line bg-paper px-3.5 text-sm text-ink placeholder:text-muted focus:border-lime focus:outline-none focus:ring-4 focus:ring-lime/15 disabled:bg-cream-dark', className)} {...props} />;
}

export function Select({ children, value, defaultValue, onValueChange, placeholder = 'Choose an option', className, valueClassName, ariaLabel, disabled, name }: { children: ReactNode; value?: string; defaultValue?: string; onValueChange?: (value: string) => void; placeholder?: string; className?: string; valueClassName?: string; ariaLabel?: string; disabled?: boolean; name?: string }) {
  return <SelectPrimitive.Root value={value} defaultValue={defaultValue} onValueChange={onValueChange} disabled={disabled} name={name}>
    <SelectPrimitive.Trigger aria-label={ariaLabel} className={cn('flex h-11 w-full min-w-0 items-center justify-between gap-2 overflow-hidden rounded-xl border border-line bg-paper px-3.5 text-left text-sm text-ink hover:bg-cream-dark focus:outline-none focus:ring-4 focus:ring-lime/20 disabled:cursor-not-allowed disabled:opacity-60', className)}><SelectPrimitive.Value placeholder={placeholder} className={cn('block min-w-0 flex-1 overflow-hidden text-ellipsis whitespace-nowrap', valueClassName)} style={{ display: 'block', maxWidth: '100%', whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }} /><SelectPrimitive.Icon><ChevronDown size={16} className="shrink-0 text-muted" /></SelectPrimitive.Icon></SelectPrimitive.Trigger>
    <SelectPrimitive.Portal><SelectPrimitive.Content position="popper" sideOffset={6} className="z-50 min-w-[var(--radix-select-trigger-width)] overflow-hidden rounded-xl border border-line bg-paper p-1.5 shadow-soft"><SelectPrimitive.Viewport>{children}</SelectPrimitive.Viewport></SelectPrimitive.Content></SelectPrimitive.Portal>
  </SelectPrimitive.Root>;
}
export function SelectItem({ value, children, disabled }: { value: string; children: ReactNode; disabled?: boolean }) {
  return <SelectPrimitive.Item value={value} disabled={disabled} className="relative flex cursor-pointer select-none items-center rounded-lg py-2 pl-3 pr-9 text-sm text-body outline-none data-[disabled]:pointer-events-none data-[disabled]:opacity-40 data-[highlighted]:bg-cream-dark data-[highlighted]:text-ink"><SelectPrimitive.ItemText>{children}</SelectPrimitive.ItemText><SelectPrimitive.ItemIndicator className="absolute right-3"><Check size={15} /></SelectPrimitive.ItemIndicator></SelectPrimitive.Item>;
}

export const Dialog = DialogPrimitive.Root;
export const DialogTrigger = DialogPrimitive.Trigger;
export const DialogClose = DialogPrimitive.Close;
export function DialogContent({ children, className }: { children: ReactNode; className?: string }) {
  return <DialogPrimitive.Portal><DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-ink/35 backdrop-blur-[2px] dark:bg-black/60 data-[state=open]:animate-in data-[state=closed]:animate-out" /><DialogPrimitive.Content className={cn('fixed left-1/2 top-1/2 z-50 w-[min(92vw,32rem)] -translate-x-1/2 -translate-y-1/2 rounded-card border border-line bg-paper p-6 shadow-soft focus:outline-none', className)}>{children}<DialogPrimitive.Close aria-label="Close dialog" className="absolute right-4 top-4 rounded-full p-2 text-muted hover:bg-cream-dark hover:text-ink"><X size={17} /></DialogPrimitive.Close></DialogPrimitive.Content></DialogPrimitive.Portal>;
}
export function DialogTitle({ children, className }: { children: ReactNode; className?: string }) { return <DialogPrimitive.Title className={cn('font-display text-xl font-bold tracking-tight text-ink', className)}>{children}</DialogPrimitive.Title>; }
export function DialogDescription({ children, className }: { children: ReactNode; className?: string }) { return <DialogPrimitive.Description className={cn('mt-1 text-sm leading-6 text-muted', className)}>{children}</DialogPrimitive.Description>; }

export function Drawer({ open, onOpenChange, children, side = 'right' }: { open: boolean; onOpenChange: (open: boolean) => void; children: ReactNode; side?: 'left' | 'right' }) {
  return <DialogPrimitive.Root open={open} onOpenChange={onOpenChange}><DialogPrimitive.Portal><DialogPrimitive.Overlay className="fixed inset-0 z-50 bg-ink/30 backdrop-blur-[2px] dark:bg-black/60" /><DialogPrimitive.Content className={cn('fixed inset-y-0 z-50 w-[min(92vw,28rem)] overflow-y-auto border-line bg-paper p-6 shadow-soft focus:outline-none', side === 'right' ? 'right-0 border-l' : 'left-0 border-r')}>
    {children}<DialogPrimitive.Close aria-label="Close drawer" className="absolute right-4 top-4 rounded-full p-2 text-muted hover:bg-cream-dark"><X size={17} /></DialogPrimitive.Close>
  </DialogPrimitive.Content></DialogPrimitive.Portal></DialogPrimitive.Root>;
}

export function Dropdown({ trigger, children }: { trigger: ReactNode; children: ReactNode }) {
  return <DropdownMenuPrimitive.Root><DropdownMenuPrimitive.Trigger asChild>{trigger}</DropdownMenuPrimitive.Trigger><DropdownMenuPrimitive.Portal><DropdownMenuPrimitive.Content align="end" sideOffset={8} className="z-50 min-w-44 rounded-xl border border-line bg-paper p-1.5 shadow-soft">{children}</DropdownMenuPrimitive.Content></DropdownMenuPrimitive.Portal></DropdownMenuPrimitive.Root>;
}
export function DropdownItem({ children, onSelect, destructive = false }: { children: ReactNode; onSelect?: () => void; destructive?: boolean }) {
  return <DropdownMenuPrimitive.Item onSelect={onSelect} className={cn('cursor-pointer rounded-lg px-3 py-2 text-sm outline-none data-[highlighted]:bg-cream-dark', destructive ? 'text-coral' : 'text-body')}>{children}</DropdownMenuPrimitive.Item>;
}

export const Tabs = TabsPrimitive.Root;
export function TabsList({ children, className }: { children: ReactNode; className?: string }) { return <TabsPrimitive.List className={cn('inline-flex gap-1 rounded-full bg-cream-dark p-1', className)}>{children}</TabsPrimitive.List>; }
export function TabsTrigger({ children, value }: { children: ReactNode; value: string }) { return <TabsPrimitive.Trigger value={value} className="inline-flex min-h-10 items-center justify-center gap-2 whitespace-nowrap rounded-full px-4 py-2 text-sm font-semibold leading-none text-muted transition data-[state=active]:bg-paper data-[state=active]:text-ink data-[state=active]:shadow-sm">{children}</TabsPrimitive.Trigger>; }
export function TabsContent({ children, value, className }: { children: ReactNode; value: string; className?: string }) { return <TabsPrimitive.Content value={value} className={cn('pt-4 focus:outline-none', className)}>{children}</TabsPrimitive.Content>; }

export function TooltipProvider({ children }: { children: ReactNode }) { return <TooltipPrimitive.Provider delayDuration={250}>{children}</TooltipPrimitive.Provider>; }
export function Tooltip({ children, content }: { children: ReactNode; content: string }) {
  return <TooltipPrimitive.Root><TooltipPrimitive.Trigger asChild>{children}</TooltipPrimitive.Trigger><TooltipPrimitive.Portal><TooltipPrimitive.Content sideOffset={7} className="z-50 rounded-lg bg-[#111111] px-3 py-1.5 text-xs font-medium text-white shadow-soft dark:bg-[#29261f] dark:text-[#f8f5ee]">{content}<TooltipPrimitive.Arrow className="fill-[#111111] dark:fill-[#29261f]" /></TooltipPrimitive.Content></TooltipPrimitive.Portal></TooltipPrimitive.Root>;
}

type ToastMessage = { id: number; title: string; description?: string };
const ToastContext = createContext<{ toast: (title: string, description?: string) => void }>({ toast: () => undefined });
export function ToastProvider({ children }: { children: ReactNode }) {
  const [messages, setMessages] = useState<ToastMessage[]>([]);
  const toast = useCallback((title: string, description?: string) => {
    const id = Date.now() + Math.random();
    setMessages((current) => [...current, { id, title, ...(description ? { description } : {}) }]);
    globalThis.setTimeout(() => setMessages((current) => current.filter((item) => item.id !== id)), 3500);
  }, []);
  const contextValue = useMemo(() => ({ toast }), [toast]);
  return <ToastContext.Provider value={contextValue}>{children}<div aria-live="polite" aria-atomic="false" className="fixed bottom-5 left-1/2 z-[100] flex w-[min(92vw,26rem)] -translate-x-1/2 flex-col gap-2">{messages.map((message) => <Toast key={message.id} title={message.title} {...(message.description ? { description: message.description } : {})} onClose={() => setMessages((current) => current.filter(({ id }) => id !== message.id))} />)}</div></ToastContext.Provider>;
}
export function useToast() { return useContext(ToastContext); }
export function Toast({ title, description, onClose }: { title: string; description?: string; onClose?: () => void }) {
  return <div role="status" className="flex items-start justify-between gap-4 rounded-full bg-[#111111] px-5 py-3 text-white shadow-soft dark:bg-[#29261f] dark:text-[#f8f5ee]"><div><p className="text-sm font-semibold">{title}</p>{description ? <p className="mt-0.5 text-xs text-white/70 dark:text-[#ded8cb]">{description}</p> : null}</div>{onClose ? <button aria-label="Dismiss notification" onClick={onClose} className="mt-0.5 text-white/70 hover:text-white"><X size={15} /></button> : null}</div>;
}

export function Skeleton({ className }: { className?: string }) { return <div aria-hidden="true" className={cn('animate-pulse rounded-xl bg-cream-dark', className)} />; }
export function EmptyState({ title, description, action, icon = <CircleHelp size={22} /> }: { title: string; description: string; action?: ReactNode; icon?: ReactNode }) {
  return <div className="flex flex-col items-center px-6 py-12 text-center"><div className="mb-4 flex size-14 items-center justify-center rounded-2xl bg-lime/20 text-ink">{icon}</div><h3 className="font-display text-lg font-bold text-ink">{title}</h3><p className="mt-1 max-w-sm text-sm leading-6 text-muted">{description}</p>{action ? <div className="mt-5">{action}</div> : null}</div>;
}

export function Calendar({ selected, onSelect, className }: { selected?: Date | undefined; onSelect?: (date: Date | undefined) => void; className?: string }) {
  return <DayPicker mode="single" required={false} {...(selected ? { selected } : {})} {...(onSelect ? { onSelect } : {})} className={cn('rounded-2xl bg-paper p-3 text-sm', className)} classNames={{
    months: 'flex flex-col', month: 'space-y-3', month_caption: 'relative flex items-center justify-center py-1', caption_label: 'text-sm font-bold text-ink',
    nav: 'absolute inset-x-0 top-0 flex items-center justify-between', button_previous: 'flex size-8 items-center justify-center rounded-full text-muted hover:bg-cream-dark', button_next: 'flex size-8 items-center justify-center rounded-full text-muted hover:bg-cream-dark',
    month_grid: 'w-full border-collapse', weekdays: 'flex', weekday: 'flex-1 py-2 text-center text-[11px] font-semibold uppercase text-muted', week: 'mt-1 flex w-full',
    day: 'relative flex flex-1 items-center justify-center p-0 text-center', day_button: 'size-9 rounded-full text-sm text-body transition hover:bg-cream-dark focus-visible:ring-2 focus-visible:ring-lime', selected: 'bg-lime font-bold text-ink hover:bg-lime', today: 'font-bold text-amber-600', outside: 'text-muted/45', disabled: 'text-muted/35',
  }} components={{ Chevron: ({ orientation }) => orientation === 'left' ? <ChevronLeft size={16} /> : <ChevronRight size={16} /> }} />;
}

export function Spinner({ className }: { className?: string }) { return <LoaderCircle aria-label="Loading" className={cn('animate-spin text-muted', className)} />; }
