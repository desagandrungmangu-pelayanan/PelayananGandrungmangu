'use client';

import React, { useEffect, useRef, useState } from 'react';
import { motion, useInView, useReducedMotion } from 'framer-motion';
import { cn } from '@/lib/utils';

export const EASE_VILLAGE: [number, number, number, number] = [0.22, 1, 0.36, 1];
export const VIEWPORT_SMOOTH = { once: true, amount: 0.12 } as const;

/**
 * Ornamen kontur topografi sawah & garis organik desa (GPU-only, sangat ringan, zero layout shift).
 * Dipakai untuk mempercantik kartu gelap, kartu Warm Sand, maupun kartu Alabaster/Stone.
 */
export function VillageContourOrnament({
  variant = 'dark',
  pattern = 'contour',
  className,
}: {
  variant?: 'dark' | 'light' | 'sand' | 'sage';
  pattern?: 'contour' | 'rings' | 'terrace';
  className?: string;
}) {
  const strokeColor =
    variant === 'light'
      ? 'text-[#141514]/[0.07]'
      : variant === 'sand'
        ? 'text-white/[0.16]'
        : variant === 'sage'
          ? 'text-[#E5CFC0]/[0.16]'
          : 'text-[#B09582]/[0.14]';

  const glowBg =
    variant === 'light'
      ? 'bg-[#B09582]/[0.09]'
      : variant === 'sage'
        ? 'bg-[#6FA082]/20'
        : 'bg-[#B09582]/18';

  return (
    <div
      aria-hidden="true"
      className={cn(
        'pointer-events-none absolute inset-0 overflow-hidden select-none rounded-[inherit]',
        className
      )}
    >
      {/* Subtle warm ambient corner glow */}
      <div
        className={cn(
          'absolute -top-16 -right-16 h-48 w-48 rounded-full blur-3xl transition-transform duration-700 group-hover:scale-125',
          glowBg
        )}
      />

      {pattern === 'contour' && (
        <svg
          viewBox="0 0 420 220"
          fill="none"
          preserveAspectRatio="none"
          className={cn(
            'absolute -bottom-4 -right-6 w-[78%] h-[78%] transition-transform duration-700 ease-out group-hover:translate-x-1 group-hover:-translate-y-1',
            strokeColor
          )}
        >
          <path
            d="M24 210C96 150 156 172 224 128C292 84 338 42 418 18"
            stroke="currentColor"
            strokeWidth="1.25"
          />
          <path
            d="M54 218C128 164 186 184 252 142C318 100 356 66 420 46"
            stroke="currentColor"
            strokeWidth="1.15"
            strokeDasharray="5 6"
          />
          <path
            d="M96 220C162 178 220 194 282 158C344 122 374 96 420 80"
            stroke="currentColor"
            strokeWidth="1"
          />
        </svg>
      )}

      {pattern === 'rings' && (
        <svg
          viewBox="0 0 240 240"
          fill="none"
          className={cn(
            'absolute -bottom-10 -right-10 w-52 h-52 transition-transform duration-700 ease-out group-hover:rotate-6 group-hover:scale-105',
            strokeColor
          )}
        >
          <circle cx="120" cy="120" r="42" stroke="currentColor" strokeWidth="1.2" />
          <circle cx="120" cy="120" r="74" stroke="currentColor" strokeWidth="1.1" strokeDasharray="4 6" />
          <circle cx="120" cy="120" r="106" stroke="currentColor" strokeWidth="1" />
        </svg>
      )}

      {pattern === 'terrace' && (
        <svg
          viewBox="0 0 500 180"
          fill="none"
          preserveAspectRatio="none"
          className={cn(
            'absolute bottom-0 inset-x-0 w-full h-28 transition-transform duration-700 ease-out group-hover:translate-y-0.5',
            strokeColor
          )}
        >
          <path
            d="M0 120C95 92 175 138 275 104C365 74 435 92 500 68L500 180L0 180Z"
            fill="currentColor"
            fillOpacity="0.45"
          />
          <path
            d="M0 144C110 116 205 156 310 124C395 98 450 114 500 96"
            stroke="currentColor"
            strokeWidth="1.2"
          />
        </svg>
      )}
    </div>
  );
}

/**
 * KineticHeading:
 * Koreografi judul & subjudul bergaya editorial modern:
 * 1) Eyebrow mono badge muncul dengan spring halus
 * 2) Judul utama (baris 1 & 2) naik mulus dari balik mask (masked slide-up)
 * 3) Garis aksen dua warna (Warm Sand + Paddy Sage) menggambar dari kiri ke kanan
 * 4) Subjudul menyusul lembut
 */
