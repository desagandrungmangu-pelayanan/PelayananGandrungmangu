'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';

// Kurva easing sinematik bergaya After Effects (snappy acceleration -> silky deceleration)
export const EASE_CINEMATIC: [number, number, number, number] = [0.16, 1, 0.3, 1];
export const EASE_WIPE: [number, number, number, number] = [0.76, 0, 0.24, 1];

export type SlideLayoutMode = 'center-banner' | 'text-left' | 'text-right';

export interface StripSpec {
  left: number;   // % terhadap lebar kontainer kolase
  width: number;  // % terhadap lebar kontainer kolase
  top: number;    // % terhadap tinggi kontainer kolase
  height: number; // % terhadap tinggi kontainer kolase
  from: 'top' | 'bottom';
  delay: number;
  frameStyle: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
  hasYellowBar?: 'left' | 'right';
  glassCap?: 'top' | 'bottom';
}

// Konfigurasi 5 strip vertikal presisi bergaya sampel motion.mp4 (Text Left / Strips Right)
// Ruang kosong atas di strip 1-2 (top: 22%-30%) & bawah strip 4-5 disiapkan khusus agar elemen HUD bebas tumpang tindih
const STRIPS_RIGHT_PRESET: StripSpec[] = [
  { left: 0, width: 17.8, top: 22, height: 64, from: 'bottom', delay: 0.06, frameStyle: 'top-left', hasYellowBar: 'left' },
  { left: 20.5, width: 17.8, top: 32, height: 62, from: 'top', delay: 0.12, frameStyle: 'bottom-right', glassCap: 'top' },
  { left: 41, width: 17.8, top: 14, height: 74, from: 'bottom', delay: 0.18, frameStyle: 'top-left' },
  { left: 61.5, width: 17.8, top: 4, height: 82, from: 'top', delay: 0.24, frameStyle: 'top-right', glassCap: 'bottom' },
  { left: 82, width: 18, top: 20, height: 62, from: 'bottom', delay: 0.3, frameStyle: 'bottom-right', hasYellowBar: 'right' },
];

// Konfigurasi 5 strip vertikal presisi bergaya sampel motion.mp4 (Strips Left / Text Right)
const STRIPS_LEFT_PRESET: StripSpec[] = [
  { left: 0, width: 18, top: 18, height: 66, from: 'top', delay: 0.06, frameStyle: 'top-left' },
  { left: 20.5, width: 17.8, top: 6, height: 78, from: 'bottom', delay: 0.12, frameStyle: 'top-right', glassCap: 'bottom' },
  { left: 41, width: 17.8, top: 24, height: 68, from: 'top', delay: 0.18, frameStyle: 'bottom-left' },
  { left: 61.5, width: 17.8, top: 10, height: 76, from: 'bottom', delay: 0.24, frameStyle: 'top-right', hasYellowBar: 'right', glassCap: 'top' },
  { left: 82, width: 18, top: 28, height: 56, from: 'top', delay: 0.3, frameStyle: 'bottom-right' },
];

// Konfigurasi 5 kolom penuh untuk mode Center Banner (Slide pembuka seperti 00:01-00:04)
const CENTER_COLUMNS = [
  { left: 0, width: 20.2, from: 'top' as const, delay: 0.04 },
  { left: 20, width: 20.2, from: 'bottom' as const, delay: 0.1 },
  { left: 40, width: 20.2, from: 'top' as const, delay: 0.16 },
  { left: 60, width: 20.2, from: 'bottom' as const, delay: 0.22 },
  { left: 80, width: 20.2, from: 'top' as const, delay: 0.28 },
];

const KEEP_UPPERCASE = new Set([
  'UMKM', 'PBB', 'PBB-P2', 'KTP', 'KK', 'RT', 'RW', 'BUMDES', 'APBD', 'APBDES', 'HD', 'ID', 'WIB', 'SKTM', 'SKU',
]);

/**
 * Mengubah judul ALL CAPS menjadi Title Case modern seperti pada sampel motion.mp4
 * ("Cinematic Slideshow", "Brand New Project") sambil menjaga akronim tetap kapital.
 */
export function toCinematicTitleCase(input: string): string {
  if (!input) return '';
  const trimmed = input.trim();
  if (/[a-z]/.test(trimmed)) return trimmed;
  return trimmed
    .split(/\s+/)
    .map((word) => {
      const clean = word.replace(/[^A-Z0-9-]/gi, '').toUpperCase();
      if (KEEP_UPPERCASE.has(clean)) return word.toUpperCase();
      if (word.length <= 1) return word.toUpperCase();
      return word.charAt(0).toUpperCase() + word.slice(1).toLowerCase();
    })
    .join(' ');
}

