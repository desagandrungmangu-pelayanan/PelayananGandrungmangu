'use client';

import React from 'react';
import { cn } from '@/lib/utils';

interface VillageRuralSilhouetteProps {
  variant: 'light' | 'dark';
  className?: string;
}

const NIGHT_STARS: Array<{
  cx: number;
  cy: number;
  r: number;
  fill: string;
  delay: string;
  dur: string;
  sparkle?: boolean;
}> = [
  { cx: 74, cy: 62, r: 1.4, fill: '#FFFFFF', delay: '0s', dur: '3.8s' },
  { cx: 168, cy: 118, r: 2.1, fill: '#E5CFC0', delay: '1.1s', dur: '4.6s', sparkle: true },
  { cx: 255, cy: 48, r: 1.2, fill: '#FFFFFF', delay: '2.2s', dur: '3.4s' },
  { cx: 342, cy: 152, r: 1.5, fill: '#B09582', delay: '0.6s', dur: '5.1s' },
  { cx: 428, cy: 78, r: 1.8, fill: '#FFFFFF', delay: '1.8s', dur: '4.2s' },
  { cx: 512, cy: 196, r: 1.3, fill: '#E5CFC0', delay: '2.9s', dur: '3.9s' },
  { cx: 598, cy: 58, r: 2.2, fill: '#FFFFFF', delay: '0.4s', dur: '4.9s', sparkle: true },
  { cx: 685, cy: 138, r: 1.2, fill: '#B09582', delay: '1.5s', dur: '3.6s' },
  { cx: 772, cy: 84, r: 1.6, fill: '#FFFFFF', delay: '2.6s', dur: '4.4s' },
  { cx: 864, cy: 168, r: 1.4, fill: '#E5CFC0', delay: '0.9s', dur: '4.8s' },
  { cx: 948, cy: 64, r: 2.0, fill: '#E5CFC0', delay: '2.1s', dur: '5.2s', sparkle: true },
  { cx: 1038, cy: 132, r: 1.3, fill: '#FFFFFF', delay: '1.3s', dur: '3.7s' },
  { cx: 1126, cy: 74, r: 1.6, fill: '#FFFFFF', delay: '0.2s', dur: '4.5s' },
  { cx: 122, cy: 294, r: 1.5, fill: '#E5CFC0', delay: '1.7s', dur: '4.3s' },
  { cx: 286, cy: 348, r: 1.2, fill: '#FFFFFF', delay: '0.8s', dur: '3.9s' },
  { cx: 462, cy: 312, r: 1.9, fill: '#FFFFFF', delay: '2.4s', dur: '5.0s', sparkle: true },
  { cx: 642, cy: 374, r: 1.3, fill: '#B09582', delay: '1.2s', dur: '4.1s' },
  { cx: 818, cy: 306, r: 1.6, fill: '#FFFFFF', delay: '0.5s', dur: '4.7s' },
  { cx: 992, cy: 342, r: 1.8, fill: '#E5CFC0', delay: '2.8s', dur: '4.4s' },
  { cx: 1140, cy: 288, r: 1.2, fill: '#FFFFFF', delay: '1.4s', dur: '3.5s' },
  { cx: 196, cy: 486, r: 1.4, fill: '#FFFFFF', delay: '2.0s', dur: '4.6s' },
  { cx: 388, cy: 522, r: 1.7, fill: '#E5CFC0', delay: '0.7s', dur: '5.3s' },
  { cx: 572, cy: 492, r: 1.2, fill: '#FFFFFF', delay: '1.9s', dur: '3.8s' },
  { cx: 748, cy: 534, r: 2.0, fill: '#E5CFC0', delay: '1.0s', dur: '4.9s', sparkle: true },
  { cx: 924, cy: 478, r: 1.3, fill: '#FFFFFF', delay: '2.5s', dur: '4.0s' },
  { cx: 1088, cy: 518, r: 1.5, fill: '#B09582', delay: '0.3s', dur: '4.5s' },
];

/**
 * Siluet tipis bergerak untuk Landing Page:
 * - variant="light": Awan-awan tipis berlapis yang melayang pelan (parallax cloud drift)
 * - variant="dark": Bintang-bintang malam berkedip halus + bintang jatuh tipis + sabit lembut
 */
