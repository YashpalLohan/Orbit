'use client';

import { useState } from 'react';
import { ArrowRight, Bell, CalendarDays, Check, ChevronDown, CirclePlay, Command, Plus, Search, Settings2, ShieldCheck, Sparkles } from 'lucide-react';
import {
  Avatar, AvatarStack, Badge, Button, Calendar, Card, Dialog, DialogContent, DialogDescription, DialogTitle,
  DialogClose, DialogTrigger, Dropdown, DropdownItem, Drawer, EmptyState, IconButton, Input, Select, SelectItem,
  Skeleton, Tabs, TabsContent, TabsList, TabsTrigger, Tooltip, TooltipProvider, useToast, ToastProvider,
} from '@/components/ui';

function Showcase() {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedDay, setSelectedDay] = useState<Date | undefined>(new Date());
  const [isDark, setIsDark] = useState(false);
  const { toast } = useToast();

  function toggleTheme() {
    const next = !isDark;
    setIsDark(next);
    document.documentElement.classList.toggle('dark', next);
  }

  return <div className="min-h-screen bg-cream text-ink transition-colors">
    <header className="sticky top-0 z-30 border-b border-line/80 bg-cream/90 backdrop-blur-xl">
      <div className="mx-auto flex max-w-7xl items-center justify-between px-5 py-4 sm:px-8">
        <a href="#top" className="flex items-center gap-2.5 font-display text-lg font-extrabold tracking-tight"><span className="flex size-9 items-center justify-center rounded-xl bg-ink text-white dark:bg-lime dark:text-[#172006]"><Check size={19} strokeWidth={3} /></span>TeamFlow <Badge variant="lime">UI kit</Badge></a>
        <nav className="hidden gap-6 text-sm font-medium text-muted md:flex"><a href="#foundations" className="hover:text-ink">Foundations</a><a href="#components" className="hover:text-ink">Components</a><a href="#patterns" className="hover:text-ink">Patterns</a></nav>
        <Button variant="secondary" size="sm" onClick={toggleTheme}>{isDark ? 'Light mode' : 'Dark mode'}</Button>
      </div>
    </header>

    <main id="top" className="mx-auto max-w-7xl px-5 pb-20 pt-10 sm:px-8 sm:pt-16">
      <section className="max-w-3xl">
        <Badge variant="outline" className="gap-2"><span className="size-2 rounded-full bg-coral" />The TeamFlow design language</Badge>
        <h1 className="mt-5 font-display text-4xl font-extrabold leading-[1.08] tracking-[-0.045em] sm:text-6xl">Thoughtful tools for <span className="text-coral">work in motion.</span></h1>
        <p className="mt-5 max-w-2xl text-base leading-7 text-muted sm:text-lg">A warm, clear component system for planning together. Every surface, control, and status shares a common visual language.</p>
        <div className="mt-7 flex flex-wrap gap-3"><Button size="lg" onClick={() => toast('You’re all set', 'Your TeamFlow workspace is ready to explore.')}>Explore the kit <span className="flex size-7 items-center justify-center rounded-full bg-lime text-ink"><ArrowRight size={16} /></span></Button><Button variant="secondary" size="lg"><CirclePlay size={17} /> See the patterns</Button></div>
      </section>

      <section id="foundations" className="scroll-mt-24 pt-20">
        <SectionHeading eyebrow="01 · Foundations" title="Warm by default" description="A small palette and clear type scale keep every screen recognizable." />
        <div className="mt-7 grid gap-5 lg:grid-cols-[1.2fr_0.8fr]">
          <Card className="p-5 sm:p-7"><div className="flex items-center justify-between"><h3 className="font-display text-lg font-bold">Color tokens</h3><span className="text-xs text-muted">Light and warm charcoal themes</span></div><div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">
            <Swatch name="Cream" hex="#FBF7F0" className="bg-[#fbf7f0]" /><Swatch name="Paper" hex="#FFFFFF" className="border border-line bg-white" /><Swatch name="Soft cream" hex="#F4EEE3" className="bg-[#f4eee3]" /><Swatch name="Ink" hex="#111111" className="bg-[#111111] text-white" />
            <Swatch name="Lime" hex="#A4D61F" className="bg-lime" /><Swatch name="Coral" hex="#F2674A" className="bg-coral text-white" /><Swatch name="Amber" hex="#F5B82E" className="bg-amber" /><Swatch name="Muted" hex="#7A7468" className="bg-[#7a7468] text-white" />
          </div><div className="mt-5 rounded-2xl border border-line bg-cream-dark p-4 text-sm text-body">Borders stay quiet, shadows stay soft, and lime, coral, and amber each carry a clear meaning.</div></Card>
          <Card className="p-5 sm:p-7"><h3 className="font-display text-lg font-bold">Type scale</h3><p className="mt-1 text-sm text-muted">Display and UI text use distinct roles.</p><div className="mt-5 space-y-4"><div><div className="font-display text-3xl font-extrabold tracking-[-0.04em]">Make room to think.</div><span className="text-xs text-muted">Display · 30 / 800</span></div><div><div className="font-display text-xl font-bold tracking-tight">A project with a clear next step</div><span className="text-xs text-muted">Heading · 20 / 700</span></div><div><div className="text-sm leading-6 text-body">Short, readable lines keep the interface calm and help teams focus on their work.</div><span className="text-xs text-muted">Body · 14 / 400</span></div><div className="font-hand text-2xl text-coral">A little progress goes a long way</div></div></Card>
        </div>
        <div className="mt-5 grid gap-5 md:grid-cols-3"><Card className="p-5"><p className="text-xs font-semibold uppercase tracking-wide text-muted">Radius</p><div className="mt-3 flex items-end gap-3"><div className="size-14 rounded-xl border border-line bg-cream-dark" /><div className="size-14 rounded-[22px] border border-line bg-cream-dark" /><div className="h-10 w-20 rounded-full border border-line bg-cream-dark" /></div><p className="mt-3 text-xs text-muted">12px inputs · 20–24px cards · pill actions</p></Card><Card className="p-5"><p className="text-xs font-semibold uppercase tracking-wide text-muted">Elevation</p><div className="mt-3 h-14 rounded-2xl bg-paper shadow-soft" /><p className="mt-3 text-xs text-muted">0 10px 30px · 6% ink</p></Card><Card className="p-5"><p className="text-xs font-semibold uppercase tracking-wide text-muted">Motion</p><div className="mt-3 flex h-14 items-center gap-2"><span className="size-3 rounded-full bg-lime" /><span className="text-sm text-body">Gentle, useful, reduced-motion aware</span></div><p className="mt-3 text-xs text-muted">150ms control feedback</p></Card></div>
      </section>

      <section id="components" className="scroll-mt-24 pt-20">
        <SectionHeading eyebrow="02 · Components" title="Useful building blocks" description="Keyboard-ready controls with clear focus, disabled, and feedback states." />
        <div className="mt-7 grid gap-5 lg:grid-cols-2">
          <ShowcaseCard title="Buttons and badges" note="Pill-shaped actions, compact statuses."><div className="flex flex-wrap items-center gap-3"><Button>Save changes <ArrowRight size={15} /></Button><Button variant="secondary">Secondary</Button><Button variant="lime">Create task <Plus size={15} /></Button><Button variant="ghost">Cancel</Button><Button variant="danger">Delete</Button><Button disabled><Sparkles size={15} />Disabled</Button><IconButton icon={<Search size={17} />} label="Search" /><Badge variant="lime">Done</Badge><Badge variant="coral">Overdue</Badge><Badge variant="amber">In progress</Badge><Badge variant="outline">Draft</Badge></div></ShowcaseCard>
          <ShowcaseCard title="People" note="Initials avatars, with warm status colors."><div className="flex flex-wrap items-center gap-5"><Avatar name="Alyssa Lee" tone="lime" /><Avatar name="Conway Reed" tone="coral" /><Avatar name="Jordan Blake" tone="amber" /><Avatar name="Sam Rivera" tone="cream" /><AvatarStack people={[{ name: 'Alyssa Lee', tone: 'lime' }, { name: 'Conway Reed', tone: 'coral' }, { name: 'Jordan Blake', tone: 'amber' }, { name: 'Sam Rivera' }, { name: 'Morgan Chen' }]} /><Badge variant="lime"><span className="size-2 rounded-full bg-lime" />3 online</Badge></div></ShowcaseCard>
          <ShowcaseCard title="Fields" note="Labels, helpful hints, and comfortable touch targets."><div className="grid gap-4 sm:grid-cols-2"><label className="space-y-2 text-sm font-semibold">Project name<Input placeholder="Website refresh" /></label><label className="space-y-2 text-sm font-semibold">Priority<Select placeholder="Choose priority"><SelectItem value="low">Low</SelectItem><SelectItem value="medium">Medium</SelectItem><SelectItem value="high">High priority</SelectItem></Select></label><label className="space-y-2 text-sm font-semibold sm:col-span-2"><span className="flex items-center gap-2"><Search size={14} />Search tasks</span><Input placeholder="Search projects and tasks…" /></label></div></ShowcaseCard>
          <ShowcaseCard title="Menus and tooltips" note="Quick actions with predictable keyboard behavior."><div className="flex flex-wrap items-center gap-3"><Dropdown trigger={<Button variant="secondary">Actions <ChevronDown size={15} /></Button>}><DropdownItem>Edit project</DropdownItem><DropdownItem>Duplicate</DropdownItem><DropdownItem destructive>Archive project</DropdownItem></Dropdown><TooltipProvider><Tooltip content="Notifications"><IconButton icon={<Bell size={18} />} label="Notifications" /></Tooltip></TooltipProvider><Button variant="ghost"><Command size={16} />⌘ K</Button></div></ShowcaseCard>
          <ShowcaseCard title="Tabs and loading" note="A clear active state and warm skeleton surfaces."><Tabs defaultValue="overview"><TabsList><TabsTrigger value="overview">Overview</TabsTrigger><TabsTrigger value="activity">Activity</TabsTrigger><TabsTrigger value="files">Files</TabsTrigger></TabsList><TabsContent value="overview"><div className="space-y-3"><Skeleton className="h-4 w-2/3" /><Skeleton className="h-4 w-full" /><Skeleton className="h-14 w-full" /></div></TabsContent><TabsContent value="activity"><p className="text-sm text-muted">Recent project activity appears here.</p></TabsContent><TabsContent value="files"><p className="text-sm text-muted">Shared files appear here.</p></TabsContent></Tabs></ShowcaseCard>
          <ShowcaseCard title="Calendars" note="Lime selects a date; amber marks today."><Calendar selected={selectedDay} onSelect={setSelectedDay} /></ShowcaseCard>
          <ShowcaseCard title="Dialogs and drawers" note="Accessible overlay patterns for short tasks."><div className="flex flex-wrap gap-3"><Dialog><DialogTrigger asChild><Button variant="secondary"><Settings2 size={16} />Open dialog</Button></DialogTrigger><DialogContent><DialogTitle>Rename project</DialogTitle><DialogDescription>Choose a name your team will recognize.</DialogDescription><Input className="mt-5" defaultValue="Website Refresh" /><div className="mt-5 flex justify-end gap-2"><DialogClose asChild><Button variant="ghost">Cancel</Button></DialogClose><Button onClick={() => toast('Project name updated')}>Save project</Button></div></DialogContent></Dialog><Button variant="secondary" onClick={() => setDrawerOpen(true)}>Open drawer</Button><Drawer open={drawerOpen} onOpenChange={setDrawerOpen}><DialogTitle>Task details</DialogTitle><DialogDescription>Keep related work together.</DialogDescription><div className="mt-8 space-y-4"><Input defaultValue="Polish the project overview" /><Badge variant="amber"><CalendarDays size={14} />Due Friday</Badge><Button className="w-full" onClick={() => setDrawerOpen(false)}>Done</Button></div></Drawer></div></ShowcaseCard>
          <ShowcaseCard title="Toast feedback" note="Brief confirmation that stays out of the way."><div className="flex flex-wrap gap-3"><Button onClick={() => toast('Task created', 'Your task is ready on the project board.')}><Check size={16} />Show success toast</Button><Button variant="secondary" onClick={() => toast('Reminder saved', 'We’ll keep this on your project calendar.')}>Show reminder</Button></div></ShowcaseCard>
          <ShowcaseCard title="Empty state" note="A little guidance and a clear next step."><EmptyState title="No tasks yet" description="Add the first task to turn this project into a plan." icon={<CalendarDays size={21} />} action={<Button size="sm"><Plus size={14} />Add a task</Button>} /></ShowcaseCard>
        </div>
      </section>

      <section id="patterns" className="scroll-mt-24 pt-20">
        <SectionHeading eyebrow="03 · Patterns" title="A board that feels like TeamFlow" description="The same building blocks come together to make a calm, useful workspace." />
        <Card className="mt-7 overflow-hidden p-4 sm:p-7"><div className="flex flex-wrap items-center justify-between gap-4"><div><Badge variant="outline">PROJECT · WEB</Badge><h3 className="mt-3 font-display text-2xl font-extrabold tracking-tight">Website Refresh</h3><p className="mt-1 text-sm text-muted">Make our first impression feel like us.</p></div><div className="flex items-center gap-3"><AvatarStack people={[{ name: 'Alyssa Lee', tone: 'lime' }, { name: 'Conway Reed', tone: 'coral' }, { name: 'Jordan Blake', tone: 'amber' }]} /><IconButton icon={<Plus size={17} />} label="Add a teammate" className="border border-line bg-paper" /></div></div>
          <div className="mt-7 grid gap-4 md:grid-cols-3"><BoardColumn title="Up next" count="3" accent="bg-coral"><TaskCard title="Review the brand direction" tag="Design" priority="coral" assignee="Alyssa Lee" due="May 22" /><TaskCard title="Map the page structure" tag="Planning" priority="amber" assignee="Conway Reed" due="May 24" /></BoardColumn><BoardColumn title="In progress" count="2" accent="bg-amber"><TaskCard title="Build the component library" tag="Frontend" priority="lime" assignee="Jordan Blake" due="Today" active /></BoardColumn><BoardColumn title="Done" count="4" accent="bg-lime"><TaskCard title="Align on project goals" tag="Strategy" priority="lime" assignee="Sam Rivera" due="May 18" complete /></BoardColumn></div>
          <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl bg-cream-dark p-4"><div className="flex items-center gap-3"><span className="flex size-9 items-center justify-center rounded-xl bg-lime text-ink"><ShieldCheck size={18} /></span><div><p className="text-sm font-semibold">Your team is in sync</p><p className="text-xs text-muted">3 teammates active on this project</p></div></div><Button variant="secondary" size="sm">View activity <ArrowRight size={14} /></Button></div>
        </Card>
      </section>
      <footer className="mt-20 flex flex-col gap-3 border-t border-line pt-6 text-sm text-muted sm:flex-row sm:items-center sm:justify-between"><span>TeamFlow · Design system</span><span>Warm by default. Clear at every step.</span></footer>
    </main>
  </div>;
}

