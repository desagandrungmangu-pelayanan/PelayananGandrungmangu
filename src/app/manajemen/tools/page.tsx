'use client';

import React from 'react';
import Link from 'next/link';
import {
  Wrench,
  RefreshCw,
  FileCode2,
  ArrowRight,
} from 'lucide-react';

const TOOLS = [
  {
    href: '/manajemen/tools/konverter-berkas',
    title: 'Konverter, Kompresor & PDF Studio',
    desc: 'Konversi PDF ke JPG/PNG/Excel/Word/TXT, kompres PDF & gambar, pisah/gabung/edit PDF (TTD & stempel), Excel/CSV/ZIP + live preview.',
    badge: 'Offline • Multi-Format',
    icon: RefreshCw,
  },
  {
    href: '/manajemen/tools/mineru',
    title: 'Marker / MinerU',
    desc: 'Ubah PDF laporan, Perdes, DOCX, dan Excel menjadi Markdown (.md) & JSON terstruktur siap olah AI.',
    badge: 'Smart Parser & MinerU API',
    icon: FileCode2,
  },
];

export default function ManajemenToolsHubPage() {
  return (
    <div className="space-y-5">
      <div className="rounded-[20px] sm:rounded-[22px] bg-gradient-to-br from-[#111211] via-[#0A3A4A] to-[#111211] text-white p-5 sm:p-7 border border-cyan-400/15 shadow-sm">
        <div className="space-y-1.5 max-w-2xl">
          <div className="inline-flex items-center gap-2 text-[11px] font-semibold text-[#B09582]">
            <Wrench className="h-3.5 w-3.5 text-[#f4c430]" />
            <span>Workspace Utilitas Operasional Pemdes</span>
          </div>
          <h1 className="text-xl sm:text-3xl font-display font-semibold tracking-tight text-white">
            Pusat Tools Digital Desa Gandrungmangu
          </h1>
          <p className="text-xs sm:text-sm text-cyan-100/80 leading-relaxed">
            Kumpulan alat bantu kerja harian aparatur desa yang ringan dan cepat — konversi &amp; kompresi berkas, edit PDF, hingga ekstraksi Markdown terstruktur.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {TOOLS.map((tool) => (
          <Link
            key={tool.href}
            href={tool.href}
            className="group rounded-[20px] bg-white dark:bg-[#161716] border border-slate-200/80 dark:border-white/10 hover:border-[#B09582] dark:hover:border-cyan-400/50 p-5 flex flex-col justify-between gap-4 shadow-[0_2px_10px_rgba(6,30,43,0.04)] hover:shadow-md transition-all"
          >
            <div className="space-y-3">
              <div className="flex items-center justify-between gap-2">
                <div className="h-10 w-10 rounded-xl bg-[#EEF5F8] dark:bg-cyan-500/15 text-[#B09582] dark:text-[#B09582] flex items-center justify-center group-hover:scale-105 transition-transform">
                  <tool.icon className="h-5 w-5" />
                </div>
                <span className="px-2.5 py-1 rounded-full bg-[#F4F8FA] dark:bg-white/[0.05] border border-slate-200/70 dark:border-white/10 text-[10px] font-semibold text-slate-600 dark:text-slate-300">
                  {tool.badge}
                </span>
              </div>
              <div className="space-y-1">
                <h2 className="text-base font-display font-semibold text-[#141514] dark:text-white group-hover:text-[#B09582] dark:group-hover:text-[#B09582] transition-colors">
                  {tool.title}
                </h2>
                <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                  {tool.desc}
                </p>
              </div>
            </div>

            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#B09582] dark:text-[#B09582] pt-2 border-t border-slate-100 dark:border-white/10">
              <span>Buka Tool</span>
              <ArrowRight className="h-3.5 w-3.5 group-hover:translate-x-1 transition-transform" />
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