export function VillageRuralSilhouette({
  variant,
  className,
}: VillageRuralSilhouetteProps) {
  if (variant === 'light') {
    return (
      <div
        aria-hidden="true"
        className={cn(
          'pointer-events-none select-none absolute inset-0 overflow-hidden z-0',
          className
        )}
      >
        {/* Pendaran langit cerah halus */}
        <div
          className="absolute -top-28 right-8 w-[460px] h-[460px] rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(255,255,255,0.62) 0%, rgba(255,255,255,0) 72%)',
          }}
        />
        <div
          className="absolute bottom-0 left-1/4 w-[420px] h-[280px] rounded-full"
          style={{
            background:
              'radial-gradient(circle, rgba(176,149,130,0.09) 0%, rgba(176,149,130,0) 72%)',
          }}
        />

        {/* 4 Lapisan Awan Tipis Merata di Seluruh Tinggi Background Terang */}
        {[
          { pos: 'top-[3%]', anim: 'village-anim-cloud-slow', delay: '0s', opacity: 0.72, variant: 'a' },
          { pos: 'top-[29%]', anim: 'village-anim-cloud-med', delay: '-14s', opacity: 0.62, variant: 'b' },
          { pos: 'top-[56%]', anim: 'village-anim-cloud-slow', delay: '-28s', opacity: 0.66, variant: 'a' },
          { pos: 'top-[81%]', anim: 'village-anim-cloud-med', delay: '-8s', opacity: 0.58, variant: 'b' },
        ].map((band, bIdx) => (
          <div
            key={bIdx}
            className={`absolute ${band.pos} left-0 w-[200%] h-40 sm:h-48 flex ${band.anim}`}
            style={{ animationDelay: band.delay }}
          >
            {[0, 1].map((idx) => (
              <svg
                key={`${bIdx}-${idx}`}
                className="w-1/2 h-full shrink-0"
                viewBox="0 0 1000 175"
                fill="none"
                preserveAspectRatio="xMidYMid slice"
              >
                {band.variant === 'a' ? (
                  <>
                    <path
                      d="M78 104 H228 C242 104 252 94 250 82 C248 70 236 63 224 66 C216 46 192 36 172 44 C156 30 128 34 118 54 C98 52 80 66 80 84 C68 88 66 104 78 104 Z"
                      fill="#FFFFFF"
                      fillOpacity={band.opacity}
                      stroke="#B09582"
                      strokeOpacity="0.18"
                      strokeWidth="1"
                    />
                    <path
                      d="M420 74 H612 C628 74 638 64 635 52 C632 42 620 36 608 39 C598 20 572 12 550 22 C532 8 500 14 488 34 C464 30 442 42 440 58 C422 58 410 74 420 74 Z"
                      fill="#FFFFFF"
                      fillOpacity={band.opacity * 0.88}
                      stroke="#8C6D56"
                      strokeOpacity="0.15"
                      strokeWidth="1"
                    />
                    <path
                      d="M768 122 H916 C928 122 936 112 934 102 C932 92 922 86 912 88 C904 72 884 64 866 72 C852 60 828 64 818 80 C802 78 786 90 784 104 C770 106 760 122 768 122 Z"
                      fill="#FFFFFF"
                      fillOpacity={band.opacity * 0.92}
                      stroke="#B09582"
                      strokeOpacity="0.16"
                      strokeWidth="1"
                    />
                  </>
                ) : (
                  <>
                    <path
                      d="M140 124 H338 C354 124 364 114 360 102 C358 92 346 86 334 89 C322 70 296 62 274 72 C256 58 224 62 212 82 C190 78 168 92 166 108 C146 108 130 124 140 124 Z"
                      fill="#FFFFFF"
                      fillOpacity={band.opacity}
                      stroke="#B09582"
                      strokeOpacity="0.16"
                      strokeWidth="1"
                    />
                    <path
                      d="M540 138 H760 C776 138 786 128 782 116 C778 104 764 98 752 102 C740 82 710 74 686 84 C666 70 632 76 620 96 C596 92 572 106 568 122 C550 122 530 138 540 138 Z"
                      fill="#FFFFFF"
                      fillOpacity={band.opacity * 0.9}
                      stroke="#8C6D56"
                      strokeOpacity="0.14"
                      strokeWidth="1"
                    />
                    <path
                      d="M846 96 H954 C964 96 970 88 968 80 C966 72 958 68 950 70 C942 58 926 54 912 60 C902 52 884 56 878 68 C864 68 854 78 852 86 C842 88 838 96 846 96 Z"
                      fill="#FFFFFF"
                      fillOpacity={band.opacity * 0.92}
                      stroke="#B09582"
                      strokeOpacity="0.15"
                      strokeWidth="1"
                    />
                  </>
                )}
              </svg>
            ))}
          </div>
        ))}
      </div>
    );
  }

  // variant === 'dark' (Bintang-Bintang Malam Berkedip Halus + Bintang Jatuh Tipis)
  return (
    <div
      aria-hidden="true"
      className={cn(
        'pointer-events-none select-none absolute inset-0 overflow-hidden z-0',
        className
      )}
    >
      {/* Pendaran langit malam lembut */}
      <div
        className="absolute -top-24 right-1/4 w-[420px] h-[420px] rounded-full"
        style={{
          background:
            'radial-gradient(circle, rgba(176,149,130,0.07) 0%, rgba(176,149,130,0) 70%)',
        }}
      />

      {/* Sabit tipis lembut di pojok kanan atas */}
      <svg
        className="absolute top-6 right-6 sm:top-10 sm:right-12 w-20 h-20 sm:w-24 sm:h-24 village-anim-moon"
        viewBox="0 0 90 90"
        fill="none"
      >
        <circle
          cx="45"
          cy="45"
          r="30"
          stroke="#B09582"
          strokeOpacity="0.12"
          strokeWidth="0.85"
          strokeDasharray="3 5"
        />
        <path
          d="M52 28 A15 15 0 1 0 62 53 A12 12 0 1 1 52 28 Z"
          stroke="#E5CFC0"
          strokeOpacity="0.26"
          strokeWidth="1.15"
          fill="#B09582"
          fillOpacity="0.06"
        />
      </svg>

      {/* Hamparan Bintang-Bintang Malam Berkedip + Bintang Jatuh */}
      <svg
        className="absolute inset-0 w-full h-full"
        viewBox="0 0 1200 600"
        fill="none"
        preserveAspectRatio="xMidYMid slice"
      >
        <defs>
          <linearGradient id="shootingStarGrad" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#E5CFC0" stopOpacity="0" />
            <stop offset="100%" stopColor="#FFFFFF" stopOpacity="0.65" />
          </linearGradient>
        </defs>

        {/* Bintang-bintang berkedip halus */}
        {NIGHT_STARS.map((star, idx) =>
          star.sparkle ? (
            <g
              key={idx}
              className="village-anim-star"
              style={{
                animationDelay: star.delay,
                animationDuration: star.dur,
              }}
            >
              <path
                d={`M${star.cx} ${star.cy - 6} L${star.cx + 1.3} ${star.cy - 1.3} L${star.cx + 6} ${star.cy} L${star.cx + 1.3} ${star.cy + 1.3} L${star.cx} ${star.cy + 6} L${star.cx - 1.3} ${star.cy + 1.3} L${star.cx - 6} ${star.cy} L${star.cx - 1.3} ${star.cy - 1.3} Z`}
                fill={star.fill}
                fillOpacity="0.72"
              />
            </g>
          ) : (
            <circle
              key={idx}
              cx={star.cx}
              cy={star.cy}
              r={star.r}
              fill={star.fill}
              className="village-anim-star"
              style={{
                animationDelay: star.delay,
                animationDuration: star.dur,
              }}
            />
          )
        )}

        {/* Bintang jatuh tipis melintas pelan berkala */}
        <g className="village-anim-shooting-star">
          <line
            x1="0"
            y1="0"
            x2="90"
            y2="26"
            stroke="url(#shootingStarGrad)"
            strokeWidth="1.25"
            strokeLinecap="round"
          />
          <circle cx="90" cy="26" r="1.6" fill="#FFFFFF" fillOpacity="0.85" />
        </g>
      </svg>
    </div>
  );
}
