'use client';

import React, { useState, useMemo } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion, AnimatePresence } from 'framer-motion';
import { ArrowUpRight } from 'lucide-react';
import { useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import { HeroSlide, HeroSliderInfo } from '@/lib/types';
import { useVillageIdentity, normalizeLegacyVillageName } from '@/lib/village-identity';
import { EASE_LUXE } from './motion-variants';

function optimizeHeroImageUrl(url: string): string {
  if (!url) return url;
  if (url.includes('res.cloudinary.com') && url.includes('/image/upload/') && !url.includes('f_auto')) {
    return url.replace('/image/upload/', '/image/upload/f_auto,q_auto:good,w_1800/');
  }
  return url;
}

const FALLBACK_SLIDES: HeroSlide[] = [
  {
    id: 'gandrungmangu-main',
    tag: 'Portal Resmi Desa',
    title: 'GANDRUNGMANGU',
    subtitle: 'PELAYANAN PUBLIK TERPADU & TRANSPARANSI DESA',
    description: 'ruang digital resmi warga Desa Gandrungmangu, Kecamatan Gandrungmangu, Kabupaten Cilacap',
    imageUrl: '/images/layanan/card_kabar_desa.jpg',
    actionText: 'Ajukan Layanan Surat',
    actionUrl: '/layanan-surat/',
  },
  {
    id: 'gandrungmangu-pbb',
    tag: 'Layanan Mandiri',
    title: 'GANDRUNGMANGU',
    subtitle: 'ADMINISTRASI CEPAT, TERBUKA & TANPA ANTRE LAMA',
    description: 'urus surat keterangan, cek pajak PBB-P2, dan pantau pembangunan desa dari rumah',
    imageUrl: '/images/layanan/card_surat_mandiri.jpg',
    actionText: 'Cek Pajak PBB-P2',
    actionUrl: '#pbb-section',
  },
];

export function HeroSection() {
  const firestore = useFirestore();
  const { identity } = useVillageIdentity();
  const [activeIndex, setActiveIndex] = useState(0);

  const sliderRef = useMemoFirebase(() => {
    if (!firestore) return null;
    return doc(firestore, 'heroSlider', 'default');
  }, [firestore]);

  const legacyHeroRef = useMemoFirebase(() => {
    if (!firestore) return null;
    return doc(firestore, 'heroImage', 'default');
  }, [firestore]);

  const { data: sliderData } = useDoc<HeroSliderInfo>(sliderRef, { suppressGlobalError: true });
  const { data: legacyHeroData } = useDoc<any>(legacyHeroRef, { suppressGlobalError: true });

  const slides = useMemo<HeroSlide[]>(() => {
    const rawSlides = sliderData?.slides?.filter((s) => s && s.imageUrl);
    if (rawSlides && rawSlides.length > 0) {
      return rawSlides.map((s) => ({
        ...s,
        title: normalizeLegacyVillageName(s.title || identity.namaDesa || 'GANDRUNGMANGU'),
        subtitle: normalizeLegacyVillageName(
          s.subtitle || 'PELAYANAN PUBLIK TERPADU & TRANSPARANSI DESA'
        ),
        description: normalizeLegacyVillageName(
          s.description || 'ruang digital resmi warga Desa Gandrungmangu, Kecamatan Gandrungmangu'
        ),
        imageUrl: optimizeHeroImageUrl(s.imageUrl),
      }));
    }
    if (legacyHeroData?.imageUrl) {
      return [
        {
          ...FALLBACK_SLIDES[0],
          imageUrl: optimizeHeroImageUrl(legacyHeroData.imageUrl),
        },
        ...FALLBACK_SLIDES.slice(1),
      ];
    }
    return FALLBACK_SLIDES;
  }, [sliderData, legacyHeroData, identity.namaDesa]);

  const currentSlide = slides[activeIndex % slides.length] || FALLBACK_SLIDES[0];
  const villageWordmark = (identity.namaDesa || 'GANDRUNGMANGU').toUpperCase();

  return (
    <section
      aria-label="Beranda Utama Desa Gandrungmangu"
      className="relative w-full min-h-[92svh] sm:min-h-[100svh] flex flex-col justify-center items-center overflow-hidden bg-[#0B0C0B] pt-28 sm:pt-32 pb-28 sm:pb-32 px-4 sm:px-8"
    >
      {/* 1. Full-Bleed Architectural Background Photograph */}
      <div className="absolute inset-0 z-0">
        <AnimatePresence mode="wait">
          <motion.div
            key={currentSlide.imageUrl}
            initial={{ opacity: 0, scale: 1.04 }}
            animate={{ opacity: 1, scale: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.9, ease: EASE_LUXE }}
            className="absolute inset-0"
          >
            <Image
              src={currentSlide.imageUrl}
              alt={`Pemandangan ${identity.sebutanDesa} ${identity.namaDesa}`}
              fill
              priority
              sizes="100vw"
              className="object-cover object-center brightness-[0.42] contrast-[1.08] saturate-[0.82]"
            />
          </motion.div>
        </AnimatePresence>

        {/* Warm Overhead Architectural Spotlight */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none"
          style={{
            background:
              'radial-gradient(ellipse 56% 44% at 50% 34%, rgba(217, 155, 102, 0.24) 0%, rgba(176, 149, 130, 0.08) 48%, transparent 78%)',
          }}
        />

        {/* Deep Architectural Vignette + Lower Horizon Shelf */}
        <div
          aria-hidden="true"
          className="absolute inset-0 pointer-events-none bg-gradient-to-b from-[#0B0C0B]/75 via-transparent to-[#0B0C0B]"
        />
        <div
          aria-hidden="true"
          className="absolute inset-x-0 bottom-0 h-[44%] pointer-events-none bg-gradient-to-t from-[#0B0C0B] via-[#0E0F0E]/92 to-transparent"
        />
      </div>

      {/* 2. Center Stage: Eyebrow + Monumental Wordmark + Subtitle + Focused CTAs */}
      <div className="relative z-10 w-full max-w-[1320px] mx-auto flex flex-col items-center text-center my-auto">
        {/* Eyebrow Pill */}
        <motion.div
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.65, ease: EASE_LUXE }}
          className="mb-4 sm:mb-5 inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-white/[0.06] border border-white/15 backdrop-blur-md"
        >
          <span className="h-1.5 w-1.5 rounded-full bg-[#B09582]" />
          <span className="font-mono text-[10px] sm:text-[11px] uppercase tracking-[0.22em] text-[#E5CFC0]">
            {currentSlide.tag || `Portal Resmi ${identity.sebutanDesa} ${identity.namaDesa}`}
          </span>
        </motion.div>

        {/* Monumental Display Wordmark (dikalibrasi khusus agar 13 huruf GANDRUNGMANGU tidak terpotong di semua layar) */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.85, ease: EASE_LUXE }}
          className="w-full select-none px-1"
        >
          <h1 className="luxe-hero-wordmark font-sans font-black uppercase leading-[0.94] tracking-[-0.025em] text-[clamp(2.1rem,8.2vw,7.4rem)] drop-shadow-[0_18px_40px_rgba(0,0,0,0.45)] whitespace-nowrap">
            {villageWordmark}
          </h1>
        </motion.div>

        {/* Horizon Architectural Divider & Subtitle Band */}
        <motion.div
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.75, delay: 0.16, ease: EASE_LUXE }}
          className="w-full max-w-2xl mx-auto mt-5 sm:mt-6 pt-5 sm:pt-6 border-t border-white/12 space-y-2.5"
        >
          <p className="text-[11px] sm:text-sm md:text-[15px] font-extrabold uppercase tracking-[0.16em] sm:tracking-[0.2em] text-[#E2E3DD]">
            {currentSlide.subtitle || 'PELAYANAN PUBLIK TERPADU & TRANSPARANSI DESA'}
          </p>
          <p className="text-xs sm:text-sm text-[#A5A6A0] max-w-xl mx-auto leading-relaxed">
            {currentSlide.description || 'Ruang digital resmi warga Desa Gandrungmangu, Kecamatan Gandrungmangu, Kabupaten Cilacap.'}
          </p>
        </motion.div>

        {/* Focused CTA Row */}
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, delay: 0.28, ease: EASE_LUXE }}
          className="mt-7 sm:mt-9 flex flex-col sm:flex-row items-center justify-center gap-3 w-full sm:w-auto"
        >
          <Link
            href={currentSlide.actionUrl || '/layanan-surat/'}
            className="group inline-flex items-center justify-center gap-2.5 w-full sm:w-auto sm:min-w-[240px] h-12 sm:h-[52px] px-7 rounded-xl bg-[#B09582] hover:bg-[#C1A693] active:scale-[0.98] text-white font-semibold text-sm tracking-wide transition-all duration-300 shadow-[0_18px_40px_-12px_rgba(176,149,130,0.45)]"
          >
            <span>{currentSlide.actionText || 'Ajukan Layanan Surat'}</span>
            <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
          </Link>
          <Link
            href="/pengaduan/"
            className="inline-flex items-center justify-center gap-2 w-full sm:w-auto h-12 sm:h-[52px] px-6 rounded-xl bg-white/[0.07] hover:bg-white/[0.14] border border-white/15 text-white/90 hover:text-white font-medium text-sm tracking-wide transition-all duration-300"
          >
            <span>Pengaduan Warga</span>
          </Link>
        </motion.div>
      </div>

      {/* 3. Subtle Slide Switcher */}
      {slides.length > 1 && (
        <div className="relative sm:absolute sm:right-10 sm:bottom-20 z-20 mt-8 sm:mt-0 flex items-center gap-2">
          {slides.map((s, idx) => {
            const active = idx === activeIndex % slides.length;
            return (
              <button
                key={s.id || idx}
                type="button"
                onClick={() => setActiveIndex(idx)}
                aria-label={`Tampilkan latar ${idx + 1}`}
                className={`h-1.5 rounded-full transition-all duration-300 ${active ? 'w-8 bg-[#B09582]' : 'w-2 bg-white/30 hover:bg-white/60'
                  }`}
              />
            );
          })}
        </div>
      )}
    </section>
  );
}
