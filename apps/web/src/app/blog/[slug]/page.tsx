import type { Metadata } from 'next';
import Link from 'next/link';
import { notFound } from 'next/navigation';
import { ArrowLeft, ArrowRight, Clock3 } from 'lucide-react';
import { Avatar, Badge, Button, Card } from '@/components/ui';
import { MarketingCTA, MarketingFooter, MarketingNav } from '@/components/marketing';
import { blogPosts } from '@/content/blog';

export function generateStaticParams() {
  return blogPosts.map(({ slug }) => ({ slug }));
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const post = blogPosts.find((item) => item.slug === slug);
  return post ? { title: `${post.title} · TeamFlow`, description: post.excerpt } : {};
}

export default async function ArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const post = blogPosts.find((item) => item.slug === slug);
  if (!post) notFound();
  const Content = post.Content;
  return <div className="min-h-screen bg-cream"><MarketingNav /><main>
    <article className="px-5 pb-16 pt-12 sm:px-8 sm:pt-20"><div className="mx-auto max-w-3xl"><Link href="/blog" className="inline-flex items-center gap-2 text-sm font-semibold text-muted hover:text-ink"><ArrowLeft size={15} />All notes</Link><div className="mt-7"><Badge variant="outline">{post.category}</Badge><h1 className="mt-4 font-display text-4xl font-extrabold leading-[1.08] tracking-[-.05em] sm:text-6xl">{post.title}</h1><p className="mt-5 text-lg leading-8 text-muted">{post.excerpt}</p><div className="mt-6 flex items-center gap-3 border-y border-line py-4"><Avatar name="TeamFlow Editorial" tone="coral" /><div><p className="text-sm font-bold">The TeamFlow team</p><p className="flex items-center gap-1.5 text-xs text-muted">{new Date(post.date + 'T12:00:00').toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })}<span>·</span><Clock3 size={12} />{post.readTime}</p></div></div></div><Card className="mt-8 overflow-hidden border-0 bg-paper p-6 shadow-none sm:p-10"><div className="prose-teamflow"><Content /></div></Card><div className="mt-8 flex flex-col justify-between gap-4 rounded-2xl bg-lime/20 p-5 sm:flex-row sm:items-center sm:p-6"><div><p className="font-display font-bold">Make a little more room for good work.</p><p className="mt-1 text-sm text-muted">See how TeamFlow brings your team together.</p></div><Link href="/signup"><Button size="sm">Get started <ArrowRight size={14} /></Button></Link></div></div></article>
    <MarketingCTA /></main><MarketingFooter /></div>;
}
