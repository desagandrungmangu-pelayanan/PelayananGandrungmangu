'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { EASE_OUT_EXPO, VIEWPORT_ONCE } from './motion-variants';
import { cn } from '@/lib/utils';

interface CardSilhouetteOverlayProps {
  pattern?: 'village' | 'waves' | 'geometric';
  className?: string;
}

/**
 * Lapisan siluet dekoratif & elemen pendukung (siluet pedesaan, kurva ombak topografi,
 * grid titik halus, dan pendaran cyan) khusus untuk kartu-kartu berwarna agar tampil mewah & berdimensi.
 */
export function CardSilhouetteOverlay({
  pattern = 'village',
  className,
}: CardSilhouetteOverlayProps) {
  return (
    <div
      className={cn('pointer-events-none absolute inset-0 overflow-hidden select-none', className)}
      aria-hidden="true"
    >
      {/* Ambient Cyan/Sky Glow Orbs */}
      <div className="absolute -top-20 -right-20 w-72 h-72 rounded-full bg-cyan-300/20 blur-3xl" />
      <div className="absolute -bottom-24 -left-16 w-64 h-64 rounded-full bg-cyan-200/10 blur-3xl" />

      {/* Micro Dot Matrix Pattern */}
      <div
        className="absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage: 'radial-gradient(rgba(255,255,255,0.85) 1px, transparent 1px)',
          backgroundSize: '24px 24px',
        }}
      />

      {/* Siluet Pohon Kelapa khas Pedesaan via CSS Background (0 extra <img> DOM nodes) */}
      <div
        className="absolute right-0 bottom-0 w-44 h-48 sm:w-64 sm:h-72 lg:w-80 lg:h-80 opacity-[0.16] mix-blend-screen bg-no-repeat bg-right-bottom bg-contain"
        style={{
          backgroundImage: "url('/images/gandrungmangu-palm-silhouette.webp')",
          maskImage: 'linear-gradient(to top, rgba(0,0,0,1) 70%, rgba(0,0,0,0.75) 92%, rgba(0,0,0,0) 100%)',
          WebkitMaskImage: 'linear-gradient(to top, rgba(0,0,0,1) 70%, rgba(0,0,0,0.75) 92%, rgba(0,0,0,0) 100%)',
        }}
      />

      {pattern === 'village' && (
        <>
          {/* Cincin geometris tipis di sudut kanan atas */}
          <svg
            viewBox="0 0 240 240"
            fill="none"
            aria-hidden="true"
            className="absolute -top-12 -right-12 w-56 h-56 text-white/[0.08]"
          >
            <circle cx="120" cy="120" r="96" stroke="currentColor" strokeWidth="1.2" strokeDasharray="6 6" />
            <circle cx="120" cy="120" r="64" stroke="currentColor" strokeWidth="1" />
          </svg>
        </>
      )}

      {pattern === 'waves' && (
        <svg
          viewBox="0 0 1200 320"
          fill="none"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="absolute bottom-0 inset-x-0 w-full h-40 sm:h-52 text-white/[0.09]"
        >
          <path
            d="M0,192 C220,120 420,260 660,180 C880,105 1040,150 1200,110 L1200,320 L0,320 Z"
            fill="currentColor"
          />
          <path
            d="M0,240 C280,170 520,290 780,210 C980,150 1100,200 1200,180 L1200,320 L0,320 Z"
            fill="currentColor"
            fillOpacity="0.65"
          />
          <path
            d="M0,145 C260,85 480,220 740,140 C940,78 1090,125 1200,90"
            stroke="currentColor"
            strokeWidth="1.5"
            strokeOpacity="0.8"
          />
        </svg>
      )}

      {pattern === 'geometric' && (
        <svg
          viewBox="0 0 600 300"
          fill="none"
          preserveAspectRatio="none"
          aria-hidden="true"
          className="absolute inset-0 w-full h-full text-white/[0.07]"
        >
          <path d="M380 0 L600 0 L600 300 L260 300 Z" fill="currentColor" />
          <circle cx="520" cy="70" r="85" stroke="currentColor" strokeWidth="1.5" strokeOpacity="0.9" />
          <circle cx="520" cy="70" r="52" stroke="currentColor" strokeWidth="1" strokeDasharray="4 5" strokeOpacity="0.9" />
          <path d="M0 245 Q180 190 360 255 T600 225" stroke="currentColor" strokeWidth="1.5" strokeOpacity="0.8" />
        </svg>
      )}
    </div>
  );
}

interface PresentationSheetProps {
  id?: string;
  sectionNumber: string;
  deckLabel: string;
  variant?: 'light' | 'ocean';
  silhouette?: 'village' | 'waves' | 'geometric';
  className?: string;
  innerClassName?: string;
  children: React.ReactNode;
  noPadding?: boolean;
}

/**
 * Container Civic Editorial Modern:
 * - Varian 'light': permukaan putih bersih dengan hairline border halus (tanpa deck chrome berulang)
 * - Varian 'ocean': kontras dalam Ocean Navy (#061E2B -> #0A4D60) untuk memecah ritme visual antar bagian
 */
export function PresentationSheet({
  id,
  variant = 'light',
  silhouette = 'village',
  className,
  innerClassName,
  children,
  noPadding = false,
}: PresentationSheetProps) {
  const isOcean = variant === 'ocean';

  return (
    <section
      id={id}
      className={cn(
        'relative mx-auto max-w-7xl px-3 sm:px-5 lg:px-8 py-4 sm:py-6 scroll-mt-20 sm:scroll-mt-24 snap-section',
        className
      )}
    >
      <motion.div
        initial={false}
        whileInView={{ opacity: 1 }}
        viewport={VIEWPORT_ONCE}
        transition={{ duration: 0.4, ease: EASE_OUT_EXPO }}
        className={cn(
          'relative overflow-hidden rounded-2xl sm:rounded-3xl transition-colors duration-300',
          isOcean
            ? 'bg-gradient-to-br from-[#111211] via-[#181918] to-[#0B0C0B] text-white border border-white/[0.09] shadow-[0_24px_54px_-18px_rgba(11,12,11,0.55)]'
            : 'bg-white dark:bg-[#161716] text-[#141514] dark:text-[#F2F2EE] border border-black/[0.08] dark:border-white/[0.09] shadow-[0_12px_36px_-18px_rgba(17,18,17,0.12)]',
          !noPadding && 'p-5 sm:p-8 lg:p-11',
          innerClassName
        )}
      >
        {isOcean && <CardSilhouetteOverlay pattern={silhouette} />}
        <div className="relative z-10">{children}</div>
      </motion.div>
    </section>
  );
}
