'use client';

import React from 'react';
import Link from 'next/link';
import { FileText, Receipt, MessageSquareWarning, PhoneCall, ArrowUpRight } from 'lucide-react';

const QUICK_ACTIONS = [
  {
    href: '/layanan-surat/',
    title: 'Ajukan Surat Online',
    desc: 'Surat pengantar & keterangan 24 jam',
    icon: FileText,
    accent: 'bg-[#B09582]/10 text-[#B09582] dark:bg-cyan-500/15 dark:text-[#B09582]',
  },
  {
    href: '/#pbb-section',
    title: 'Cek Pajak PBB-P2',
    desc: 'Periksa tagihan & status lunas NOP',
    icon: Receipt,
    accent: 'bg-amber-500/12 text-amber-700 dark:bg-amber-400/15 dark:text-amber-300',
  },
  {
    href: '/pengaduan/',
    title: 'Pengaduan Warga',
    desc: 'Sampaikan laporan & aspirasi rahasia',
    icon: MessageSquareWarning,
    accent: 'bg-rose-500/10 text-rose-700 dark:bg-rose-400/15 dark:text-rose-300',
  },
  {
    href: '/nomor-penting/',
    title: 'Kontak Siaga Desa',
    desc: 'Nomor pelayanan, bidan & darurat',
    icon: PhoneCall,
    accent: 'bg-emerald-600/10 text-emerald-700 dark:bg-emerald-400/15 dark:text-emerald-300',
  },
];

export function QuickActionDock() {
  return (
    <section
      aria-label="Pintasan Layanan Utama Warga"
      className="relative z-30 mx-auto max-w-7xl px-3 sm:px-5 lg:px-8 -mt-6 sm:-mt-9 mb-4 sm:mb-6"
    >
      <div className="rounded-2xl bg-white dark:bg-[#161716] border border-[#141514]/10 dark:border-white/10 shadow-[0_14px_38px_-10px_rgba(6,30,43,0.14)] dark:shadow-[0_18px_42px_-10px_rgba(0,0,0,0.6)] p-2 sm:p-2.5">
        <div className="grid grid-cols-2 lg:grid-cols-4 divide-y sm:divide-y-0 lg:divide-x divide-slate-200/75 dark:divide-white/10">
          {QUICK_ACTIONS.map((item) => {
            const Icon = item.icon;
            return (
              <Link
                key={item.href}
                href={item.href}
                className="group flex items-center gap-3 p-3 sm:p-3.5 rounded-xl hover:bg-[#F3F8FA] dark:hover:bg-white/[0.04] transition-colors duration-200"
              >
                <div className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 transition-transform duration-200 group-hover:scale-105 ${item.accent}`}>
                  <Icon className="h-4.5 w-4.5" />
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between gap-1">
                    <span className="text-xs sm:text-[13px] font-bold text-[#141514] dark:text-white truncate group-hover:text-[#B09582] dark:group-hover:text-[#B09582] transition-colors">
                      {item.title}
                    </span>
                    <ArrowUpRight className="h-3.5 w-3.5 text-slate-400 group-hover:text-[#B09582] dark:group-hover:text-[#B09582] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-all shrink-0 hidden sm:block" />
                  </div>
                  <p className="text-[11px] text-slate-500 dark:text-slate-400 line-clamp-1 mt-0.5">
                    {item.desc}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>
      </div>
    </section>
  );
}