/**
 * 1. KineticScatterTitle
 * Animasi huruf muncul acak (After Effects Randomize Order) dengan flicker & blur snap
 * persis seperti "n a S w -> Cinematic Slideshow", "Brand N w -> Brand New Project"
 */
export function KineticScatterTitle({
  text,
  slideKey,
  align = 'left',
  size = 'side',
}: {
  text: string;
  slideKey: string | number;
  align?: 'left' | 'center' | 'right';
  size?: 'center' | 'side';
}) {
  const formatted = toCinematicTitleCase(text);
  const words = formatted.split(/\s+/).filter(Boolean);

  // Delay pseudo-acak deterministik (bebas hydration mismatch)
  const getCharDelay = (wordIdx: number, charIdx: number) => {
    const hash = ((wordIdx + 1) * 37 + (charIdx + 1) * 19) % 13;
    return 0.2 + hash * 0.034;
  };

  const getCharOffsetX = (wordIdx: number, charIdx: number) => {
    const hash = ((wordIdx + 2) * 17 + (charIdx + 3) * 13) % 5;
    return (hash - 2) * 6;
  };

  const alignClass =
    align === 'center'
      ? 'justify-center text-center'
      : align === 'right'
        ? 'justify-end text-right'
        : 'justify-start text-left';

  const sizeClass =
    size === 'center'
      ? 'text-4xl xs:text-5xl sm:text-6xl md:text-7xl lg:text-[76px] xl:text-[86px] leading-[1.02] font-extrabold tracking-[-0.03em] drop-shadow-[0_8px_32px_rgba(0,0,0,0.72)]'
      : 'text-[26px] xs:text-3xl sm:text-[42px] lg:text-[46px] xl:text-[54px] leading-[1.08]';

  return (
    <AnimatePresence mode="wait" initial={false}>
      <motion.h1
        key={`kinetic-title-${slideKey}`}
        initial="hidden"
        animate="visible"
        exit="exit"
        className={`font-hero font-bold text-white tracking-[-0.025em] drop-shadow-[0_4px_24px_rgba(3,20,30,0.5)] flex flex-wrap gap-x-[0.26em] gap-y-0.5 ${alignClass} ${sizeClass}`}
      >
        {words.map((word, wIdx) => (
          <span key={`${wIdx}-${word}`} className="inline-flex whitespace-nowrap">
            {Array.from(word).map((char, cIdx) => {
              const delay = getCharDelay(wIdx, cIdx);
              const offsetX = getCharOffsetX(wIdx, cIdx);
              return (
                <motion.span
                  key={`${wIdx}-${cIdx}`}
                  variants={{
                    hidden: {
                      opacity: 0,
                      x: offsetX,
                      filter: 'blur(7px)',
                      scale: 0.9,
                    },
                    visible: {
                      opacity: 1,
                      x: 0,
                      filter: 'blur(0px)',
                      scale: 1,
                      transition: {
                        duration: 0.4,
                        delay,
                        ease: EASE_CINEMATIC,
                      },
                    },
                    exit: {
                      opacity: 0,
                      x: -offsetX * 0.5,
                      filter: 'blur(4px)',
                      transition: {
                        duration: 0.22,
                        delay: (cIdx % 5) * 0.018,
                        ease: 'easeIn',
                      },
                    },
                  }}
                  className="inline-block will-change-transform"
                >
                  {char}
                </motion.span>
              );
            })}
          </span>
        ))}
      </motion.h1>
    </AnimatePresence>
  );
}

/**
 * 2. AnamorphicTransitionWipe
 * Transisi kaca cyan meluncur berlawanan arah + kilatan anamorphic lens flare horizontal + sapuan diagonal
 * persis seperti transisi antar-slide pada 00:05, 00:09, 00:14, 00:32, 00:41 di sampel motion.mp4
 */