export function KineticHeading({
  eyebrow,
  titleTop,
  titleBottom,
  subtitle,
  tone = 'dark',
  align = 'left',
  className,
}: {
  eyebrow?: string;
  titleTop: string;
  titleBottom?: string;
  subtitle?: string;
  tone?: 'dark' | 'light';
  align?: 'left' | 'center';
  className?: string;
}) {
  const prefersReduced = useReducedMotion();
  const isDark = tone === 'dark';

  return (
    <motion.div
      initial={prefersReduced ? false : 'hidden'}
      whileInView="visible"
      viewport={VIEWPORT_SMOOTH}
      variants={{
        hidden: {},
        visible: {
          transition: { staggerChildren: 0.08, delayChildren: 0.02 },
        },
      }}
      className={cn(
        'space-y-3',
        align === 'center' && 'text-center flex flex-col items-center',
        className
      )}
    >
      {eyebrow && (
        <motion.div
          variants={{
            hidden: { opacity: 0, y: 10 },
            visible: { opacity: 1, y: 0, transition: { duration: 0.45, ease: EASE_VILLAGE } },
          }}
          className={cn(
            'inline-flex items-center gap-2 px-3 py-1 rounded-full border text-[10.5px] font-mono uppercase tracking-[0.18em]',
            isDark
              ? 'bg-white/[0.05] border-white/10 text-[#E5CFC0]'
              : 'bg-[#141514]/[0.04] border-[#141514]/10 text-[#3F624D]'
          )}
        >
          <span className="h-1.5 w-1.5 rounded-full bg-[#3F624D]" />
          <span>{eyebrow}</span>
        </motion.div>
      )}

      <div className="space-y-0.5">
        <div className="overflow-hidden">
          <motion.h2
            variants={{
              hidden: { opacity: 0, y: '85%' },
              visible: {
                opacity: 1,
                y: '0%',
                transition: { duration: 0.65, ease: EASE_VILLAGE },
              },
            }}
            className={cn(
              'font-sans font-black uppercase text-2xl sm:text-4xl lg:text-[42px] leading-[1.03] tracking-[-0.02em]',
              isDark ? 'text-white' : 'text-[#141514]'
            )}
          >
            {titleTop}
          </motion.h2>
        </div>

        {titleBottom && (
          <div className="overflow-hidden">
            <motion.p
              variants={{
                hidden: { opacity: 0, y: '85%' },
                visible: {
                  opacity: 1,
                  y: '0%',
                  transition: { duration: 0.68, ease: EASE_VILLAGE },
                },
              }}
              className={cn(
                'font-display italic font-medium text-xl sm:text-3xl lg:text-[34px] leading-[1.12] tracking-[-0.01em] px-1.5',
                isDark ? 'text-[#E5CFC0]' : 'text-[#3F624D]'
              )}
            >
              {titleBottom}
            </motion.p>
          </div>
        )}
      </div>

      {/* Organic Accent Drawing Line */}
      <motion.div
        variants={{
          hidden: { scaleX: 0, opacity: 0 },
          visible: {
            scaleX: 1,
            opacity: 1,
            transition: { duration: 0.65, ease: EASE_VILLAGE },
          },
        }}
        style={{ originX: align === 'center' ? 0.5 : 0 }}
        className="flex items-center gap-1.5 pt-0.5"
      >
        <span className="h-[2.5px] w-12 rounded-full bg-[#B09582]" />
        <span className="h-[2.5px] w-5 rounded-full bg-[#3F624D]" />
      </motion.div>

      {subtitle && (
        <motion.p
          variants={{
            hidden: { opacity: 0, y: 10 },
            visible: { opacity: 1, y: 0, transition: { duration: 0.55, ease: EASE_VILLAGE } },
          }}
          className={cn(
            'text-xs sm:text-sm leading-relaxed max-w-2xl',
            isDark ? 'text-[#A5A6A0]' : 'text-[#5C5D58]'
          )}
        >
          {subtitle}
        </motion.p>
      )}
    </motion.div>
  );
}

/**
 * VillageMotionCard:
 * Kartu interaktif dengan staggered entrance, hover lift halus, dan ornamen kedesaan opsional.
 */
export function VillageMotionCard({
  children,
  delay = 0,
  ornament,
  ornamentPattern = 'contour',
  className,
}: {
  children: React.ReactNode;
  delay?: number;
  ornament?: 'dark' | 'light' | 'sand' | 'sage' | false;
  ornamentPattern?: 'contour' | 'rings' | 'terrace';
  className?: string;
}) {
  const prefersReduced = useReducedMotion();

  return (
    <motion.div
      initial={prefersReduced ? false : { opacity: 0, y: 20 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={VIEWPORT_SMOOTH}
      transition={{ duration: 0.58, delay, ease: EASE_VILLAGE }}
      whileHover={prefersReduced ? undefined : { y: -3, transition: { duration: 0.25, ease: EASE_VILLAGE } }}
      className={cn('group relative overflow-hidden', className)}
    >
      {ornament && <VillageContourOrnament variant={ornament} pattern={ornamentPattern} />}
      <div className="relative z-10 h-full">{children}</div>
    </motion.div>
  );
}

/**
 * AnimatedStatNumber:
 * Animasi angka statistik (count-up) yang halus saat elemen masuk ke layar.
 */
export function AnimatedStatNumber({
  value,
  suffix = '',
  prefix = '',
  decimals = 0,
  className,
}: {
  value: number;
  suffix?: string;
  prefix?: string;
  decimals?: number;
  className?: string;
}) {
  const ref = useRef<HTMLSpanElement | null>(null);
  const inView = useInView(ref, { once: true, amount: 0.3 });
  const prefersReduced = useReducedMotion();
  const [display, setDisplay] = useState(prefersReduced ? value : 0);

  useEffect(() => {
    if (prefersReduced) {
      setDisplay(value);
      return;
    }
    if (!inView) return;

    const duration = 950;
    const start = performance.now();
    let rafId = 0;

    const tick = (now: number) => {
      const elapsed = now - start;
      const progress = Math.min(elapsed / duration, 1);
      // easeOutExpo
      const eased = progress === 1 ? 1 : 1 - Math.pow(2, -10 * progress);
      setDisplay(value * eased);
      if (progress < 1) {
        rafId = requestAnimationFrame(tick);
      } else {
        setDisplay(value);
      }
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [inView, value, prefersReduced]);

  const formatted =
    decimals > 0
      ? display.toLocaleString('id-ID', {
          minimumFractionDigits: decimals,
          maximumFractionDigits: decimals,
        })
      : Math.round(display).toLocaleString('id-ID');

  return (
    <span ref={ref} className={cn('tabular-nums', className)}>
      {prefix}
      {formatted}
      {suffix}
    </span>
  );
}
