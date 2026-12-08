'use client';

import React from 'react';
import { Header } from '@/components/landing/Header';
import { Footer } from '@/components/landing/Footer';
import { KineticHeading, VillageContourOrnament } from '@/components/motion/VillageMotion';
import { BackgroundPattern } from '@/components/landing/BackgroundPattern';
import { MessageSquareWarning } from 'lucide-react';
import { ComplaintSystem } from '@/app/(main)/pengaduan/_components/complaint-system';

export default function PengaduanPage() {
  return (
    <div className="relative flex min-h-screen flex-col bg-[#F2F2EE] text-slate-900 overflow-x-hidden font-sans">
      <BackgroundPattern />
      <Header />

      <main className="relative flex-1 pt-24 sm:pt-28 pb-16 sm:pb-20">
        {/* PAGE HERO — EDITORIAL OBSIDIAN BANNER */}
        <section className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8 pt-2 sm:pt-4 pb-8 sm:pb-10">
          <div className="group relative overflow-hidden rounded-[26px] sm:rounded-[32px] bg-[#111211] text-white border border-white/[0.08] p-6 sm:p-8 md:p-10 shadow-[0_20px_50px_-22px_rgba(17,18,17,0.5)]">
            <VillageContourOrnament variant="sage" pattern="rings" />
            <div className="relative z-10">
              <KineticHeading
                eyebrow="ASPIRASI & PENGADUAN WARGA"
                titleTop="PENGADUAN WARGA"
                titleBottom="didengar & ditindaklanjuti"
                subtitle="Sampaikan aspirasi, keluhan, dan masukan Anda secara langsung demi transparansi dan kemajuan Desa Gandrungmangu."
                tone="dark"
                align="center"
              />
            </div>
          </div>
        </section>

        {/* CONTENT */}
        <section className="mx-auto max-w-7xl px-3 sm:px-6 lg:px-8">
          <ComplaintSystem />
        </section>
      </main>

      <Footer />
    </div>
  );
}
