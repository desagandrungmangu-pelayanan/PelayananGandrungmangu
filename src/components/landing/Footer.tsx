'use client';

import React, { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import {
  Mail,
  MapPin,
  Phone,
  Clock3,
  ArrowUpRight,
  Shield,
  ChevronLeft,
  ChevronRight,
} from 'lucide-react';
import { useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { doc } from 'firebase/firestore';
import { FooterLogosInfo, SocialLinksInfo } from '@/lib/types';
import { useVillageIdentity } from '@/lib/village-identity';
import { VisitorCounter } from './VisitorCounter';

const DEFAULT_FACEBOOK_URL =
  'https://www.facebook.com/Desa%20Gandrungmangu%2CGandrungmangu%2CCilacap/?locale=id_ID';
const DEFAULT_INSTAGRAM_URL = 'https://www.instagram.com/desa_gandrungmangu/';
const DEFAULT_YOUTUBE_URL = 'https://www.youtube.com/@Mascamat.Gandrungmangu';

function InstagramLogo({ className = 'h-3.5 w-3.5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" className={className} aria-hidden="true">
      <rect width="20" height="20" x="2" y="2" rx="5" ry="5" />
      <path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z" />
      <line x1="17.5" x2="17.51" y1="6.5" y2="6.5" />
    </svg>
  );
}

function FacebookLogo({ className = 'h-3.5 w-3.5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M13.5 22v-8.2h2.75l.41-3.2H13.5V8.55c0-.93.26-1.56 1.59-1.56h1.7V4.12c-.29-.04-1.3-.12-2.48-.12-2.45 0-4.13 1.5-4.13 4.25v2.35H7.4v3.2h2.78V22h3.32z" />
    </svg>
  );
}

function YouTubeLogo({ className = 'h-3.5 w-3.5' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" className={className} aria-hidden="true">
      <path d="M21.58 7.19a2.75 2.75 0 0 0-1.94-1.95C17.93 4.78 12 4.78 12 4.78s-5.93 0-7.64.46a2.75 2.75 0 0 0-1.94 1.95A28.7 28.7 0 0 0 2 12a28.7 28.7 0 0 0 .42 4.81 2.75 2.75 0 0 0 1.94 1.95c1.71.46 7.64.46 7.64.46s5.93 0 7.64-.46a2.75 2.75 0 0 0 1.94-1.95A28.7 28.7 0 0 0 22 12a28.7 28.7 0 0 0-.42-4.81zM10 15.15V8.85L15.45 12 10 15.15z" />
    </svg>
  );
}

type PartnerLogoItem = {
  id: string;
  url: string;
  name: string;
  link?: string;
};

function PartnerLogoMarquee({ logos }: { logos: PartnerLogoItem[] }) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const isPausedRef = useRef(false);
  const manualPauseTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [isHovered, setIsHovered] = useState(false);

  // Gandakan minimal 2 set penuh (cukup mengisi layar lebar) agar loop kiri seamless
  const baseRepeats = Math.max(2, Math.ceil(8 / Math.max(1, logos.length)));
  const singleHalf = Array.from({ length: baseRepeats }).flatMap((_, rIdx) =>
    logos.map((logo, lIdx) => ({
      ...logo,
      renderKey: `${logo.id}-r${rIdx}-i${lIdx}`,
    }))
  );
  const loopItems = [
    ...singleHalf.map((it) => ({ ...it, renderKey: `a-${it.renderKey}` })),
    ...singleHalf.map((it) => ({ ...it, renderKey: `b-${it.renderKey}` })),
  ];

  useEffect(() => {
    const el = trackRef.current;
    if (!el || logos.length === 0) return;

    const prefersReduced =
      typeof window !== 'undefined' &&
      window.matchMedia &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReduced) return;

    let rafId = 0;
    let lastTime = performance.now();
    const speedPxPerSec = 36; // gerak halus otomatis ke kiri

    const step = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      if (!isPausedRef.current && el.scrollWidth > el.clientWidth) {
        el.scrollLeft += speedPxPerSec * dt;
        const halfWidth = el.scrollWidth / 2;
        if (el.scrollLeft >= halfWidth) {
          el.scrollLeft -= halfWidth;
        }
      }
      rafId = requestAnimationFrame(step);
    };

    rafId = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(rafId);
      if (manualPauseTimerRef.current) clearTimeout(manualPauseTimerRef.current);
    };
  }, [logos.length]);

  const handleManualScroll = (direction: 'left' | 'right') => {
    const el = trackRef.current;
    if (!el) return;

    isPausedRef.current = true;
    if (manualPauseTimerRef.current) clearTimeout(manualPauseTimerRef.current);

    const halfWidth = el.scrollWidth / 2;
    const stepPx = 190;

    if (direction === 'left') {
      if (el.scrollLeft <= stepPx && halfWidth > 0) {
        el.scrollLeft += halfWidth;
      }
      el.scrollBy({ left: -stepPx, behavior: 'smooth' });
    } else {
      if (halfWidth > 0 && el.scrollLeft >= halfWidth - stepPx) {
        el.scrollLeft -= halfWidth;
      }
      el.scrollBy({ left: stepPx, behavior: 'smooth' });
    }

    manualPauseTimerRef.current = setTimeout(() => {
      if (!isHovered) isPausedRef.current = false;
    }, 1800);
  };

  return (
    <div className="mx-auto max-w-[1320px] px-4 sm:px-8 lg:px-10 pb-4 sm:pb-5">
      <div
        onMouseEnter={() => {
          setIsHovered(true);
          isPausedRef.current = true;
        }}
        onMouseLeave={() => {
          setIsHovered(false);
          isPausedRef.current = false;
        }}
        className="relative rounded-[22px] bg-[#FAF9F6] dark:bg-[#181918] border border-black/[0.07] dark:border-white/10 px-3 sm:px-4 py-3 shadow-[0_8px_24px_-14px_rgba(20,21,20,0.08)] flex items-center gap-2 sm:gap-3"
      >
        {/* Tombol Panah Kiri */}
        <button
          type="button"
          onClick={() => handleManualScroll('left')}
          aria-label="Geser logo ke kiri"
          className="h-9 w-9 rounded-full bg-white dark:bg-[#232423] hover:bg-[#111211] hover:text-white dark:hover:bg-[#B09582] dark:hover:text-[#111211] border border-stone-200/90 dark:border-white/10 text-[#141514] dark:text-white flex items-center justify-center shrink-0 transition-all shadow-2xs cursor-pointer"
        >
          <ChevronLeft className="h-4 w-4" />
        </button>

        {/* Track Logo Bergerak Otomatis ke Kiri */}
        <div className="relative flex-1 min-w-0 overflow-hidden">
          <div className="pointer-events-none absolute inset-y-0 left-0 w-8 bg-gradient-to-r from-[#FAF9F6] dark:from-[#181918] to-transparent z-10" />
          <div className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-[#FAF9F6] dark:from-[#181918] to-transparent z-10" />

          <div
            ref={trackRef}
            className="flex items-center gap-3 sm:gap-4 overflow-x-auto no-scrollbar py-0.5"
          >
            {loopItems.map((logo) => {
              const cardContent = (
                <div className="h-12 sm:h-14 w-32 sm:w-36 rounded-xl bg-white dark:bg-white/[0.05] border border-stone-200/75 dark:border-white/10 px-3 py-2 flex items-center justify-center shrink-0 hover:border-[#B09582]/60 transition-colors">
                  <div className="relative h-8 sm:h-9 w-full">
                    <Image
                      src={logo.url}
                      alt={logo.name}
                      fill
                      sizes="144px"
                      className="object-contain"
                    />
                  </div>
                </div>
              );

              return logo.link ? (
                <a
                  key={logo.renderKey}
                  href={logo.link}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={logo.name}
                  className="shrink-0"
                >
                  {cardContent}
                </a>
              ) : (
                <div key={logo.renderKey} title={logo.name} className="shrink-0">
                  {cardContent}
                </div>
              );
            })}
          </div>
        </div>

        {/* Tombol Panah Kanan */}
        <button
          type="button"
          onClick={() => handleManualScroll('right')}
          aria-label="Geser logo ke kanan"
          className="h-9 w-9 rounded-full bg-white dark:bg-[#232423] hover:bg-[#111211] hover:text-white dark:hover:bg-[#B09582] dark:hover:text-[#111211] border border-stone-200/90 dark:border-white/10 text-[#141514] dark:text-white flex items-center justify-center shrink-0 transition-all shadow-2xs cursor-pointer"
        >
          <ChevronRight className="h-4 w-4" />
        </button>
      </div>
    </div>
  );
}

