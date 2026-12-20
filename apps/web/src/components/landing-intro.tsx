'use client';

import { useEffect, useRef, useState } from 'react';
import { gsap } from 'gsap';
import { BrandMark } from '@/components/brand-mark';

export function LandingIntro() {
  const [visible, setVisible] = useState(true);
  const overlayRef = useRef<HTMLDivElement>(null);
  const logoRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const overlay = overlayRef.current;
    const logo = logoRef.current;
    if (!overlay || !logo) return;

    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
      setVisible(false);
      return;
    }

    const context = gsap.context(() => {
      gsap.set(logo, { autoAlpha: 0, scale: 0.86, rotate: -4 });

      gsap.timeline({ defaults: { ease: 'power3.out' } })
        .to(logo, { autoAlpha: 1, scale: 1, rotate: 0, duration: 0.48, ease: 'power2.out' })
        .to(logo, { autoAlpha: 0, scale: 1.08, duration: 0.46, ease: 'power2.inOut' }, '+=0.22')
        .to(overlay, { autoAlpha: 0, duration: 0.52, ease: 'power1.out' }, '<')
        .call(() => setVisible(false));
    }, overlay);

    return () => context.revert();
  }, []);

  if (!visible) return null;

  return (
    <div
      ref={overlayRef}
      aria-hidden="true"
      className="pointer-events-none fixed inset-0 z-[100] grid place-items-center bg-cream text-ink"
    >
      <div ref={logoRef} className="flex items-center justify-center">
        <BrandMark className="size-16 sm:size-20" />
      </div>
    </div>
  );
}
