'use client';

import React, { useState, useEffect } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { motion } from 'framer-motion';
import { ArrowUpRight, CheckCircle2, Clock, ShieldCheck } from 'lucide-react';
import { doc } from 'firebase/firestore';
import { useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { ServiceCardConfig, ServiceCardsSettingsInfo } from '@/lib/types';
import { DEFAULT_SERVICE_CARDS } from '@/lib/default-service-cards';
import { EASE_LUXE, VIEWPORT_ONCE } from './motion-variants';
import { KineticHeading, VillageContourOrnament } from '@/components/motion/VillageMotion';

export function ServicesSection() {
  const firestore = useFirestore();

  const serviceCardsRef = useMemoFirebase(() => {
    if (!firestore) return null;
    return doc(firestore, 'villageProfile', 'serviceCards');
  }, [firestore]);

  const { data: remoteData } = useDoc<ServiceCardsSettingsInfo>(serviceCardsRef, {
    suppressGlobalError: true,
  });

  const [cards, setCards] = useState<ServiceCardConfig[]>(DEFAULT_SERVICE_CARDS);
  const [selectedIdx, setSelectedIdx] = useState(0);

  const resolveCardImage = (
    foundUrl: string | undefined,
    defUrl: string | undefined
  ): string | undefined => {
    if (!foundUrl) return defUrl;
    const isOldPlaceholder =
      foundUrl.includes('toac8ivq1eaxjmkzlq9v') ||
      foundUrl.includes('photo-1526304640581') ||
      foundUrl.includes('photo-1497366216548') ||
      foundUrl.includes('photo-1500382017468') ||
      foundUrl.includes('photo-1506744038136') ||
      foundUrl.includes('photo-1511632765486') ||
      foundUrl.includes('photo-1529156069898') ||
      foundUrl.includes('photo-1517457373958');
    return isOldPlaceholder ? defUrl : foundUrl;
  };

  useEffect(() => {
    try {
      const cached = localStorage.getItem('cached_service_cards_v3');
      if (cached) {
        const parsed = JSON.parse(cached);
        if (Array.isArray(parsed) && parsed.length > 0) {
          const merged = DEFAULT_SERVICE_CARDS.map((def) => {
            const found = parsed.find((c: any) => c.id === def.id);
            if (!found) return def;
            return {
              ...def,
              ...found,
              imageUrl: resolveCardImage(found.imageUrl, def.imageUrl),
            };
          });
          setCards(merged);
        }
      }
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    if (remoteData?.cards && Array.isArray(remoteData.cards) && remoteData.cards.length > 0) {
      const merged = DEFAULT_SERVICE_CARDS.map((def) => {
        const found = remoteData.cards?.find((c) => c.id === def.id);
        if (!found) return def;
        return {
          ...def,
          ...found,
          imageUrl: resolveCardImage(found.imageUrl, def.imageUrl),
        };
      });
      setCards(merged);
      try {
        localStorage.setItem('cached_service_cards_v3', JSON.stringify(merged));
      } catch {
        // ignore
      }
    }
  }, [remoteData]);

  const activeCard = cards[selectedIdx] || cards[0] || DEFAULT_SERVICE_CARDS[0];

  return (
    <section
      id="layanan-desa"
      aria-label="Anjungan Layanan Mandiri Desa Gandrungmangu"
      className="relative mx-auto max-w-[1320px] px-4 sm:px-8 lg:px-10 pt-8 sm:pt-12 pb-14 sm:pb-20 scroll-mt-24"
    >
      {/* Header Section dengan KineticHeading */}
      <KineticHeading
        eyebrow="ANJUNGAN LAYANAN MANDIRI"
        titleTop="URUS ADMINISTRASI"
        titleBottom="cepat, ramah & tanpa antre"
        tone="dark"
        className="mb-8 sm:mb-10"
      />

      {/* Interactive Split Console (persis Video frame_012) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-7 items-stretch">
        {/* KIRI (5 cols): Foto Vertikal Layanan Aktif */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={VIEWPORT_ONCE}
          transition={{ duration: 0.65, ease: EASE_LUXE }}
          className="lg:col-span-5"
        >
          <div className="relative h-full min-h-[320px] lg:min-h-[480px] rounded-[26px] overflow-hidden bg-[#1B1C1B] border border-white/10">
            <Image
              key={activeCard.imageUrl}
              src={activeCard.imageUrl || '/images/layanan/card_surat_mandiri.jpg'}
              alt={activeCard.title}
              fill
              sizes="(max-width: 1024px) 100vw, 42vw"
              className="object-cover transition-all duration-700"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-[#111211]/95 via-[#111211]/30 to-transparent" />
            <div className="absolute inset-x-0 bottom-0 p-6 sm:p-7 space-y-2">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#B09582]/25 border border-[#B09582]/40 text-[#E5CFC0] text-[10px] font-mono uppercase tracking-wider">
                {activeCard.badge || 'Layanan Resmi Desa'}
              </span>
              <h3 className="text-xl sm:text-2xl font-bold text-white leading-snug">
                {activeCard.title}
              </h3>
              <p className="text-xs sm:text-sm text-[#B8B9B3] leading-relaxed line-clamp-3">
                {activeCard.subtitle}
              </p>
            </div>
          </div>
        </motion.div>

        {/* KANAN (7 cols): 3 Panel Gelap Bertingkat + CTA Warm Sand #B09582 */}
        <motion.div
          initial={{ opacity: 0, y: 24 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={VIEWPORT_ONCE}
          transition={{ duration: 0.65, delay: 0.08, ease: EASE_LUXE }}
          className="lg:col-span-7 flex flex-col justify-between gap-4"
        >
          {/* Panel 1: Pilih Layanan Publik */}
          <div className="group relative overflow-hidden rounded-[22px] bg-[#1A1B1A] border border-white/[0.08] p-5 sm:p-6">
            <VillageContourOrnament variant="dark" pattern="contour" />
            <div className="relative z-10">
            <p className="text-xs sm:text-sm font-semibold text-white mb-4">
              1. Pilih layanan yang ingin Anda akses:
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
              {cards.slice(0, 6).map((card, idx) => {
                const isSelected = idx === selectedIdx;
                return (
                  <button
                    key={card.id}
                    type="button"
                    onClick={() => setSelectedIdx(idx)}
                    className={`text-left px-3.5 py-3 rounded-xl border transition-all duration-200 cursor-pointer ${
                      isSelected
                        ? 'bg-[#B09582]/15 border-[#B09582] text-white'
                        : 'bg-[#121312] border-white/[0.08] text-[#9C9D97] hover:border-white/25 hover:text-white'
                    }`}
                  >
                    <span className="font-mono text-[10px] text-[#B09582] block mb-0.5">
                      0{idx + 1}
                    </span>
                    <span className="text-xs font-semibold line-clamp-1 block">
                      {card.title}
                    </span>
                  </button>
                );
              })}
            </div>
            </div>
          </div>

          {/* Panel 2: Jaminan & Standar Layanan */}
          <div className="rounded-[22px] bg-[#1A1B1A] border border-white/[0.08] p-5 sm:p-6">
            <p className="text-xs sm:text-sm font-semibold text-white mb-3.5">
              2. Standar pelayanan publik Desa Gandrungmangu:
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#DFDFD9] text-[#141514]">
                <ShieldCheck className="h-4 w-4 text-[#141514] shrink-0" />
                <span className="text-xs font-bold">Gratis Rp 0</span>
              </div>
              <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#121312] border border-white/[0.08] text-white/90">
                <Clock className="h-4 w-4 text-[#B09582] shrink-0" />
                <span className="text-xs font-medium">Akses Daring 24 Jam</span>
              </div>
              <div className="flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl bg-[#121312] border border-white/[0.08] text-white/90">
                <CheckCircle2 className="h-4 w-4 text-[#B09582] shrink-0" />
                <span className="text-xs font-medium">Terverifikasi Resmi</span>
              </div>
            </div>
          </div>

          {/* Panel 3: Pintasan Surat Populer & CTA Utama */}
          <div className="rounded-[22px] bg-[#1A1B1A] border border-white/[0.08] p-5 sm:p-6 space-y-4">
            <p className="text-xs sm:text-sm font-semibold text-white">
              3. Jenis surat paling sering diajukan warga:
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-3 gap-y-2.5 gap-x-4 text-xs text-[#B8B9B3]">
              {[
                'Surat Pengantar KTP / KK',
                'Surat Keterangan Domisili',
                'Surat Keterangan Usaha (SKU)',
                'Surat Pengantar SKCK',
                'Surat Keterangan Tidak Mampu',
                'Pengantar Nikah & Adminduk',
              ].map((item) => (
                <div key={item} className="flex items-center gap-2">
                  <span className="h-2 w-2 rounded-full bg-[#B09582] shrink-0" />
                  <span className="truncate">{item}</span>
                </div>
              ))}
            </div>

            <div className="pt-2 flex flex-col sm:flex-row sm:items-center gap-3">
              <Link
                href={activeCard.href || '/layanan-surat/'}
                className="group inline-flex items-center justify-center gap-2 h-12 px-7 rounded-xl bg-[#B09582] hover:bg-[#C1A693] text-white font-semibold text-sm tracking-wide transition-colors"
              >
                <span>Buka {activeCard.title}</span>
                <ArrowUpRight className="h-4 w-4 transition-transform duration-300 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
              </Link>
              <Link
                href="/pelayanan-desa/"
                className="inline-flex items-center justify-center h-12 px-5 rounded-xl bg-white/[0.06] hover:bg-white/10 border border-white/10 text-xs font-medium text-white/85 transition-colors"
              >
                Lihat Semua Layanan
              </Link>
            </div>
          </div>
        </motion.div>
      </div>
    </section>
  );
}
