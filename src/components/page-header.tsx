'use client';

import { motion, useReducedMotion } from 'framer-motion';
import { cn } from '@/lib/utils';
import { VillageContourOrnament, EASE_VILLAGE } from '@/components/motion/VillageMotion';

type PageHeaderProps = {
  title: string;
  description?: string;
  className?: string;
  children?: React.ReactNode;
};

export function PageHeader({ title, description, className, children }: PageHeaderProps) {
  const prefersReduced = useReducedMotion();

  return (
    <motion.div
      initial={prefersReduced ? false : { opacity: 0, y: 14 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.5, ease: EASE_VILLAGE }}
      className={cn(
        'group relative overflow-hidden mb-6 sm:mb-8 flex flex-col md:flex-row md:items-center justify-between gap-4 p-5 sm:p-7 rounded-[24px] sm:rounded-[28px] bg-[#111211] text-white border border-white/[0.08] shadow-[0_18px_45px_-22px_rgba(17,18,17,0.45)]',
        className
      )}
    >
      <VillageContourOrnament variant="sage" pattern="contour" />

      <div className="relative z-10 space-y-2 sm:space-y-2.5">
        <div className="flex items-center gap-3 sm:gap-3.5">
          <div className="w-1.5 sm:w-2 h-8 sm:h-10 bg-gradient-to-b from-[#B09582] via-[#C1A693] to-[#3F624D] rounded-full shrink-0 shadow-[0_2px_10px_rgba(176,149,130,0.4)]" />
          <div className="overflow-hidden">
            <motion.h1
              initial={prefersReduced ? false : { opacity: 0, y: '60%' }}
              animate={{ opacity: 1, y: '0%' }}
              transition={{ duration: 0.55, delay: 0.05, ease: EASE_VILLAGE }}
              className="text-xl min-[380px]:text-2xl sm:text-3xl font-sans font-black tracking-tight text-white uppercase leading-[1.06]"
            >
              {title}
            </motion.h1>
          </div>
        </div>
        {description && (
          <motion.p
            initial={prefersReduced ? false : { opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.5, delay: 0.12, ease: EASE_VILLAGE }}
            className="text-xs sm:text-sm text-[#B8B9B3] font-medium pl-4 leading-relaxed max-w-3xl border-l-2 border-[#B09582]/70"
          >
            {description}
          </motion.p>
        )}
      </div>
      {children && (
        <div className="relative z-10 flex items-center gap-2 shrink-0 self-start md:self-center">
          {children}
        </div>
      )}
    </motion.div>
  );
}
