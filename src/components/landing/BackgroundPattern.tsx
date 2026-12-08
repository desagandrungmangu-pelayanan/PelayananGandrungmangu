'use client';

import React from 'react';
import { VillageRuralSilhouette } from '@/components/motion/VillageRuralSilhouette';

export function BackgroundPattern() {
  return (
    <div className="fixed inset-0 z-0 overflow-hidden pointer-events-none select-none" aria-hidden="true">
      {/* 1. Base Canvas: Warm Alabaster #F2F2EE (Light) / Deep Obsidian #0B0C0B (Dark) — tanpa garis patahan */}
      <div className="absolute inset-0 bg-[#F2F2EE] dark:bg-[#0B0C0B] pointer-events-none transition-colors duration-500" />

      {/* 2. Warm Ambient Village Glow Orbs (Warm Sand + Paddy Sage) */}
      <div className="block dark:hidden absolute -top-24 right-[-10%] w-[680px] max-w-[90vw] h-[420px] rounded-full bg-gradient-to-b from-[#B09582]/14 via-[#DFDFD9]/30 to-transparent blur-[120px] pointer-events-none" />
      <div className="block dark:hidden absolute bottom-[12%] left-[-8%] w-[620px] max-w-[88vw] h-[380px] rounded-full bg-gradient-to-t from-[#3F624D]/10 via-[#DFDFD9]/25 to-transparent blur-[120px] pointer-events-none" />
      <div className="hidden dark:block absolute bottom-[22%] left-1/2 -translate-x-1/2 w-[820px] max-w-[92vw] h-[420px] rounded-full bg-gradient-to-t from-[#B09582]/12 via-[#3F624D]/8 to-transparent blur-[140px] pointer-events-none" />

      {/* 3. Subtle Architectural Dot Grid */}
      <div
        className="block dark:hidden absolute inset-0 opacity-[0.025] pointer-events-none"
        style={{
          backgroundImage: `radial-gradient(#141514 1px, transparent 1px)`,
          backgroundSize: '36px 36px',
        }}
      />
      <div
        className="hidden dark:block absolute inset-0 opacity-[0.035] pointer-events-none"
        style={{
          backgroundImage: `radial-gradient(rgba(176, 149, 130, 0.45) 1px, transparent 1px)`,
          backgroundSize: '38px 38px',
        }}
      />

      {/* 3.5. Siluet Awan Tipis (Terang) & Bintang Malam (Gelap) Merata di Setiap Halaman */}
      <VillageRuralSilhouette variant="light" className="block dark:hidden opacity-90" />
      <VillageRuralSilhouette variant="dark" className="hidden dark:block opacity-85" />

      {/* 4. Siluet Pohon & Persawahan Desa Gandrungmangu */}
      <div
        className="absolute bottom-0 left-0 right-0 w-full h-[54vh] sm:h-[62vh] lg:h-[72vh] max-h-[760px] pointer-events-none flex items-end justify-center overflow-hidden"
        style={{
          maskImage:
            'linear-gradient(to top, rgba(0,0,0,1) 50%, rgba(0,0,0,0.88) 78%, rgba(0,0,0,0) 100%)',
          WebkitMaskImage:
            'linear-gradient(to top, rgba(0,0,0,1) 50%, rgba(0,0,0,0.88) 78%, rgba(0,0,0,0) 100%)',
        }}
      >
        <div
          className="block dark:hidden w-full h-full max-w-[2100px] mx-auto opacity-[0.11] bg-no-repeat bg-bottom bg-cover"
          style={{ backgroundImage: "url('/images/gandrungmangu-tree-silhouette-light.webp')" }}
        />
        <div
          className="hidden dark:block w-full h-full max-w-[2100px] mx-auto opacity-[0.11] bg-no-repeat bg-bottom bg-cover"
          style={{ backgroundImage: "url('/images/gandrungmangu-tree-silhouette-dark.webp')" }}
        />
      </div>

      {/* 5. Seamless Horizon Fade into Alabaster / Obsidian */}
      <div className="absolute bottom-0 inset-x-0 h-20 sm:h-28 bg-gradient-to-t from-[#F2F2EE] dark:from-[#0B0C0B] to-transparent pointer-events-none" />
    </div>
  );
}
