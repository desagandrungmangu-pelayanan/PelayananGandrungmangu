'use client';

import React, { useEffect, useRef, useState } from 'react';
import dynamic from 'next/dynamic';
import { Header } from '@/components/landing/Header';
import { HeroSection } from '@/components/landing/HeroSection';
import { SambutanSection } from '@/components/landing/SambutanSection';
import { VillageRuralSilhouette } from '@/components/motion/VillageRuralSilhouette';

const SectionLoader = ({ tone = 'dark' }: { tone?: 'dark' | 'light' }) => (
  <div className="min-h-[320px] py-16 w-full flex items-center justify-center select-none">
    <div className="flex flex-col items-center gap-3">
      <div
        className={`w-6 h-6 border-2 rounded-full animate-spin ${
          tone === 'light'
            ? 'border-[#141514]/15 border-t-[#B09582]'
            : 'border-white/15 border-t-[#B09582]'
        }`}
      />
      <span
        className={`text-[11px] font-mono uppercase tracking-[0.22em] ${
          tone === 'light' ? 'text-[#5C5D58]' : 'text-[#9C9D97]'
        }`}
      >
        Memuat Bagian
      </span>
    </div>
  </div>
);

const NewsSection = dynamic(
  () => import('@/components/landing/NewsSection').then((mod) => mod.NewsSection),
  { loading: () => <SectionLoader tone="dark" /> }
);
const PbbSearchSection = dynamic(
  () => import('@/components/landing/PbbSearchSection').then((mod) => mod.PbbSearchSection),
  { loading: () => <SectionLoader tone="light" /> }
);
const ServicesSection = dynamic(
  () => import('@/components/landing/ServicesSection').then((mod) => mod.ServicesSection),
  { loading: () => <SectionLoader tone="dark" /> }
);
const StatisticsSection = dynamic(
  () => import('@/components/landing/StatisticsSection').then((mod) => mod.StatisticsSection),
  { loading: () => <SectionLoader tone="dark" /> }
);
const AgendaSection = dynamic(
  () => import('@/components/landing/AgendaSection').then((mod) => mod.AgendaSection),
  { loading: () => <SectionLoader tone="dark" /> }
);
const AnnouncementSection = dynamic(
  () => import('@/components/landing/AnnouncementSection').then((mod) => mod.AnnouncementSection),
  { loading: () => <SectionLoader tone="light" /> }
);
const UmkmSection = dynamic(
  () => import('@/components/landing/UmkmSection').then((mod) => mod.UmkmSection),
  { loading: () => <SectionLoader tone="light" /> }
);
const CitizenHubSection = dynamic(
  () => import('@/components/landing/CitizenHubSection').then((mod) => mod.CitizenHubSection),
  { loading: () => <SectionLoader tone="light" /> }
);
const Footer = dynamic(
  () => import('@/components/landing/Footer').then((mod) => mod.Footer),
  { loading: () => <div className="min-h-[260px] bg-[#111211]" /> }
);

function DeferredSection({
  id,
  minHeight = 'min-h-[360px]',
  children,
}: {
  id: string;
  minHeight?: string;
  children: React.ReactNode;
}) {
  const [shouldRender, setShouldRender] = useState(false);
  const holderRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (shouldRender) return;

    if (typeof window !== 'undefined' && window.location.hash === `#${id}`) {
      setShouldRender(true);
      return;
    }

    const el = holderRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') {
      setShouldRender(true);
      return;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setShouldRender(true);
          observer.disconnect();
        }
      },
      { rootMargin: '520px 0px' }
    );

    observer.observe(el);

    const onHashChange = () => {
      if (window.location.hash === `#${id}`) {
        setShouldRender(true);
      }
    };
    window.addEventListener('hashchange', onHashChange);

    return () => {
      observer.disconnect();
      window.removeEventListener('hashchange', onHashChange);
    };
  }, [id, shouldRender]);

  if (shouldRender) {
    return <>{children}</>;
  }

  return <div id={id} ref={holderRef} className={`w-full ${minHeight} scroll-mt-24`} />;
}

/**
 * Curved Architectural Notch (signature detail dari video referensi):
 * Menyambungkan transisi antar Dark Sheet (#111211) dan Light Sheet (#DFDFD9 / #F2F2EE)
 * secara organik dan berkelas.
 */
function CurvedSheetNotch({
  fill,
  label,
  href,
}: {
  fill: string;
  label?: string;
  href?: string;
}) {
  const content = (
    <div className="relative flex justify-center -mb-px pointer-events-none select-none z-20">
      <div className="relative w-[220px] sm:w-[260px] h-[52px] sm:h-[60px] flex items-end justify-center">
        <svg
          viewBox="0 0 260 60"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
          className="absolute inset-0 w-full h-full"
          preserveAspectRatio="none"
          aria-hidden="true"
        >
          <path
            d="M0 60C44 60 64 4 130 4C196 4 216 60 260 60H0Z"
            fill={fill}
          />
        </svg>
        {label && (
          <span className="relative z-10 pb-2 text-[10px] sm:text-[11px] font-medium tracking-[0.14em] text-[#9C9D97] flex flex-col items-center gap-0.5 pointer-events-auto">
            <span className="text-white/80 text-xs leading-none">↓</span>
            <span>{label}</span>
          </span>
        )}
      </div>
    </div>
  );

  if (href) {
    return (
      <a href={href} className="block group focus:outline-none">
        {content}
      </a>
    );
  }
  return content;
}