export function Footer() {
  const firestore = useFirestore();
  const { identity } = useVillageIdentity();

  const footerLogosRef = useMemoFirebase(() => {
    if (!firestore) return null;
    return doc(firestore, 'footerLogos', 'default');
  }, [firestore]);
  const { data: footerLogosData } = useDoc<FooterLogosInfo>(footerLogosRef, {
    suppressGlobalError: true,
  });

  const socialLinksRef = useMemoFirebase(() => {
    if (!firestore) return null;
    return doc(firestore, 'villageProfile', 'socialLinks');
  }, [firestore]);
  const { data: socialLinksData } = useDoc<SocialLinksInfo>(socialLinksRef, {
    suppressGlobalError: true,
  });

  const fbUrl = socialLinksData?.facebook || DEFAULT_FACEBOOK_URL;
  const igUrl = socialLinksData?.instagram || DEFAULT_INSTAGRAM_URL;
  const ytUrl = socialLinksData?.youtube || DEFAULT_YOUTUBE_URL;

  const isSafeImgUrl = (u?: string) => Boolean(u && /^(https?:\/\/|\/)/.test(u.trim()));

  const partnerLogos: PartnerLogoItem[] = (() => {
    if (footerLogosData?.items && footerLogosData.items.length > 0) {
      return footerLogosData.items
        .filter((logo) => isSafeImgUrl(logo?.url))
        .map((logo, idx) => ({
          id: logo.id || String(idx),
          url: logo.url.trim(),
          name: logo.name || `Mitra Desa ${idx + 1}`,
          link: '',
        }));
    }
    const legacy: PartnerLogoItem[] = [];
    if (isSafeImgUrl(footerLogosData?.logo1Url)) legacy.push({ id: '1', url: footerLogosData!.logo1Url!.trim(), name: 'Mitra 1', link: footerLogosData?.logo1Link });
    if (isSafeImgUrl(footerLogosData?.logo2Url)) legacy.push({ id: '2', url: footerLogosData!.logo2Url!.trim(), name: 'Mitra 2', link: footerLogosData?.logo2Link });
    if (isSafeImgUrl(footerLogosData?.logo3Url)) legacy.push({ id: '3', url: footerLogosData!.logo3Url!.trim(), name: 'Mitra 3', link: footerLogosData?.logo3Link });
    if (isSafeImgUrl(footerLogosData?.logo4Url)) legacy.push({ id: '4', url: footerLogosData!.logo4Url!.trim(), name: 'Mitra 4', link: footerLogosData?.logo4Link });
    return legacy;
  })();

  const socialChannels = [
    { label: 'Instagram', href: igUrl, icon: InstagramLogo },
    { label: 'Facebook', href: fbUrl, icon: FacebookLogo },
    { label: 'YouTube', href: ytUrl, icon: YouTubeLogo },
  ];

  return (
    <div className="relative z-20 w-full mt-auto">
      {/* Strip Logo Mitra Bergerak Otomatis ke Kiri di Atas Kartu Footer */}
      {partnerLogos.length > 0 && <PartnerLogoMarquee logos={partnerLogos} />}

      <footer className="w-full bg-[#111211] text-white border-t border-white/[0.08] rounded-t-[28px] sm:rounded-t-[36px] overflow-hidden">
        <div className="mx-auto max-w-[1320px] px-4 sm:px-8 lg:px-10 pt-9 sm:pt-11 pb-6">
          {/* Main Compact Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-7 lg:gap-8 pb-7 border-b border-white/10">
            {/* Brand & Kontak (4 cols) */}
            <div className="lg:col-span-4 space-y-3.5">
              <Link href="/" className="inline-block group">
                <p className="font-display text-[10px] tracking-[0.34em] uppercase text-[#B09582]">
                  {identity.sebutanDesa || 'DESA'}
                </p>
                <p className="font-display text-xl sm:text-2xl tracking-[0.18em] uppercase text-white mt-0.5 leading-none">
                  {identity.namaDesa || 'GANDRUNGMANGU'}
                </p>
              </Link>

              <p className="text-xs text-[#9C9D97] leading-relaxed max-w-sm">
                Portal resmi pelayanan publik mandiri, transparansi pemerintahan, dan pusat data Pemerintah {identity.sebutanDesa} {identity.namaDesa}.
              </p>

              <div className="space-y-1.5 text-[11.5px] text-[#B8B9B3] pt-0.5">
                <p className="flex items-start gap-2">
                  <MapPin className="h-3.5 w-3.5 text-[#B09582] shrink-0 mt-0.5" />
                  <span className="leading-snug">{identity.alamatDesa || identity.alamatKantor || 'Jalan Raya No.101, Desa Gandrungmangu, Kec. Gandrungmangu, Kab. Cilacap, Jawa Tengah 53254'}</span>
                </p>
                <p className="flex items-center gap-2">
                  <Clock3 className="h-3.5 w-3.5 text-[#B09582] shrink-0" />
                  <span>{identity.jamLayanan || 'Senin–Jumat, 08.00–16.00 WIB'}</span>
                </p>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                  <span className="inline-flex items-center gap-1.5">
                    <Phone className="h-3.5 w-3.5 text-[#B09582] shrink-0" />
                    <span>{identity.teleponDesa}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Mail className="h-3.5 w-3.5 text-[#B09582] shrink-0" />
                    <span>{identity.emailDesa}</span>
                  </span>
                </div>
              </div>
            </div>

            {/* Kolom 1: Layanan Publik (2 cols) */}
            <div className="lg:col-span-2 space-y-2.5">
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#B09582]">
                [LAYANAN]
              </p>
              <ul className="space-y-2 text-xs text-[#B8B9B3]">
                {[
                  { href: '/layanan-surat/', label: 'Layanan Surat' },
                  { href: '/#pbb-section', label: 'Cek PBB-P2' },
                  { href: '/pengaduan/', label: 'Pengaduan Warga' },
                  { href: '/nomor-penting/', label: 'Kontak Siaga' },
                  { href: '/pelayanan-desa/', label: 'Semua Layanan' },
                ].map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="hover:text-white transition-colors">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Kolom 2: Transparansi & Profil (2 cols) */}
            <div className="lg:col-span-2 space-y-2.5">
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#B09582]">
                [PROFIL &amp; DATA]
              </p>
              <ul className="space-y-2 text-xs text-[#B8B9B3]">
                {[
                  { href: '/profil-desa/', label: 'Profil Desa' },
                  { href: '/statistik/', label: 'Statistik BPS 2025' },
                  { href: '/BeritaDesa/', label: 'Warta Desa' },
                  { href: '/pengumuman/', label: 'Pengumuman' },
                  { href: '/umkm-dan-industri-kreatif/', label: 'Etalase UMKM' },
                ].map((link) => (
                  <li key={link.href}>
                    <Link href={link.href} className="hover:text-white transition-colors">
                      {link.label}
                    </Link>
                  </li>
                ))}
              </ul>
            </div>

            {/* Kolom 3: Kanal Resmi + Kartu Pengunjung + Portal Admin (4 cols) */}
            <div className="lg:col-span-4 space-y-3">
              <p className="font-mono text-[10px] uppercase tracking-[0.2em] text-[#B09582]">
                [KANAL RESMI &amp; STATISTIK]
              </p>

              {/* 3 Tombol Sosial Media Sejajar dengan Logo */}
              <div className="grid grid-cols-3 gap-2">
                {socialChannels.map((soc) => {
                  const Icon = soc.icon;
                  return (
                    <a
                      key={soc.label}
                      href={soc.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="group inline-flex items-center justify-center gap-1.5 px-2.5 py-2 rounded-xl bg-white/[0.05] hover:bg-[#B09582] border border-white/10 text-[11px] font-medium text-white transition-all whitespace-nowrap"
                    >
                      <Icon className="h-3.5 w-3.5 text-[#E5CFC0] group-hover:text-[#111211] transition-colors shrink-0" />
                      <span>{soc.label}</span>
                    </a>
                  );
                })}
              </div>

              {/* Kartu Statistik Pengunjung Ringkas & Presisi */}
              <VisitorCounter />

              {/* Portal Admin & Manajemen */}
              <Link
                href="/login/"
                className="group flex items-center justify-between w-full px-3.5 py-2 rounded-xl bg-white/[0.03] hover:bg-white/[0.08] border border-white/[0.08] text-xs text-[#C7C6C0] hover:text-white transition-all"
              >
                <span className="inline-flex items-center gap-2">
                  <Shield className="h-3.5 w-3.5 text-[#B09582]" />
                  <span>Portal Admin &amp; Manajemen</span>
                </span>
                <ArrowUpRight className="h-3.5 w-3.5 text-[#9C9D97] group-hover:text-[#E5CFC0] transition-colors" />
              </Link>
            </div>
          </div>

          {/* Bottom Bar Efisien */}
          <div className="pt-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11px] text-[#787974]">
            <p className="text-center sm:text-left">
              © {new Date().getFullYear()} Pemerintah {identity.sebutanDesa} {identity.namaDesa}, Kec. {identity.namaKecamatan}, Kab. {identity.namaKabupaten}.
            </p>
            <p className="font-mono uppercase tracking-[0.14em] text-[#9C9D97] whitespace-nowrap">
              Kode Wilayah {identity.kodeDesa || '33.01.10.2007'}
            </p>
          </div>
        </div>
      </footer>
    </div>
  );
}
