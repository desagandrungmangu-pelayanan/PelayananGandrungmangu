'use client';

import React from 'react';
import Link from 'next/link';
import { motion } from 'framer-motion';
import {
  ArrowUpRight,
  Calendar,
  FileText,
  ShieldCheck,
  Send,
  CheckCircle2,
  ClipboardCheck,
} from 'lucide-react';
import { AgendaDesaPublicView } from '@/components/agenda/AgendaDesaPublicView';
import { EASE_LUXE, VIEWPORT_ONCE } from './motion-variants';
import { KineticHeading, VillageContourOrnament } from '@/components/motion/VillageMotion';

const WORKFLOW_STEPS = [
  {
    num: '01',
    text: 'Pilih layanan surat, cek PBB-P2, atau sampaikan aspirasi secara daring dari ponsel Anda.',
    icon: Send,
  },
  {
    num: '02',
    text: 'Lengkapi data kependudukan (NIK/KK) atau NOP SPPT secara aman tanpa antre di balai desa.',
    icon: FileText,
  },
  {
    num: '03',
    text: 'Perangkat Desa memverifikasi permohonan sesuai tata naskah dinas & register nomor resmi.',
    icon: ClipboardCheck,
  },
  {
    num: '04',
    text: 'Pantau status verifikasi dan agenda kegiatan desa secara transparan dan real-time.',
    icon: ShieldCheck,
  },
  {
    num: '05',
    text: 'Surat selesai siap diambil atau digunakan — seluruh pelayanan dasar gratis Rp 0 tanpa pungli.',
    icon: CheckCircle2,
  },
];

export function AgendaSection() {
  return (
    <section
      id="agenda-desa-section"
      aria-label="Alur Layanan dan Agenda Kegiatan Desa Gandrungmangu"
      className="relative mx-auto max-w-[1320px] px-4 sm:px-8 lg:px-10 pt-8 sm:pt-12 pb-12 sm:pb-16 scroll-mt-24"
    >
      {/* Header dengan KineticHeading */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-10">
        <KineticHeading
          eyebrow="ALUR & AGENDA DESA"
          titleTop="TRANSPARANSI"
          titleBottom="di setiap tahap layanan"
          tone="dark"
        />

        <Link
          href="/pelayanan-desa?tab=agenda-desa"
          className="inline-flex items-center gap-2 self-start sm:self-auto h-10 px-5 rounded-xl bg-white/[0.07] hover:bg-[#B09582] border border-white/15 text-white text-xs font-semibold transition-colors"
        >
          <Calendar className="h-3.5 w-3.5" />
          <span>Kalender Lengkap</span>
          <ArrowUpRight className="h-3.5 w-3.5" />
        </Link>
      </div>

      {/* Split Layout: Kiri Vertical Numbered Timeline 01-05 | Kanan Agenda Kegiatan Desa */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        {/* KIRI (5 cols): Timeline 01-05 */}
        <div className="lg:col-span-5 space-y-0">
          {WORKFLOW_STEPS.map((step, idx) => {
            const Icon = step.icon;
            const isLast = idx === WORKFLOW_STEPS.length - 1;
            return (
              <motion.div
                key={step.num}
                initial={{ opacity: 0, x: -14 }}
                whileInView={{ opacity: 1, x: 0 }}
                viewport={VIEWPORT_ONCE}
                transition={{ duration: 0.5, delay: idx * 0.06, ease: EASE_LUXE }}
                className="flex items-start gap-4 sm:gap-5"
              >
                <div className="flex flex-col items-center shrink-0">
                  <div className="relative h-14 w-14 rounded-2xl bg-[#1C1D1C] border border-white/10 flex items-center justify-center text-white/85 shadow-sm">
                    <span className="absolute top-1.5 left-2 font-mono text-[9px] text-[#9C9D97]">
                      {step.num}
                    </span>
                    <Icon className="h-5 w-5 text-[#B09582] mt-1.5" />
                  </div>
                  {!isLast && <div className="w-px h-7 bg-white/15 my-1.5" />}
                </div>

                <p className="pt-2.5 text-sm sm:text-[15px] text-white/90 leading-relaxed">
                  {step.text}
                </p>
              </motion.div>
            );
          })}
        </div>

        {/* KANAN (7 cols): Panel Agenda Kegiatan Desa */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={VIEWPORT_ONCE}
          transition={{ duration: 0.65, ease: EASE_LUXE }}
          className="group relative overflow-hidden lg:col-span-7 rounded-[28px] bg-[#1A1B1A] border border-white/10 p-5 sm:p-6 space-y-4 shadow-2xl"
        >
          <VillageContourOrnament variant="dark" pattern="rings" />
          <div className="flex items-center justify-between border-b border-white/10 pb-3.5">
            <div>
              <p className="font-mono text-[10px] uppercase tracking-[0.18em] text-[#B09582]">
                [JADWAL RESMI]
              </p>
              <h3 className="text-base sm:text-lg font-bold text-white mt-0.5">
                Agenda Kegiatan Desa Gandrungmangu
              </h3>
            </div>
            <Link
              href="/pelayanan-desa?tab=agenda-desa"
              className="h-9 w-9 rounded-full bg-white text-[#111211] hover:bg-[#B09582] hover:text-white flex items-center justify-center transition-colors shrink-0"
              aria-label="Lihat semua agenda"
            >
              <ArrowUpRight className="h-4 w-4" />
            </Link>
          </div>

          <div className="rounded-2xl bg-[#F2F2EE] text-[#141514] p-3.5 sm:p-4">
            <AgendaDesaPublicView isLanding={true} />
          </div>

          <p className="text-[11px] text-[#9C9D97]">
            * Terintegrasi langsung dengan jadwal kedinasan &amp; kemasyarakatan Pemerintah Desa Gandrungmangu.
          </p>
        </motion.div>
      </div>
    </section>
  );
}