export default function LandingPage() {
  return (
    <div className="landing-luxe relative flex min-h-screen flex-col bg-[#0B0C0B] text-white overflow-x-clip">
      <Header />

      <main className="relative w-full">
        {/* 1. HERO MONUMENTAL (Full-bleed dark editorial + spotlight + GANDRUNGMANGU + CTA #B09582) */}
        <HeroSection />

        {/* 2. DARK SHEET #1 (#111211) — Profil & Sambutan Bento + Warta Desa 3x2 */}
        <div className="relative z-20 -mt-[52px] sm:-mt-[60px]">
          <CurvedSheetNotch fill="#111211" label="jelajahi desa" href="#sambutan-desa" />
          <div className="relative overflow-hidden bg-[#111211] rounded-t-[32px] sm:rounded-t-[44px] rounded-b-[32px] sm:rounded-b-[44px] pb-12 sm:pb-16 shadow-[0_-20px_60px_rgba(0,0,0,0.45)]">
            <VillageRuralSilhouette variant="dark" />
            <div className="relative z-10">
              <SambutanSection />
              <div className="mx-auto max-w-[1320px] px-4 sm:px-8 lg:px-10">
                <div className="border-t border-white/[0.07]" />
              </div>
              <DeferredSection id="berita-desa">
                <NewsSection />
              </DeferredSection>
            </div>
          </div>
        </div>

        {/* 3. LIGHT STONE SHEET #1 (#DFDFD9) — Cek Pajak PBB-P2 Inline Dark Photo Card */}
        <div className="relative overflow-hidden z-10 bg-[#DFDFD9] text-[#141514] -mt-10 pt-20 sm:pt-24 pb-20 sm:pb-24">
          <VillageRuralSilhouette variant="light" />
          <div className="relative z-10">
            <DeferredSection id="pbb-section">
              <PbbSearchSection />
            </DeferredSection>
          </div>
        </div>

        {/* 4. DARK SHEET #2 (#111211) — Anjungan Layanan Surat Console + Statistik BPS + Agenda Timeline */}
        <div className="relative overflow-hidden z-20 -mt-10 sm:-mt-12 bg-[#111211] text-white rounded-t-[36px] sm:rounded-t-[48px] rounded-b-[36px] sm:rounded-b-[48px] pt-8 sm:pt-12 pb-16 sm:pb-24 shadow-[0_-18px_50px_rgba(0,0,0,0.35)]">
          <VillageRuralSilhouette variant="dark" />
          <div className="relative z-10">
            <DeferredSection id="layanan-desa">
              <ServicesSection />
            </DeferredSection>
            <div className="mx-auto max-w-[1320px] px-4 sm:px-8 lg:px-10">
              <div className="border-t border-white/[0.07]" />
            </div>
            <DeferredSection id="statistik-desa">
              <StatisticsSection />
            </DeferredSection>
            <div className="mx-auto max-w-[1320px] px-4 sm:px-8 lg:px-10">
              <div className="border-t border-white/[0.07]" />
            </div>
            <DeferredSection id="agenda-desa-section">
              <AgendaSection />
            </DeferredSection>
          </div>
        </div>

        {/* 5. LIGHT ALABASTER SHEET #2 (#F2F2EE) dengan Curved Top Notch — Pengumuman + UMKM + Pusat Aspirasi */}
        <div className="relative z-30 -mt-[48px] sm:-mt-[56px]">
          <CurvedSheetNotch fill="#F2F2EE" />
          <div className="relative overflow-hidden bg-[#F2F2EE] text-[#141514] rounded-t-[36px] sm:rounded-t-[48px] pt-10 sm:pt-14 pb-16 sm:pb-24">
            <VillageRuralSilhouette variant="light" />
            <div className="relative z-10">
              <DeferredSection id="pengumuman-desa">
                <AnnouncementSection />
              </DeferredSection>
              <div className="mx-auto max-w-[1320px] px-4 sm:px-8 lg:px-10">
                <div className="border-t border-black/[0.07]" />
              </div>
              <DeferredSection id="umkm-desa">
                <UmkmSection />
              </DeferredSection>
              <div className="mx-auto max-w-[1320px] px-4 sm:px-8 lg:px-10">
                <div className="border-t border-black/[0.07]" />
              </div>
              <div className="pt-8 sm:pt-12">
                <DeferredSection id="hub-warga">
                  <CitizenHubSection />
                </DeferredSection>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* 6. PARTNER LOGO MARQUEE + ARCHITECTURAL DARK FOOTER (#111211) */}
      <div className="relative z-30 bg-[#F2F2EE]">
        <Footer />
      </div>
    </div>
  );
}
