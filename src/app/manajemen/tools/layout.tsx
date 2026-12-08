'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  Wrench,
  RefreshCw,
  FileCode2,
} from 'lucide-react';
import { cn } from '@/lib/utils';

const TOOL_TABS = [
  { href: '/manajemen/tools/konverter-berkas', label: 'Konverter Berkas', shortLabel: 'Konverter', icon: RefreshCw },
  { href: '/manajemen/tools/mineru', label: 'Marker / MinerU', shortLabel: 'MinerU', icon: FileCode2 },
];

export default function ManajemenToolsLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();

  return (
    <div className="w-full max-w-6xl mx-auto px-3 sm:px-6 lg:px-8 pt-4 sm:pt-6 pb-24 md:pb-10 space-y-4 sm:space-y-5 min-w-0">
      {/* Unified Tools Quick-Switcher Bar (Desktop & Mobile) */}
      <div className="rounded-2xl bg-white dark:bg-[#161716] border border-slate-200/80 dark:border-white/10 p-2 sm:p-2.5 shadow-[0_2px_10px_rgba(6,30,43,0.04)]">
        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          <Link
            href="/manajemen/tools"
            className={cn(
              'hidden sm:inline-flex items-center gap-1.5 px-3 py-2 rounded-xl text-xs font-semibold shrink-0 transition-colors',
              pathname === '/manajemen/tools'
                ? 'bg-[#EEF5F8] dark:bg-cyan-500/15 text-[#B09582] dark:text-[#B09582]'
                : 'text-slate-500 hover:text-[#141514] dark:hover:text-white'
            )}
          >
            <Wrench className="h-3.5 w-3.5" />
            <span>Semua Tools</span>
          </Link>

          <div className="hidden sm:block h-5 w-px bg-slate-200 dark:bg-white/10 shrink-0" />

          <div className="flex items-center gap-1.5 flex-1 min-w-0">
            {TOOL_TABS.map((tab) => {
              const isActive = pathname === tab.href || pathname.startsWith(tab.href + '/');
              return (
                <Link
                  key={tab.href}
                  href={tab.href}
                  className={cn(
                    'inline-flex items-center justify-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-xl text-xs font-semibold whitespace-nowrap shrink-0 transition-all',
                    isActive
                      ? 'bg-[#111211] text-white dark:bg-cyan-400 dark:text-[#141514] shadow-xs'
                      : 'text-slate-600 dark:text-slate-300 hover:bg-[#F4F8FA] dark:hover:bg-white/[0.06] hover:text-[#B09582] dark:hover:text-[#B09582]'
                  )}
                >
                  <tab.icon
                    className={cn(
                      'h-3.5 w-3.5 shrink-0',
                      isActive ? 'text-[#f4c430] dark:text-[#141514]' : 'text-slate-400 dark:text-slate-500'
                    )}
                  />
                  <span className="sm:hidden">{tab.shortLabel}</span>
                  <span className="hidden sm:inline">{tab.label}</span>
                </Link>
              );
            })}
          </div>
        </div>
      </div>

      {/* Active Tool Content */}
      <div className="w-full min-w-0">{children}</div>
    </div>
  );
}
