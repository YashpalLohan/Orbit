import type { Metadata } from 'next';
import Link from 'next/link';
import {
  ArrowRight,
  BarChart3,
  Bell,
  Check,
  CheckCircle2,
  FolderKanban,
  ListChecks,
  MessageCircle,
  MessagesSquare,
  Settings2,
  Users,
  Workflow,
} from 'lucide-react';
import { Badge, Button, Card } from '@/components/ui';
import { MarketingFooter, MarketingNav } from '@/components/marketing';

export const metadata: Metadata = {
  title: 'How ORBIT works',
  description:
    'See how ORBIT brings workspaces, teams, projects, tasks, conversations, and progress insights into one clear workflow.',
};

const steps = [
  {
    number: '01',
    icon: Users,
    title: 'Set up a workspace',
    text: 'Create a shared home for your organization, invite teammates, choose roles, and group people into teams.',
    detail: 'Workspace membership controls who can access the work. Invite links can be shared with the right people.',
  },
  {
    number: '02',
    icon: FolderKanban,
    title: 'Create a project and assign a team',
    text: 'Give an initiative a name and goal, then connect the team responsible for moving it forward.',
    detail: 'Projects keep their task list, team, and progress together so everyone has the same context.',
  },
  {
    number: '03',
    icon: ListChecks,
    title: 'Break the plan into tasks',
    text: 'Add tasks and subtasks. Set an owner, priority, status, and due date, then work in list or board view.',
    detail: 'Search and status filters help people focus on the work that needs attention now.',
  },
  {
    number: '04',
    icon: MessagesSquare,
    title: 'Keep everyone in sync',
    text: 'Discuss work in task comments, message a teammate privately, and follow mentions and assignments in Inbox.',
    detail: 'Live collaboration keeps shared project activity current while teammates work.',
  },
  {
    number: '05',
    icon: BarChart3,
    title: 'Review progress and adjust',
    text: 'Use project and workspace analytics to review completed and overdue work, cycle time, and workload.',
    detail: 'Use what you learn to rebalance tasks, update priorities, and plan the next step together.',
  },
];

const capabilities = [
  {
    icon: Users,
    title: 'Workspaces and people',
    text: 'Manage workspace members, roles, invitations, and teams from a shared home for your work.',
  },
  {
    icon: FolderKanban,
    title: 'Projects and team ownership',
    text: 'Create and maintain projects, assign teams, and keep project goals and work connected.',
  },
  {
    icon: CheckCircle2,
    title: 'Tasks and subtasks',
    text: 'Capture next steps, assign owners, set priority and due dates, and track status in list or board view.',
  },
  {
    icon: MessageCircle,
    title: 'Comments with context',
    text: 'Keep decisions and feedback alongside the task they relate to, with teammate mentions when needed.',
  },
  {
    icon: Bell,
    title: 'Inbox and notifications',
    text: 'See work updates and unread activity, filter updates by category, and send private direct messages.',
  },
  {
    icon: Workflow,
    title: 'Live collaboration',
    text: 'Follow project presence and shared changes as work moves, with collaborative project descriptions.',
  },
  {
    icon: BarChart3,
    title: 'Analytics',
    text: 'Understand completions, overdue tasks, workload, and cycle time at project and workspace level.',
  },
  {
    icon: Settings2,
    title: 'Account and workspace settings',
    text: 'Adjust your account preferences and manage workspace details, members, teams, and access.',
  },
];

const flow = [
  ['People', 'Workspace + teams'],
  ['Plan', 'Projects + goals'],
  ['Do', 'Tasks + ownership'],
  ['Connect', 'Inbox + comments'],
  ['Improve', 'Analytics + next steps'],
];

