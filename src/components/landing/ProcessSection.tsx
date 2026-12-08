'use client';

import React from 'react';
import { motion } from 'framer-motion';
import { FileSearch, UserCheck, ShieldCheck, Download, ArrowRight } from 'lucide-react';
import Link from 'next/link';

const steps = [
  {
    number: '01',
    title: 'PILIH JENIS SURAT',
    desc: 'Tentukan jenis administrasi surat pengantar yang Anda butuhkan melalui anjungan portal.',
    icon: FileSearch,
  },
  {
    number: '02',
    title: 'LENGKAPI IDENTITAS',
    desc: 'Isi formulir NIK dan lampiran pendukung secara aman, terlindungi, dan terenkripsi.',
    icon: UserCheck,
  },
  {
    number: '03',
    title: 'VERIFIKASI SISTEM',
    desc: 'Data diperiksa dan dicocokkan otomatis dengan basis data kependudukan resmi desa.',
    icon: ShieldCheck,
  },
  {
    number: '04',
    title: 'SURAT SIAP DIAMBIL',
    desc: 'Dokumen bertandatangan resmi siap diambil di kantor Balai Desa Gandrungmangu.',
    icon: Download,
  },
];

export function ProcessSection() {
  return (
    <section id="alur-surat" className="relative mx-auto max-w-7xl px-5 sm:px-8 lg:px-12 py-10 sm:py-16 lg:py-4 lg:min-h-screen lg:flex lg:flex-col lg:justify-center scroll-mt-0 snap-section">
      {/* ─── SECTION HEADER BERSIH & ELEGAN ─── */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.7, ease: [0.16, 1, 0.3, 1] }}
        className="text-center max-w-3xl mx-auto space-y-1.5 mb-5 sm:mb-6"
      >
        <span className="text-[10px] sm:text-xs font-sans font-semibold uppercase tracking-[0.25em] text-slate-400">
          PROSES PELAYANAN CEPAT
        </span>
        <h2 className="font-display font-light text-2xl xs:text-3xl sm:text-4xl uppercase tracking-[0.12em] text-slate-900 leading-tight">
          ALUR PENGURUSAN SURAT
        </h2>
        <p className="font-display font-light text-sm sm:text-lg uppercase tracking-[0.08em] text-slate-600">
          4 Langkah Mudah Pelayanan Mandiri Warga
        </p>
        <div className="w-12 h-[1px] bg-slate-300 mx-auto mt-2" />
      </motion.div>

      {/* 4 Step Cards Timeline Kompak */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 lg:gap-5">
        {steps.map((step, idx) => {
          const Icon = step.icon;
          return (
            <motion.div
              key={step.number}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              transition={{ duration: 0.6, delay: idx * 0.05, ease: [0.16, 1, 0.3, 1] }}
              className="group relative flex flex-col justify-between rounded-2xl bg-white border border-slate-200/80 p-4 sm:p-5 shadow-[0_4px_20px_rgba(0,0,0,0.02)] hover:shadow-[0_12px_30px_rgba(0,0,0,0.06)] hover:-translate-y-1 transition-all duration-300"
            >
              <div>
                {/* Step Number in Fraunces Serif */}
                <div className="flex items-center justify-between mb-4">
                  <span className="font-display text-3xl sm:text-4xl font-light text-stone-300 group-hover:text-slate-900 transition-colors tracking-wide">
                    {step.number}
                  </span>
                  <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-stone-100 text-slate-900 group-hover:bg-slate-900 group-hover:text-white transition-colors">
                    <Icon className="h-4 w-4" />
                  </div>
                </div>

                <h3 className="font-display text-sm sm:text-base font-normal tracking-[0.08em] uppercase text-slate-900">
                  {step.title}
                </h3>
                <p className="mt-1 text-xs text-slate-500 leading-relaxed font-sans">
                  {step.desc}
                </p>
              </div>

              {/* Bottom Decorative Dash */}
              <div className="mt-4 pt-3 border-t border-slate-100 flex items-center justify-between">
                <span className="text-[9.5px] font-sans font-semibold uppercase tracking-[0.16em] text-slate-400">
                  Tahap {idx + 1} / 4
                </span>
                <span className="w-6 h-[1px] bg-slate-200 group-hover:bg-slate-900 transition-colors" />
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* CTA Button Underline Link */}
      <div className="mt-6 text-center">
        <Link
          href="/layanan-surat/"
          className="inline-flex items-center gap-2 border-b border-slate-900 hover:border-slate-500 text-xs sm:text-xs font-sans font-semibold uppercase tracking-[0.2em] text-slate-900 pb-1 transition-all group"
        >
          <span>MULAI AJUKAN SURAT SEKARANG</span>
          <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-1.5 transition-transform" />
        </Link>
      </div>
    </section>
  );
}
