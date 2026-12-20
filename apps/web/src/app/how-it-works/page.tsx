import Link from 'next/link';
import { ArrowRight, BarChart3, Bell, Check, CheckCircle2, FolderKanban, MessageCircle, Users, Workflow } from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui';
import { MarketingCTA, MarketingFooter, MarketingNav } from '@/components/marketing';

const steps = [
  { number: '01', icon: Users, title: 'Bring your people together', text: 'Create a workspace, invite teammates, set roles, and group people into teams around the work they share.' },
  { number: '02', icon: FolderKanban, title: 'Give each initiative a home', text: 'Create projects, assign a team, and make the goal clear with a short description everyone can find.' },
  { number: '03', icon: CheckCircle2, title: 'Turn plans into next steps', text: 'Add tasks and subtasks, then set status, priority, owner, and due dates. Use list or board view to see what moves next.' },
  { number: '04', icon: MessageCircle, title: 'Keep conversations close', text: 'Comment on tasks, mention teammates, or start a private message. Updates and unread counts stay in your inbox.' },
  { number: '05', icon: BarChart3, title: 'Learn from progress', text: 'Review project and workspace analytics, overdue work, cycle time, workload, and completed tasks.' },
];

const capabilities = [
  ['Workspaces and access', 'Create multiple workspaces, manage membership and roles, invite people with expiring links, and leave a workspace when you need to.', Users],
  ['Projects and teams', 'Create and edit projects, assign projects to teams, and keep the right teammates connected to each effort.', FolderKanban],
  ['Tasks and planning', 'Organize work with status, priority, assignees, due dates, subtasks, search, and keyboard-friendly board controls.', CheckCircle2],
  ['Live collaboration', 'See project presence and task updates as teammates work. Descriptions sync collaboratively and reconnect after interruptions.', Workflow],
  ['Inbox and notifications', 'Use direct messages and a shared updates feed for assignments, mentions, replies, and other work events.', Bell],
  ['Analytics and settings', 'Track completion, cycle time, workload, and overdue items. Adjust your account and workspace settings in one place.', BarChart3],
] as const;

export default function HowItWorksPage() {
  return <div className="min-h-screen bg-cream"><MarketingNav/><main>
    <section className="px-5 pb-16 pt-16 sm:px-8 sm:pb-20 sm:pt-24"><div className="mx-auto max-w-4xl text-center"><Badge variant="outline"><Workflow size={14} className="text-coral"/>From first workspace to finished work</Badge><h1 className="mt-6 font-display text-4xl font-extrabold leading-[1.06] tracking-[-.055em] sm:text-6xl">A clear path from <span className="text-coral">plan to progress.</span></h1><p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-muted sm:text-lg">ORBIT gives people, projects, tasks, and conversations one shared place to move work forward.</p><Link href="/signup" className="mt-7 inline-flex"><Button size="lg">Create your workspace <ArrowRight size={16}/></Button></Link></div></section>
    <section className="px-5 pb-20 sm:px-8"><div className="mx-auto max-w-5xl"><h2 className="font-display text-2xl font-extrabold sm:text-3xl">How the workflow fits together</h2><p className="mt-2 text-sm text-muted">Start small; add structure when your team needs it.</p><div className="mt-7 grid gap-4 md:grid-cols-2">{steps.map(({ number, icon: Icon, title, text })=><Card key={number} className="border-transparent p-5 sm:p-6"><div className="flex items-start gap-4"><span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-lime/25"><Icon size={20}/></span><div><p className="text-xs font-bold tracking-widest text-coral">STEP {number}</p><h3 className="mt-1 font-display text-lg font-bold">{title}</h3><p className="mt-2 text-sm leading-6 text-muted">{text}</p></div></div></Card>)}</div></div></section>
    <section className="bg-paper px-5 py-16 sm:px-8 sm:py-20"><div className="mx-auto max-w-6xl"><Badge variant="outline">What you can do in ORBIT</Badge><h2 className="mt-4 font-display text-3xl font-extrabold tracking-tight sm:text-4xl">Everything around the work, connected.</h2><div className="mt-7 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">{capabilities.map(([title, text, Icon])=><Card key={title} className="p-5"><Icon size={20} className="text-coral"/><h3 className="mt-4 font-display text-lg font-bold">{title}</h3><p className="mt-2 text-sm leading-6 text-muted">{text}</p></Card>)}</div></div></section>
    <section className="px-5 py-16 sm:px-8 sm:py-20"><div className="mx-auto grid max-w-5xl gap-8 rounded-card bg-ink p-6 text-white sm:p-10 md:grid-cols-[1fr_auto] md:items-center dark:bg-[#1e1c17]"><div><p className="text-xs font-bold uppercase tracking-widest text-lime">A thoughtful default</p><h2 className="mt-3 font-display text-3xl font-extrabold">Start with the essentials.</h2><p className="mt-3 max-w-2xl text-sm leading-6 text-white/70">Create a workspace, add a project, invite your team, and capture the next task. The rest of the workflow grows from there.</p><ul className="mt-5 space-y-2 text-sm text-white/85"><li className="flex items-center gap-2"><Check size={15} className="text-lime"/>Free plan preview with no payment setup</li><li className="flex items-center gap-2"><Check size={15} className="text-lime"/>Role-based access for workspace members</li><li className="flex items-center gap-2"><Check size={15} className="text-lime"/>Realtime presence and collaboration</li></ul></div><Link href="/signup"><Button variant="lime">Get started <ArrowRight size={15}/></Button></Link></div></section>
    </main><MarketingCTA/><MarketingFooter/></div>;
}