export default function HowItWorksPage() {
  return (
    <div className="min-h-screen bg-cream">
      <MarketingNav />
      <main>
        <section className="px-5 pb-14 pt-16 sm:px-8 sm:pb-20 sm:pt-24">
          <div className="mx-auto max-w-4xl text-center">
            <Badge variant="outline">
              <Workflow size={14} className="text-coral" />
              The complete ORBIT workflow
            </Badge>
            <h1 className="mt-6 font-display text-4xl font-extrabold leading-[1.06] tracking-[-.055em] sm:text-6xl">
              From a shared plan to <span className="text-coral">work shipped.</span>
            </h1>
            <p className="mx-auto mt-5 max-w-2xl text-base leading-7 text-muted sm:text-lg">
              ORBIT connects the people, projects, tasks, conversations, and progress signals your team needs to move work forward.
            </p>
            <div className="mt-7 flex flex-col justify-center gap-3 sm:flex-row">
              <Link href="/signup">
                <Button size="lg" className="w-full sm:w-auto">
                  Create your workspace <ArrowRight size={16} />
                </Button>
              </Link>
              <Link href="/features">
                <Button variant="secondary" size="lg" className="w-full sm:w-auto">
                  Explore features
                </Button>
              </Link>
            </div>
          </div>
        </section>

        <section aria-label="ORBIT workflow overview" className="px-5 pb-16 sm:px-8 sm:pb-20">
          <div className="mx-auto grid max-w-6xl gap-3 sm:grid-cols-2 lg:grid-cols-5">
            {flow.map(([title, subtitle], index) => (
              <Card key={title} className="relative border-transparent p-4 sm:p-5">
                <p className="text-[11px] font-bold uppercase tracking-[.14em] text-coral">0{index + 1}</p>
                <h2 className="mt-2 font-display text-lg font-bold">{title}</h2>
                <p className="mt-1 text-xs leading-5 text-muted">{subtitle}</p>
                {index < flow.length - 1 ? (
                  <ArrowRight aria-hidden="true" size={15} className="absolute right-3 top-1/2 hidden -translate-y-1/2 text-muted lg:block" />
                ) : null}
              </Card>
            ))}
          </div>
        </section>

        <section className="px-5 pb-20 sm:px-8">
          <div className="mx-auto max-w-5xl">
            <p className="text-xs font-bold uppercase tracking-[.14em] text-coral">A practical walkthrough</p>
            <h2 className="mt-3 font-display text-3xl font-extrabold tracking-[-.04em] sm:text-4xl">How a team moves through ORBIT</h2>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-muted sm:text-base">
              Start with the shared space, then add only the structure your work needs. Each step carries context into the next.
            </p>
            <div className="mt-8 grid gap-4 md:grid-cols-2">
              {steps.map(({ number, icon: Icon, title, text, detail }) => (
                <Card key={number} className="border-transparent p-5 sm:p-6">
                  <div className="flex items-start gap-4">
                    <span className="flex size-11 shrink-0 items-center justify-center rounded-2xl bg-lime/25 text-ink">
                      <Icon size={20} />
                    </span>
                    <div>
                      <p className="text-xs font-bold tracking-widest text-coral">STEP {number}</p>
                      <h3 className="mt-1 font-display text-lg font-bold">{title}</h3>
                      <p className="mt-2 text-sm leading-6 text-muted">{text}</p>
                      <p className="mt-3 border-t border-line pt-3 text-xs leading-5 text-body">{detail}</p>
                    </div>
                  </div>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section id="features" className="scroll-mt-20 bg-paper px-5 py-16 sm:px-8 sm:py-20">
          <div className="mx-auto max-w-6xl">
            <Badge variant="outline">One connected workspace</Badge>
            <h2 className="mt-4 max-w-3xl font-display text-3xl font-extrabold tracking-[-.04em] sm:text-4xl">
              The tools for planning, doing, and learning from the work.
            </h2>
            <p className="mt-3 max-w-2xl text-sm leading-6 text-muted sm:text-base">
              Each part of ORBIT has a clear job, and each part connects back to the same projects and teammates.
            </p>
            <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {capabilities.map(({ icon: Icon, title, text }) => (
                <Card key={title} className="p-5">
                  <span className="flex size-10 items-center justify-center rounded-xl bg-coral/10 text-coral">
                    <Icon size={19} />
                  </span>
                  <h3 className="mt-4 font-display text-base font-bold">{title}</h3>
                  <p className="mt-2 text-sm leading-6 text-muted">{text}</p>
                </Card>
              ))}
            </div>
          </div>
        </section>

        <section className="px-5 py-16 sm:px-8 sm:py-20">
          <div className="mx-auto grid max-w-5xl gap-8 rounded-card bg-ink p-6 text-white sm:p-10 md:grid-cols-[1fr_auto] md:items-center dark:bg-[#1e1c17]">
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-lime">A simple place to begin</p>
              <h2 className="mt-3 font-display text-3xl font-extrabold">Start with one project.</h2>
              <p className="mt-3 max-w-2xl text-sm leading-6 text-white/70">
                Create a workspace, bring in the people doing the work, make a project, and write down the next few tasks. Your team can add conversations and review progress as the project grows.
              </p>
              <ul className="mt-5 space-y-2 text-sm text-white/85">
                <li className="flex items-center gap-2"><Check size={15} className="text-lime" />People and work organized by workspace</li>
                <li className="flex items-center gap-2"><Check size={15} className="text-lime" />Clear task ownership and progress</li>
                <li className="flex items-center gap-2"><Check size={15} className="text-lime" />Conversations and updates close to the work</li>
              </ul>
            </div>
            <Link href="/signup">
              <Button variant="lime" className="w-full sm:w-auto">
                Get started <ArrowRight size={15} />
              </Button>
            </Link>
          </div>
        </section>
      </main>
      <MarketingFooter />
    </div>
  );
}
