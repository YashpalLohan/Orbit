'use client';

import { useEffect, useRef } from 'react';
import { gsap } from 'gsap';

export function BrandMark({ className = 'size-9' }: { className?: string }) {
  const markRef = useRef<SVGSVGElement>(null);

  useEffect(() => {
    const mark = markRef.current;
    if (!mark || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const reveal = mark.querySelector<SVGGElement>('[data-logo-reveal]');
    const orbit = mark.querySelector<SVGEllipseElement>('[data-logo-orbit]');
    const planets = mark.querySelectorAll<SVGCircleElement>('[data-logo-planet]');
    if (!reveal || !orbit || planets.length === 0) return;

    const context = gsap.context(() => {
      gsap.set(reveal, { clipPath: 'inset(0 100% 0 0)' });
      gsap.set(orbit, { strokeDasharray: 120, strokeDashoffset: 120 });
      gsap.set(planets, { scale: 0, transformOrigin: 'center center' });

      const timeline = gsap.timeline({ delay: 0.08 });
      timeline.to(reveal, {
        clipPath: 'inset(0 0% 0 0)',
        duration: 0.65,
        ease: 'power3.inOut',
      });
      timeline.to(orbit, { strokeDashoffset: 0, duration: 0.48, ease: 'power2.out' }, '-=0.32');
      timeline.to(planets, { scale: 1, duration: 0.28, stagger: 0.07, ease: 'back.out(2.5)' }, '-=0.2');
    }, mark);

    return () => context.revert();
  }, []);

  return (
    <svg ref={markRef} aria-hidden="true" viewBox="0 0 64 64" fill="none" className={className}>
      <g data-logo-reveal>
        <rect width="64" height="64" rx="18" fill="#111111" />
        <ellipse data-logo-orbit cx="32" cy="32" rx="21" ry="10" transform="rotate(-38 32 32)" stroke="#F8F5EE" strokeWidth="3" />
        <circle data-logo-planet cx="32" cy="32" r="6" fill="#A4D61F" />
        <circle data-logo-planet cx="48.2" cy="17.7" r="4.5" fill="#F2674A" stroke="#111111" strokeWidth="2" />
      </g>
    </svg>
  );
}