export function AnamorphicTransitionWipe({
  transitionKey,
  direction = 'next',
}: {
  transitionKey: string | number;
  direction?: 'next' | 'prev';
}) {
  const dir = direction === 'next' ? 1 : -1;

  return (
    <div className="pointer-events-none absolute inset-0 z-30 overflow-hidden">
      <AnimatePresence mode="popLayout" initial={false}>
        <motion.div
          key={`wipe-burst-${transitionKey}`}
          initial={{ opacity: 1 }}
          animate={{ opacity: 0 }}
          transition={{ duration: 0.9, delay: 0.18, ease: 'easeOut' }}
          className="absolute inset-0"
        >
          {/* Sapuan diagonal kaca frosted cyan halus (seperti 00:14 & 00:37) */}
          <motion.div
            initial={{ x: `${-110 * dir}%`, skewX: -18, opacity: 0.55 }}
            animate={{ x: `${130 * dir}%`, skewX: -18, opacity: 0 }}
            transition={{ duration: 0.72, ease: EASE_WIPE }}
            className="absolute -inset-y-10 left-0 w-[38%] bg-gradient-to-r from-transparent via-cyan-200/30 to-white/20 backdrop-blur-md border-x border-white/20"
          />

          {/* Bilah kaca cyan horizontal atas */}
          <motion.div
            initial={{ x: `${-115 * dir}%`, opacity: 0.72 }}
            animate={{ x: `${125 * dir}%`, opacity: 0 }}
            transition={{ duration: 0.74, ease: EASE_WIPE }}
            className="absolute top-[14%] left-0 h-[16%] w-[62%] bg-gradient-to-r from-transparent via-cyan-300/35 to-white/25 backdrop-blur-md border-y border-white/25"
          />

          {/* Bilah kaca cyan horizontal bawah (berlawanan arah) */}
          <motion.div
            initial={{ x: `${115 * dir}%`, opacity: 0.68 }}
            animate={{ x: `${-125 * dir}%`, opacity: 0 }}
            transition={{ duration: 0.78, delay: 0.04, ease: EASE_WIPE }}
            className="absolute bottom-[18%] right-0 h-[19%] w-[56%] bg-gradient-to-l from-transparent via-sky-300/30 to-cyan-200/20 backdrop-blur-md border-y border-white/20"
          />

          {/* Garis Anamorphic Optical Lens Flare menyala tajam di tengah */}
          <motion.div
            initial={{ scaleX: 0.15, opacity: 0, x: `${-22 * dir}%` }}
            animate={{
              scaleX: [0.2, 1.45, 1.9],
              opacity: [0, 1, 0],
              x: [`${-18 * dir}%`, `${4 * dir}%`, `${26 * dir}%`],
            }}
            transition={{ duration: 0.82, ease: EASE_CINEMATIC }}
            className="absolute top-[48%] -translate-y-1/2 left-0 right-0 h-[2.5px] bg-gradient-to-r from-transparent via-white to-transparent shadow-[0_0_26px_8px_rgba(34,211,238,0.85)]"
          />

          {/* Inti cahaya flare melingkar */}
          <motion.div
            initial={{ scale: 0.35, opacity: 0, x: `${-12 * dir}%` }}
            animate={{
              scale: [0.45, 1.3, 0.85],
              opacity: [0, 0.9, 0],
              x: [`${-6 * dir}%`, `${14 * dir}%`, `${32 * dir}%`],
            }}
            transition={{ duration: 0.82, ease: EASE_CINEMATIC }}
            className="absolute top-[48%] left-1/2 -translate-x-1/2 -translate-y-1/2 w-80 h-20 rounded-full bg-cyan-200/50 blur-2xl"
          />
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

/**
 * 3. VerticalPhotoStrips
 * Kolase 5 panel strip vertikal dengan foto tersinkronisasi presisi, bingkai garis putih arsitektural,
 * aksen batang kuning & kaca cyan, serta transisi overlapping (popLayout) tanpa jeda kosong!
 * Juga memuat micro-telemetry di ruang kosong alami kolase (0% tumpang tindih dengan teks).
 */
export function VerticalPhotoStrips({
  imageUrl,
  alt,
  slideKey,
  side,
  activeIndex,
  metricValue,
}: {
  imageUrl: string;
  alt: string;
  slideKey: string | number;
  side: 'left' | 'right';
  activeIndex: number;
  metricValue: string;
}) {
  const strips = side === 'right' ? STRIPS_RIGHT_PRESET : STRIPS_LEFT_PRESET;

  return (
    <div className="relative w-full h-[185px] xs:h-[215px] sm:h-[300px] md:h-[340px] lg:h-[min(54vh,435px)] xl:h-[min(58vh,485px)]">
      {/* Micro-Telemetry Callout hanya tampil pada layar lg+ agar tidak pernah bertumpukan dengan 01/05 pada layar tablet/docked DevTools */}
      <motion.div
        key={`strip-metric-${activeIndex}`}
        initial={{ opacity: 0, y: -6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.55, delay: 0.38, ease: EASE_CINEMATIC }}
        className={`hidden lg:flex items-center gap-2 absolute z-30 pointer-events-none ${
          side === 'right' ? 'top-[2%] left-[2%]' : 'top-[2%] right-[2%] flex-row-reverse'
        }`}
      >
        <span className="h-2 w-2 rounded-full border border-white/90 bg-cyan-300/40" />
        <span className="h-[1px] w-7 bg-white/55" />
        <span className="font-mono text-[10.5px] font-medium text-white/90 tabular-nums drop-shadow-[0_1px_6px_rgba(0,0,0,0.6)]">
          {metricValue}
        </span>
      </motion.div>

      <AnimatePresence mode="popLayout">
        <motion.div
          key={`strips-group-${slideKey}-${side}`}
          className="absolute inset-0"
          initial={{ opacity: 1 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 1 }}
        >
          {strips.map((strip, idx) => {
            const innerWidthPct = (100 / strip.width) * 100;
            const innerHeightPct = (100 / strip.height) * 100;
            const innerLeftPct = -(strip.left / strip.width) * 100;
            const innerTopPct = -(strip.top / strip.height) * 100;

            // Bingkai garis putih parsial (3 sisi / offset bracket) persis seperti sampel motion.mp4
            const frameClass =
              strip.frameStyle === 'top-left'
                ? '-translate-x-1.5 -translate-y-1.5 sm:-translate-x-2 sm:-translate-y-2 border-t border-l border-r border-white/85'
                : strip.frameStyle === 'top-right'
                  ? 'translate-x-1.5 -translate-y-1.5 sm:translate-x-2 sm:-translate-y-2 border-t border-r border-l border-white/85'
                  : strip.frameStyle === 'bottom-left'
                    ? '-translate-x-1.5 translate-y-1.5 sm:-translate-x-2 sm:translate-y-2 border-b border-l border-r border-white/80'
                    : 'translate-x-1.5 translate-y-1.5 sm:translate-x-2 sm:translate-y-2 border-b border-r border-l border-white/80';

            return (
              <motion.div
                key={`strip-${idx}`}
                style={{
                  left: `${strip.left}%`,
                  width: `${strip.width}%`,
                  top: `${strip.top}%`,
                  height: `${strip.height}%`,
                }}
                initial={{
                  y: strip.from === 'top' ? '-115%' : '115%',
                  opacity: 0,
                }}
                animate={{
                  y: '0%',
                  opacity: 1,
                }}
                exit={{
                  y: strip.from === 'top' ? '105%' : '-105%',
                  opacity: 0,
                  transition: {
                    duration: 0.45,
                    delay: idx * 0.028,
                    ease: EASE_WIPE,
                  },
                }}
                transition={{
                  duration: 0.88,
                  delay: strip.delay,
                  ease: EASE_CINEMATIC,
                }}
                className="absolute will-change-transform"
              >
                {/* Bingkai garis putih arsitektural offset */}
                <motion.div
                  initial={{ opacity: 0, scale: 0.95 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0 }}
                  transition={{ duration: 0.55, delay: strip.delay + 0.22, ease: EASE_CINEMATIC }}
                  className={`pointer-events-none absolute inset-0 z-20 ${frameClass}`}
                />

                {/* Aksen batang cyan ocean vertikal selaras tema landing page */}
                {strip.hasYellowBar && (
                  <motion.span
                    initial={{ scaleY: 0, opacity: 0 }}
                    animate={{ scaleY: 1, opacity: 1 }}
                    exit={{ scaleY: 0, opacity: 0 }}
                    transition={{ duration: 0.45, delay: strip.delay + 0.3, ease: EASE_CINEMATIC }}
                    className={`pointer-events-none absolute z-30 w-[4px] sm:w-[5px] h-8 sm:h-10 bg-cyan-300 shadow-[0_0_14px_rgba(103,232,249,0.7)] origin-top ${
                      strip.hasYellowBar === 'left'
                        ? '-left-2 sm:-left-2.5 top-3'
                        : '-right-2 sm:-right-2.5 bottom-5'
                    }`}
                  />
                )}

                {/* Window Foto Strip (terpotong presisi sesuai koordinat kolase) */}
                <div className="relative w-full h-full overflow-hidden shadow-[0_18px_42px_rgba(3,20,30,0.5)] bg-[#0a3040]">
                  <motion.div
                    initial={{ scale: 1.09 }}
                    animate={{ scale: 1.01 }}
                    transition={{ duration: 6.5, ease: 'easeOut' }}
                    style={{
                      width: `${innerWidthPct}%`,
                      height: `${innerHeightPct}%`,
                      left: `${innerLeftPct}%`,
                      top: `${innerTopPct}%`,
                    }}
                    className="absolute will-change-transform"
                  >
                    <Image
                      src={imageUrl}
                      alt={alt}
                      fill
                      sizes="(max-width: 768px) 95vw, 60vw"
                      className="object-cover object-center brightness-[1.04] contrast-[1.06]"
                    />
                  </motion.div>

                  {/* Aksen blok kaca cyan halus di ujung atas/bawah strip terpilih */}
                  {strip.glassCap && (
                    <div
                      className={`pointer-events-none absolute inset-x-0 h-[16%] bg-cyan-300/20 backdrop-blur-[1.5px] ${
                        strip.glassCap === 'top'
                          ? 'top-0 border-b border-white/25'
                          : 'bottom-0 border-t border-white/25'
                      }`}
                    />
                  )}

                  {/* Kilau kaca halus di tepi strip */}
                  <div className="pointer-events-none absolute inset-0 bg-gradient-to-b from-white/10 via-transparent to-cyan-950/20" />
                </div>
              </motion.div>
            );
          })}
        </motion.div>
      </AnimatePresence>
    </div>
  );
}

/**
 * 4. CenterColumnsReveal
 * Latar belakang 5 kolom vertikal yang menyatu untuk layout Center Banner (seperti 00:01-00:04)
 */
export function CenterColumnsReveal({
  imageUrl,
  alt,
  slideKey,
  isVisible = true,
}: {
  imageUrl: string;
  alt: string;
  slideKey: string | number;
  isVisible?: boolean;
}) {
  return (
    <div className="pointer-events-none absolute inset-0 z-[5] overflow-hidden">
      <AnimatePresence mode="popLayout" initial={false}>
        {isVisible && (
          <motion.div
            key={`center-cols-${slideKey}`}
            className="absolute inset-0"
            initial={{ opacity: 1 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 1, transition: { duration: 0.55 } }}
          >
            {CENTER_COLUMNS.map((col, idx) => {
              const innerWidthPct = (100 / col.width) * 100;
              const innerLeftPct = -(col.left / col.width) * 100;
              return (
                <motion.div
                  key={`col-${idx}`}
                  style={{ left: `${col.left}%`, width: `${col.width}%` }}
                  initial={{ y: col.from === 'top' ? '-105%' : '105%', opacity: 0 }}
                  animate={{ y: '0%', opacity: 1 }}
                  exit={{
                    y: col.from === 'top' ? '105%' : '-105%',
                    opacity: 0,
                    transition: { duration: 0.46, delay: idx * 0.028, ease: EASE_WIPE },
                  }}
                  transition={{ duration: 0.88, delay: col.delay, ease: EASE_CINEMATIC }}
                  className="absolute top-0 bottom-0 overflow-hidden border-r border-white/10 will-change-transform"
                >
                  <motion.div
                    initial={{ scale: 1.07 }}
                    animate={{ scale: 1 }}
                    transition={{ duration: 7, ease: 'easeOut' }}
                    style={{ width: `${innerWidthPct}%`, left: `${innerLeftPct}%` }}
                    className="absolute top-0 bottom-0"
                  >
                    <Image
                      src={imageUrl}
                      alt={alt}
                      fill
                      sizes="100vw"
                      className="object-cover object-center brightness-[0.92] contrast-[1.05]"
                    />
                  </motion.div>
                </motion.div>
              );
            })}
            {/* Vignette atas & bawah tipis agar foto latar tetap jernih di tengah namun teks & navigasi tetap tajam */}
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0, transition: { duration: 0.35 } }}
              className="absolute inset-0 bg-gradient-to-b from-[#041520]/60 via-black/15 to-[#041520]/70"
            />
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/**
 * 5. CinematicHudOverlay
 * Elemen HUD telemetri broadcast yang tertata di zona aman (0% tabrakan dengan teks, strip, maupun nav kanan 01/11)
 */
export function CinematicHudOverlay({
  activeIndex,
  totalSlides,
  layoutMode,
}: {
  activeIndex: number;
  totalSlides: number;
  layoutMode: SlideLayoutMode;
}) {
  const slideNumStr = String(activeIndex + 1).padStart(2, '0');
  const totalNumStr = String(totalSlides).padStart(2, '0');

  return (
    <div className="pointer-events-none absolute inset-0 z-20 overflow-hidden select-none">
      {/* Lingkaran geometris transparan di pojok atas (signature sampel motion.mp4) */}
      <motion.div
        key={`geo-circle-${activeIndex}`}
        initial={{ scale: 0.72, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 1.05, ease: EASE_CINEMATIC }}
        className={`hidden md:block absolute -top-12 w-32 h-32 lg:w-40 lg:h-40 rounded-full border border-white/20 bg-cyan-200/12 backdrop-blur-[2px] ${
          layoutMode === 'text-right' ? 'right-[20%]' : 'left-[16%]'
        }`}
      />

      {/* Lengkung geometris halus di belakang sudut layar (seperti 00:19 & 00:37) */}
      <motion.div
        key={`geo-arc-${activeIndex}`}
        initial={{ opacity: 0, scale: 0.9 }}
        animate={{ opacity: 1, scale: 1 }}
        transition={{ duration: 1.2, ease: EASE_CINEMATIC }}
        className={`hidden lg:block absolute -bottom-24 w-[380px] h-[380px] rounded-full border-[24px] border-cyan-300/[0.06] ${
          layoutMode === 'text-right' ? '-right-20' : '-left-20'
        }`}
      />

      {/* Top Slide Index dengan garis tipis (01 ──────), aman dari navbar & nav kanan */}
      <motion.div
        key={`hud-idx-${activeIndex}`}
        initial={{ opacity: 0, x: layoutMode === 'text-right' ? 14 : -14 }}
        animate={{ opacity: 1, x: 0 }}
        transition={{ duration: 0.55, delay: 0.14, ease: EASE_CINEMATIC }}
        className={`hidden sm:flex items-center gap-2.5 absolute top-[72px] sm:top-[78px] ${
          layoutMode === 'text-right'
            ? 'right-12 lg:right-16 flex-row-reverse'
            : 'left-6 lg:left-12'
        }`}
      >
        <span className="h-[1px] w-10 sm:w-12 bg-white/60" />
        <span className="font-mono text-[11px] font-semibold tracking-[0.2em] text-white/95">
          {slideNumStr}
        </span>
        <span className="font-mono text-[10px] tracking-[0.18em] text-cyan-200/75">
          / {totalNumStr}
        </span>
      </motion.div>

      {/* Vertical Side Rail Indicator di tepi KIRI (seperti 00:11, 00:21, 00:35, 00:39) agar bebas dari FullpageScrollController di kanan */}
      <div className="hidden xl:flex flex-col items-center gap-2 absolute left-4 top-1/2 -translate-y-1/2 text-white/65">
        <span className="font-mono text-[9px] tracking-[0.2em]">{slideNumStr}</span>
        <span className="w-[1px] h-10 bg-white/40" />
        <span
          className="font-mono text-[8.5px] uppercase tracking-[0.26em] text-cyan-100/80"
          style={{ writingMode: 'vertical-rl' }}
        >
          DESA GANDRUNGMANGU
        </span>
      </div>
    </div>
  );
}

/**
 * 6. DottedMatrixBar
 * Deretan titik kotak kecil putih + aksen kuning seperti di sampel motion.mp4
 */
export function DottedMatrixBar({
  activeIndex,
  totalSlides,
  align = 'left',
}: {
  activeIndex: number;
  totalSlides: number;
  align?: 'left' | 'center';
}) {
  return (
    <div
      className={`flex items-center gap-1.5 shrink-0 ${
        align === 'center' ? 'justify-center' : 'justify-start'
      }`}
    >
      <span className="h-[3px] w-5 bg-cyan-300 rounded-full shadow-[0_0_10px_rgba(103,232,249,0.65)]" />
      <div className="flex items-center gap-1">
        {Array.from({ length: 8 }).map((_, i) => {
          const isLit = i <= ((activeIndex + 1) * Math.floor(8 / Math.max(totalSlides, 1))) - 1;
          return (
            <motion.span
              key={i}
              initial={{ opacity: 0.25, scale: 0.8 }}
              animate={{
                opacity: isLit ? 0.95 : 0.35,
                scale: isLit ? 1 : 0.85,
              }}
              transition={{ duration: 0.35, delay: i * 0.03 }}
              className={`h-[3.5px] w-[3.5px] ${isLit ? 'bg-white' : 'bg-white/45'}`}
            />
          );
        })}
      </div>
    </div>
  );
}

/**
 * 7. BroadcastTimecode
 * Timecode + 00:00:03:27 + yang rapi di dalam kolom teks / pita HUD (selalu kontras & tidak menabrak foto)
 */
export function BroadcastTimecode({ activeIndex }: { activeIndex: number }) {
  const [elapsedSec, setElapsedSec] = useState(0);

  useEffect(() => {
    setElapsedSec(0);
    const interval = setInterval(() => {
      setElapsedSec((prev) => (prev + 1) % 60);
    }, 1000);
    return () => clearInterval(interval);
  }, [activeIndex]);

  const timecode = `+ 00:00:${String(elapsedSec).padStart(2, '0')}:${String((activeIndex * 7 + elapsedSec * 3) % 30).padStart(2, '0')} +`;

  return (
    <span className="inline-flex items-center font-mono text-[10px] tracking-[0.2em] text-cyan-100/85 tabular-nums">
      {timecode}
    </span>
  );
}

/**
 * 8. MascotShowcaseStage
 * Panggung modern bergaya futuristik-elegan untuk maskot Desa Gandrungmangu pada Slide 1:
 * menggabungkan 3 panel kaca vertikal (selaras dengan Slide 2-5), cincin orbital HUD berputar halus,
 * pendar cahaya cyan rim-light, maskot melayang halus, serta 2 floating glass card interaktif.
 */
export function MascotShowcaseStage({ slideKey }: { slideKey: string | number }) {
  return (
    <div className="relative flex items-center justify-center w-full h-[190px] xs:h-[225px] sm:h-[290px] md:h-[330px] lg:h-[min(56vh,455px)] xl:h-[min(60vh,500px)] select-none">
      {/* 3 Panel Kaca Vertikal Bertingkat di belakang maskot (menyambungkan bahasa visual Slide 1 & Slide 2-5) */}
      <div className="pointer-events-none absolute inset-x-4 sm:inset-x-8 inset-y-4 flex items-center justify-center gap-2.5 sm:gap-3.5">
        <motion.div
          key={`mascot-panel-1-${slideKey}`}
          initial={{ y: -55, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.85, delay: 0.08, ease: EASE_CINEMATIC }}
          className="w-[26%] h-[72%] -mt-6 bg-gradient-to-b from-cyan-200/20 via-cyan-400/12 to-transparent backdrop-blur-md border border-white/25 shadow-[0_12px_32px_rgba(3,20,30,0.3)]"
        />
        <motion.div
          key={`mascot-panel-2-${slideKey}`}
          initial={{ y: 65, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.9, delay: 0.16, ease: EASE_CINEMATIC }}
          className="relative w-[30%] h-[86%] bg-gradient-to-b from-white/18 via-cyan-300/16 to-cyan-950/20 backdrop-blur-md border border-white/35 shadow-[0_16px_42px_rgba(3,20,30,0.38)]"
        >
          {/* Aksen batang kuning vertikal */}
          <span className="absolute -left-[3px] top-6 w-[4px] h-10 bg-[#f4c430] shadow-[0_0_12px_rgba(244,196,48,0.65)]" />
        </motion.div>
        <motion.div
          key={`mascot-panel-3-${slideKey}`}
          initial={{ y: -55, opacity: 0 }}
          animate={{ y: 0, opacity: 1 }}
          transition={{ duration: 0.85, delay: 0.24, ease: EASE_CINEMATIC }}
          className="w-[26%] h-[70%] mt-6 bg-gradient-to-b from-sky-200/18 via-cyan-500/12 to-transparent backdrop-blur-md border border-white/25 shadow-[0_12px_32px_rgba(3,20,30,0.3)]"
        />
      </div>

      {/* Aura Cahaya Cyan Radial di belakang maskot */}
      <div className="pointer-events-none absolute w-[220px] h-[220px] sm:w-[300px] sm:h-[300px] lg:w-[350px] lg:h-[350px] rounded-full bg-cyan-300/25 blur-3xl" />

      {/* Cincin Orbital HUD Berputar Halus */}
      <motion.div
        animate={{ rotate: 360 }}
        transition={{ duration: 36, repeat: Infinity, ease: 'linear' }}
        className="pointer-events-none absolute w-[210px] h-[210px] sm:w-[290px] sm:h-[290px] lg:w-[340px] lg:h-[340px] rounded-full border border-dashed border-cyan-100/30"
      />
      <motion.div
        animate={{ rotate: -360 }}
        transition={{ duration: 26, repeat: Infinity, ease: 'linear' }}
        className="pointer-events-none absolute w-[175px] h-[175px] sm:w-[240px] sm:h-[240px] lg:w-[285px] lg:h-[285px] rounded-full border border-white/15 border-t-[#f4c430]/75 border-r-cyan-300/50"
      />

      {/* Karakter Maskot Utama (Baju Keki Lengkap Bergerak) dengan Animasi Masuk + Gerak Hidup */}
      <motion.div
        key={`mascot-hero-${slideKey}`}
        initial={{ opacity: 0, y: 38, scale: 0.92 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.9, delay: 0.14, ease: EASE_CINEMATIC }}
        className="relative z-10 h-full w-full flex items-end justify-center"
      >
        <motion.div
          animate={{
            y: [0, -7, 0],
            rotate: [-0.7, 0.7, -0.7],
            scale: [1, 1.012, 1],
          }}
          transition={{ duration: 4.8, repeat: Infinity, ease: 'easeInOut' }}
          className="relative h-[96%] w-[225px] xs:w-[250px] sm:w-[295px] md:w-[325px] lg:w-[365px] xl:w-[400px] will-change-transform origin-bottom"
          style={{
            maskImage: 'linear-gradient(to bottom, black 84%, transparent 100%)',
            WebkitMaskImage: 'linear-gradient(to bottom, black 84%, transparent 100%)',
          }}
        >
          <Image
            src="/hero-mascot-keki-animated.webp"
            alt="Maskot Perangkat Desa Gandrungmangu Berbaju Keki Lengkap"
            fill
            priority
            unoptimized
            sizes="(max-width: 768px) 280px, 400px"
            className="object-contain object-bottom drop-shadow-[0_18px_36px_rgba(3,20,30,0.62)]"
          />

          {/* Partikel Cahaya Hologram Cyan halus melayang dari area tablet */}
          <motion.span
            animate={{ y: [0, -24, -40], opacity: [0, 0.85, 0], scale: [0.6, 1.1, 0.5] }}
            transition={{ duration: 2.8, repeat: Infinity, ease: 'easeOut', delay: 0.2 }}
            className="pointer-events-none absolute left-[22%] top-[46%] h-2 w-2 rounded-full bg-cyan-300 shadow-[0_0_12px_#22d3ee]"
          />
          <motion.span
            animate={{ y: [0, -28, -48], opacity: [0, 0.75, 0], scale: [0.5, 1, 0.4] }}
            transition={{ duration: 3.2, repeat: Infinity, ease: 'easeOut', delay: 1.1 }}
            className="pointer-events-none absolute left-[28%] top-[44%] h-1.5 w-1.5 rounded-full bg-[#f4c430] shadow-[0_0_10px_#f4c430]"
          />
          <motion.span
            animate={{ y: [0, -22, -38], opacity: [0, 0.7, 0], scale: [0.6, 1.05, 0.5] }}
            transition={{ duration: 2.5, repeat: Infinity, ease: 'easeOut', delay: 1.9 }}
            className="pointer-events-none absolute left-[18%] top-[48%] h-1.5 w-1.5 rounded-full bg-white shadow-[0_0_10px_#ffffff]"
          />
        </motion.div>
      </motion.div>

      {/* Floating Glass Badge 1 (Kanan Atas): Status Smart Village */}
      <motion.div
        key={`mascot-badge-top-${slideKey}`}
        initial={{ opacity: 0, x: 18, y: -6 }}
        animate={{ opacity: 1, x: 0, y: 0 }}
        transition={{ duration: 0.65, delay: 0.42, ease: EASE_CINEMATIC }}
        className="hidden sm:flex items-center gap-2 absolute top-4 right-2 lg:right-0 z-20 px-3 py-1.5 rounded-sm bg-[#051e2b]/72 backdrop-blur-xl border border-cyan-200/30 shadow-[0_10px_28px_rgba(0,0,0,0.35)]"
      >
        <span className="relative flex h-2 w-2">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75" />
          <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-400" />
        </span>
        <div className="flex flex-col leading-none">
          <span className="font-mono text-[9.5px] font-bold uppercase tracking-[0.16em] text-white">
            Smart Village
          </span>
          <span className="font-mono text-[8px] uppercase tracking-[0.14em] text-cyan-200/80 mt-0.5">
            Pelayanan Online 24/7
          </span>
        </div>
      </motion.div>

      {/* Floating Glass Badge 2 (Kiri Bawah): Sapaan Maskot */}
      <motion.div
        key={`mascot-badge-bot-${slideKey}`}
        initial={{ opacity: 0, x: -18, y: 8 }}
        animate={{ opacity: 1, x: 0, y: 0 }}
        transition={{ duration: 0.65, delay: 0.52, ease: EASE_CINEMATIC }}
        className="hidden sm:flex items-center gap-2.5 absolute bottom-5 left-0 lg:-left-3 z-20 px-3.5 py-2 rounded-sm bg-[#051e2b]/78 backdrop-blur-xl border border-white/20 shadow-[0_12px_32px_rgba(0,0,0,0.42)]"
      >
        <span className="w-[3px] h-7 bg-[#f4c430] shrink-0" />
        <div className="flex flex-col leading-tight">
          <span className="font-hero text-[11px] font-bold text-white tracking-wide">
            Siap Melayani Warga
          </span>
          <span className="font-mono text-[8.5px] uppercase tracking-[0.15em] text-cyan-200/85">
            Cepat • Transparan • Mandiri
          </span>
        </div>
      </motion.div>
    </div>
  );
}
