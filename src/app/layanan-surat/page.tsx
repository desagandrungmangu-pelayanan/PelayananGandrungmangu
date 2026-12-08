'use client';

import Link from 'next/link';
import { Header } from '@/components/landing/Header';
import { Footer } from '@/components/landing/Footer';
import { KineticHeading, VillageContourOrnament } from '@/components/motion/VillageMotion';
import { BackgroundPattern } from '@/components/landing/BackgroundPattern';
import { Badge } from '@/components/ui/badge';
import { FileText } from 'lucide-react';
import { LetterService } from '@/app/(main)/layanan-surat/_components/letter-service';
import { TrackTicket } from '@/app/(main)/layanan-surat/_components/track-ticket';

export default function LayananSuratPage() {
  return (
    <div className="relative flex flex-col min-h-screen bg-[#F2F2EE] dark:bg-[#0B0C0B] text-slate-900 dark:text-slate-100 overflow-x-hidden pt-24 sm:pt-28 font-sans transition-colors duration-300">
      <BackgroundPattern />
      <Header />

      <main className="relative flex-1 container mx-auto px-3 sm:px-4 py-6 sm:py-10 md:py-12 max-w-7xl">
        {/* PAGE HEADER — EDITORIAL OBSIDIAN HERO */}
        <div className="group relative overflow-hidden rounded-[26px] sm:rounded-[32px] bg-[#111211] text-white border border-white/[0.08] p-6 sm:p-8 md:p-10 mb-8 sm:mb-10 shadow-[0_20px_50px_-22px_rgba(17,18,17,0.5)]">
          <VillageContourOrnament variant="sage" pattern="contour" />
          <div className="relative z-10">
            <KineticHeading
              eyebrow="ADMINISTRASI DIGITAL DESA"
              titleTop="LAYANAN SURAT MANDIRI"
              titleBottom="cepat, mudah & transparan"
              subtitle="Ajukan berbagai jenis surat keterangan resmi Desa Gandrungmangu secara mandiri dari rumah dan pantau progresnya secara online."
              tone="dark"
              align="center"
            />
          </div>
        </div>

        {/* CONTENT */}
        <div className="space-y-8 sm:space-y-10">
          <TrackTicket />
          <LetterService />
        </div>
      </main>

      {/* OFFICIAL PORTAL FOOTER */}
      <Footer />
    </div>
  );
}