function SectionHeading({ eyebrow, title, description }: { eyebrow: string; title: string; description: string }) {
  return <div className="max-w-2xl"><p className="text-xs font-bold uppercase tracking-[0.14em] text-coral">{eyebrow}</p><h2 className="mt-2 font-display text-3xl font-extrabold tracking-[-0.04em] sm:text-4xl">{title}</h2><p className="mt-2 leading-6 text-muted">{description}</p></div>;
}
function Swatch({ name, hex, className }: { name: string; hex: string; className: string }) {
  return <div><div className={className + ' flex h-20 items-end rounded-2xl p-3'}><span className="text-xs font-bold">{name}</span></div><p className="mt-2 font-mono text-[11px] text-muted">{hex}</p></div>;
}
function ShowcaseCard({ title, note, children }: { title: string; note: string; children: React.ReactNode }) {
  return <Card className="p-5 sm:p-6"><div className="mb-5"><h3 className="font-display text-lg font-bold">{title}</h3><p className="mt-1 text-sm text-muted">{note}</p></div>{children}</Card>;
}
function BoardColumn({ title, count, accent, children }: { title: string; count: string; accent: string; children: React.ReactNode }) {
  return <div className="rounded-2xl bg-cream-dark p-3"><div className="mb-3 flex items-center justify-between px-1"><div className="flex items-center gap-2"><span className={'size-2.5 rounded-full ' + accent} /><span className="text-sm font-bold">{title}</span><Badge>{count}</Badge></div><IconButton icon={<Plus size={15} />} label={'Add task to ' + title} className="size-8" /></div><div className="space-y-3">{children}</div></div>;
}
function TaskCard({ title, tag, priority, assignee, due, active, complete }: { title: string; tag: string; priority: 'coral' | 'amber' | 'lime'; assignee: string; due: string; active?: boolean; complete?: boolean }) {
  return <Card className={'p-4 transition hover:-translate-y-0.5 hover:shadow-soft ' + (active ? 'ring-2 ring-lime/70' : '')}><div className="flex items-start gap-2"><span className={'mt-1.5 size-2 rounded-full ' + (priority === 'coral' ? 'bg-coral' : priority === 'amber' ? 'bg-amber' : 'bg-lime')} />{complete ? <Check size={15} className="mt-0.5 text-lime-hover" /> : null}<p className={'text-sm font-semibold leading-5 ' + (complete ? 'text-muted line-through' : 'text-ink')}>{title}</p></div><div className="mt-4 flex items-center justify-between gap-2"><Badge variant="outline">{tag}</Badge><div className="flex items-center gap-2"><Avatar name={assignee} tone={assignee === 'Alyssa Lee' ? 'lime' : assignee === 'Conway Reed' ? 'coral' : 'amber'} className="size-7" /><Badge variant={due === 'Today' ? 'amber' : 'default'}>{due}</Badge></div></div></Card>;
}
export default function DesignSystemPage() {
  return <TooltipProvider><ToastProvider><Showcase /></ToastProvider></TooltipProvider>;
}
