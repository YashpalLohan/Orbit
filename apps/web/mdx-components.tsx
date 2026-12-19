import type { MDXComponents } from 'mdx/types';

export function useMDXComponents(components: MDXComponents): MDXComponents {
  return {
    h1: (props) => <h1 className="font-display text-4xl font-extrabold tracking-tight" {...props} />,
    h2: (props) => <h2 className="mt-10 font-display text-2xl font-bold tracking-tight" {...props} />,
    p: (props) => <p className="mt-5 text-base leading-8 text-body" {...props} />,
    ul: (props) => <ul className="mt-5 list-disc space-y-2 pl-6 text-base leading-7 text-body" {...props} />,
    ...components,
  };
}
