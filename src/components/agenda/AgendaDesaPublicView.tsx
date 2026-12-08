'use client';

import React, { useState, useEffect, useCallback, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  Calendar as CalendarIcon,
  Clock,
  MapPin,
  CheckCircle2,
  RefreshCw,
  ExternalLink,
  FileText,
  Video,
  Building2,
} from 'lucide-react';
import { format, addDays, parseISO } from 'date-fns';
import { id as localeID } from 'date-fns/locale';
import { Button } from '@/components/ui/button';
import { Skeleton } from '@/components/ui/skeleton';
import { cn } from '@/lib/utils';
import { callAppsScript } from '@/app/agenda/actions';
import { GOOGLE_CONFIG } from '@/lib/google-config';
import { useDoc, useFirestore, useMemoFirebase, useUser } from '@/firebase';
import { doc } from 'firebase/firestore';
import {
  headerStagger,
  badgeReveal,
  titleBlurReveal,
  dividerScale,
  subtitleReveal,
  staggerContainer,
  cardFadeUp,
  VIEWPORT_HEADER,
  VIEWPORT_ONCE,
  SPRING_TACTILE,
} from '@/components/landing/motion-variants';

export interface CalendarEvent {
  id: string;
  summary: string;
  location?: string;
  htmlLink?: string;
  start: { dateTime?: string; date?: string };
  end: { dateTime?: string; date?: string };
  description?: string;
}

export interface ParsedEvent {
  id: string;
  title: string;
  location: string;
  letterNumber: string;
  eventType: 'Internal' | 'Eksternal';
  disposition: string;
  notes: string;
  attachmentUrl: string | null;
  startDate: string;
  startTime: string;
  endTime: string;
  isOnline: boolean;
}

export function parseCalendarEvent(event: CalendarEvent, fallbackDate: string): ParsedEvent {
  const desc = event.description || '';

  const letterMatch = desc.match(/NOMOR SURAT:\s*([^\n\r]+)/i);
  const letterNumber = letterMatch ? letterMatch[1].trim() : '';

  const typeMatch = desc.match(/JENIS:\s*(Internal|Eksternal)/i);
  const eventType = (
    typeMatch ? typeMatch[1] : desc.includes('JENIS: Eksternal') ? 'Eksternal' : 'Internal'
  ) as 'Internal' | 'Eksternal';

  const dispMatch = desc.match(/DISPOSISI:\s*([^\n\r]+)/i);
  const disposition = dispMatch ? dispMatch[1].trim() : 'Pemerintah Desa Gandrungmangu';

  const notesMatch = desc.match(/CATATAN:\s*([^\n\r]+)/i);
  const rawNotes = notesMatch ? notesMatch[1].trim() : '';
  const notes = rawNotes === '-' ? '' : rawNotes;

  const linkMatch =
    desc.match(/(?:Link Undangan|Lampiran|Berkas|BERKAS UNDANGAN \/ LAMPIRAN RESMI):\s*\n?(https?:\/\/[^\s\n\r]+)/i) ||
    desc.match(/(https:\/\/drive\.google\.com\/[^\s\n\r]+)/i);
  const attachmentUrl = linkMatch ? linkMatch[1].trim() : null;

  let startDate = fallbackDate;
  let startTime = '08:30';
  let endTime = '10:00';

  if (event.start?.dateTime) {
    try {
      const parsedStart = parseISO(event.start.dateTime);
      startDate = format(parsedStart, 'yyyy-MM-dd');
      startTime = format(parsedStart, 'HH:mm');
    } catch {}
  } else if (event.start?.date) {
    startDate = event.start.date;
  }

  if (event.end?.dateTime) {
    try {
      const parsedEnd = parseISO(event.end.dateTime);
      endTime = format(parsedEnd, 'HH:mm');
    } catch {}
  }

  const loc = event.location || 'Kantor Balai Desa Gandrungmangu';
  const isOnline =
    loc.toLowerCase().includes('zoom') ||
    loc.toLowerCase().includes('meet') ||
    loc.toLowerCase().includes('http');

  return {
    id: event.id,
    title: event.summary || 'Agenda Kegiatan',
    location: loc,
    letterNumber,
    eventType,
    disposition,
    notes,
    attachmentUrl,
    startDate,
    startTime,
    endTime,
    isOnline,
  };
}

interface AgendaDesaPublicViewProps {
  isLanding?: boolean;
}

export function AgendaDesaPublicView({ isLanding = false }: AgendaDesaPublicViewProps) {
  const [selectedDayOffset, setSelectedDayOffset] = useState<number>(0);
  const [eventsMap, setEventsMap] = useState<Record<string, ParsedEvent[]>>({});
  const [countsMap, setCountsMap] = useState<Record<string, number>>({});
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isRefreshing, setIsRefreshing] = useState<boolean>(false);

  const { user } = useUser();
  const db = useFirestore();
  const villageSettingsRef = useMemoFirebase(
    () => (db ? doc(db, 'settings', 'village') : null),
    [db]
  );
  const { data: villageSettings } = useDoc(villageSettingsRef);

  const userDocRef = useMemoFirebase(
    () => (db && user ? doc(db, 'users', user.uid) : null),
    [db, user]
  );
  const { data: userData } = useDoc(userDocRef);

  const calendarId = useMemo(() => {
    return (
      villageSettings?.googleCalendarId ||
      userData?.googleCalendarId ||
      GOOGLE_CONFIG.calendarId
    );
  }, [villageSettings, userData]);

  // Tab 4 Hari: H (Hari ini), H+1 (Besok), H+2 (Lusa), H+3
  const dateTabs = useMemo(() => {
    const today = new Date();
    return [0, 1, 2, 3].map((offset) => {
      const targetDate = addDays(today, offset);
      const dateKey = format(targetDate, 'yyyy-MM-dd');
      let badgeLabel = 'HARI INI';
      if (offset === 1) badgeLabel = 'BESOK';
      else if (offset === 2) badgeLabel = 'LUSA';
      else if (offset === 3) badgeLabel = 'H+3';

      const dayName = format(targetDate, 'EEEE', { locale: localeID });
      const dayDate = format(targetDate, 'd MMM', { locale: localeID });
      const fullDateStr = format(targetDate, 'EEEE, d MMMM yyyy', { locale: localeID });

      return {
        offset,
        dateKey,
        badgeLabel,
        dayName,
        dayDate,
        fullDateStr,
      };
    });
  }, []);

  const activeDateTab = dateTabs[selectedDayOffset] || dateTabs[0];

  // Fetch teroptimasi dengan cache sessionStorage 10 menit (hanya mengambil tab aktif agar tidak membebani jaringan)
  const fetchAgendaDates = useCallback(
    async (showLoadingState = true, forceRefresh = false) => {
      const targetTab = dateTabs[selectedDayOffset] || dateTabs[0];
      const cacheKey = `gcal_agenda_v1:${calendarId}:${targetTab.dateKey}`;

      if (!forceRefresh && typeof window !== 'undefined') {
        try {
          const cachedRaw = sessionStorage.getItem(cacheKey);
          if (cachedRaw) {
            const parsed = JSON.parse(cachedRaw);
            if (Date.now() - parsed.ts < 10 * 60 * 1000 && Array.isArray(parsed.items)) {
              setEventsMap((prev) => ({ ...prev, [targetTab.dateKey]: parsed.items }));
              setCountsMap((prev) => ({ ...prev, [targetTab.dateKey]: parsed.items.length }));
              setIsLoading(false);
              setIsRefreshing(false);
              return;
            }
          }
        } catch {}
      }

      if (showLoadingState) setIsLoading(true);
      setIsRefreshing(true);

      try {
        let eventsFound: ParsedEvent[] = [];
        try {
          const res = await callAppsScript({
            action: 'getCalendar',
            calendarId: calendarId,
            date: targetTab.dateKey,
          });

          if (res && res.success && Array.isArray(res.items)) {
            eventsFound = res.items.map((item: CalendarEvent) =>
              parseCalendarEvent(item, targetTab.dateKey)
            );
          }
        } catch (gErr) {
          console.warn(`GCalendar fetch error untuk ${targetTab.dateKey}:`, gErr);
        }

        if (typeof window !== 'undefined') {
          try {
            sessionStorage.setItem(cacheKey, JSON.stringify({ items: eventsFound, ts: Date.now() }));
          } catch {}
        }

        setEventsMap((prev) => ({ ...prev, [targetTab.dateKey]: eventsFound }));
        setCountsMap((prev) => ({ ...prev, [targetTab.dateKey]: eventsFound.length }));
      } catch (err) {
        console.warn('Gagal memuat kalender agenda:', err);
      } finally {
        setIsLoading(false);
        setIsRefreshing(false);
      }
    },
    [calendarId, dateTabs, selectedDayOffset]
  );

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchAgendaDates(true, false);
    }, 180);
    return () => clearTimeout(timer);
  }, [fetchAgendaDates]);

  const currentEvents = eventsMap[activeDateTab.dateKey] || [];
  const totalCount = countsMap[activeDateTab.dateKey] ?? currentEvents.length;

  return (
    <div className="w-full font-sans select-none space-y-5">
      {/* ─── 1. HEADER SECTION DENGAN KOREOGRAFI BERTINGKAT ─── */}
      {/* ─── 1. HEADER SEKSI (Hanya tampil di halaman dedicated, bukan duplikat di landing) ─── */}
      {!isLanding && (
        <motion.div
          variants={headerStagger}
          initial="hidden"
          whileInView="visible"
          viewport={VIEWPORT_HEADER}
          className="text-center space-y-1.5 max-w-3xl mx-auto mb-3 shrink-0"
        >
          <motion.div
            variants={badgeReveal}
            className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#DFDFD9] dark:bg-cyan-950/60 border border-cyan-200/70 dark:border-cyan-800/40 mb-0.5"
          >
            <CalendarIcon className="h-3.5 w-3.5 text-[#B09582] dark:text-[#B09582]" />
            <span className="text-[10px] sm:text-[11px] font-hero font-bold uppercase tracking-[0.18em] text-[#B09582] dark:text-[#B09582]">
              KALENDER RESMI KEDINASAN &amp; KEMASYARAKATAN
            </span>
          </motion.div>

          <motion.h2
            variants={titleBlurReveal}
            className="font-hero font-bold text-2xl sm:text-3xl lg:text-4xl tracking-tight text-[#141514] dark:text-white leading-tight"
          >
            Agenda Kegiatan Desa
          </motion.h2>

          <motion.p
            variants={subtitleReveal}
            className="font-hero text-xs sm:text-sm text-slate-500 dark:text-slate-400"
          >
            Jadwal kegiatan kedinasan, rapat musyawarah, dan disposisi pejabat Desa Gandrungmangu
          </motion.p>

          <motion.div
            variants={dividerScale}
            className="w-14 h-[2px] bg-[#B09582] mx-auto pt-0.5 origin-center"
          />
        </motion.div>
      )}

      {/* ─── 2. BARIS TAB TANGGAL HORIZONTAL PRESISI ─── */}
      <motion.div
        variants={staggerContainer(0.07, 0.04)}
        initial="hidden"
        whileInView="visible"
        viewport={VIEWPORT_ONCE}
        className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 sm:gap-3"
      >
        {dateTabs.map((tab) => {
          const isSelected = selectedDayOffset === tab.offset;
          const count = countsMap[tab.dateKey] ?? 0;

          return (
            <motion.button
              key={tab.dateKey}
              type="button"
              variants={cardFadeUp}
              whileHover={{ y: -2 }}
              whileTap={{ scale: 0.98 }}
              transition={SPRING_TACTILE}
              onClick={() => setSelectedDayOffset(tab.offset)}
              className={cn(
                'relative p-3 sm:p-3.5 rounded-2xl text-left transition-all duration-300 flex flex-col justify-between gap-2.5 cursor-pointer min-w-0',
                isSelected
                  ? 'bg-[#111211] text-white shadow-[0_12px_24px_rgba(17,18,17,0.22)] border border-[#B09582]/45'
                  : 'bg-white dark:bg-[#181918] hover:bg-[#FAF9F6] dark:hover:bg-white/[0.06] text-[#141514] dark:text-slate-200 border border-stone-200/90 dark:border-white/10 hover:border-[#B09582]/50 shadow-2xs'
              )}
            >
              {/* Header Tab: Badge Status (1 baris rapi) & Nama Hari */}
              <div className="flex items-center justify-between gap-1.5 w-full min-w-0">
                <span
                  className={cn(
                    'text-[9px] font-mono font-bold uppercase tracking-[0.08em] px-2 py-0.5 rounded-full whitespace-nowrap shrink-0',
                    isSelected
                      ? 'bg-[#B09582] text-[#111211]'
                      : 'bg-[#ECEBE6] dark:bg-white/10 text-[#6F5744] dark:text-[#E5CFC0]'
                  )}
                >
                  {tab.badgeLabel}
                </span>
                <span
                  className={cn(
                    'text-[9.5px] font-mono font-semibold uppercase tracking-wider truncate',
                    isSelected ? 'text-[#C7C6C0]' : 'text-stone-400 dark:text-stone-400'
                  )}
                >
                  {tab.dayName}
                </span>
              </div>

              {/* Tanggal & Jumlah Acara (tersusun rapi tanpa bertabrakan) */}
              <div className="space-y-0.5 min-w-0">
                <div
                  className={cn(
                    'text-lg sm:text-xl font-hero font-extrabold tracking-tight leading-none whitespace-nowrap',
                    isSelected ? 'text-white' : 'text-[#141514] dark:text-white'
                  )}
                >
                  {tab.dayDate}
                </div>
                <div
                  className={cn(
                    'text-[10px] font-mono font-semibold uppercase tracking-wider whitespace-nowrap',
                    isSelected ? 'text-[#E5CFC0]' : 'text-stone-500 dark:text-stone-400'
                  )}
                >
                  {count} Acara
                </div>
              </div>
            </motion.button>
          );
        })}
      </motion.div>

      {/* ─── 3. SUBHEADER STATUS BARIS: TANGGAL TERPILIH & TOMBOL SEGARKAN ─── */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-0.5 pt-1 border-b border-stone-300/70 dark:border-white/10 pb-2.5">
        <div className="flex items-center gap-2 min-w-0">
          <span className="w-2 h-2 rounded-full bg-[#3F624D] dark:bg-[#B09582] shrink-0" />
          <h3 className="text-xs sm:text-[13px] font-hero font-bold uppercase tracking-wide text-[#141514] dark:text-white truncate">
            Agenda {activeDateTab.fullDateStr}
          </h3>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          {!isLanding && (
            <span className="text-[11px] font-mono font-semibold uppercase tracking-wider text-stone-500 dark:text-stone-400 hidden xs:inline">
              {totalCount} Agenda Terjadwal
            </span>
          )}

          <Button
            type="button"
            variant="ghost"
            size="sm"
            onClick={() => fetchAgendaDates(false, true)}
            disabled={isRefreshing}
            className="h-8 px-3 rounded-full bg-white dark:bg-white/10 border border-stone-200/90 dark:border-white/15 hover:bg-[#111211] hover:text-white hover:border-[#111211] text-[10px] font-hero font-bold uppercase tracking-wider text-[#141514] dark:text-slate-200 transition-all flex items-center gap-1.5 cursor-pointer shadow-2xs"
            title="Sinkronkan Kalender"
          >
            <RefreshCw
              className={cn('h-3 w-3', isRefreshing && 'animate-spin')}
            />
            <span>{isRefreshing ? 'Memuat...' : 'Segarkan'}</span>
          </Button>
        </div>
      </div>

      {/* ─── 4. KONTEN AGENDA: CARD GRID / ELEGAN EMPTY STATE ─── */}
      <AnimatePresence mode="wait">
        {isLoading ? (
          <motion.div
            key="agenda-loading"
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className={cn(
              'grid grid-cols-1 gap-3.5',
              isLanding ? 'sm:grid-cols-2' : 'md:grid-cols-2 lg:grid-cols-3'
            )}
          >
            {(isLanding ? [1, 2] : [1, 2, 3]).map((i) => (
              <div
                key={i}
                className="bg-white dark:bg-[#181918] rounded-2xl p-4 border border-stone-200/80 dark:border-white/10 space-y-3"
              >
                <div className="flex justify-between items-center">
                  <Skeleton className="h-5 w-24 rounded-full bg-stone-200/80 dark:bg-stone-800/60" />
                  <Skeleton className="h-4 w-14 rounded-full bg-stone-200/80 dark:bg-stone-800/60" />
                </div>
                <Skeleton className="h-8 w-full rounded-xl bg-stone-200/80 dark:bg-stone-800/60" />
                <Skeleton className="h-10 w-full rounded-md bg-stone-200/80 dark:bg-stone-800/60" />
              </div>
            ))}
          </motion.div>
        ) : currentEvents.length === 0 ? (
          /* Empty State presisi: vertikal lapang di Landing, 2-kolom di halaman penuh */
          <motion.div
            key={`empty-${activeDateTab.dateKey}`}
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.3 }}
            className={cn(
              'bg-white dark:bg-[#181918] rounded-2xl p-4 sm:p-5 border border-stone-200/90 dark:border-white/10 gap-4',
              isLanding
                ? 'flex flex-col'
                : 'grid grid-cols-1 lg:grid-cols-12 items-center p-6 sm:p-7 gap-5'
            )}
          >
            <div className={cn('flex items-start gap-3.5 text-left', !isLanding && 'lg:col-span-7')}>
              <div className="w-11 h-11 rounded-2xl bg-[#ECEBE6] dark:bg-white/10 flex items-center justify-center shrink-0">
                <CalendarIcon className="h-5 w-5 text-[#8C6D56] dark:text-[#E5CFC0]" />
              </div>
              <div className="space-y-1 min-w-0 flex-1">
                <span className="inline-block px-2.5 py-0.5 rounded-full bg-[#ECEBE6] dark:bg-white/10 font-mono text-[9px] font-bold uppercase tracking-[0.12em] text-[#6F5744] dark:text-[#E5CFC0]">
                  Status Jadwal Hari Ini
                </span>
                <h4 className="font-hero font-bold text-sm sm:text-base text-[#141514] dark:text-white leading-snug">
                  Tidak Ada Agenda Khusus Terjadwal
                </h4>
                <p className="font-hero text-xs text-stone-500 dark:text-stone-400 leading-relaxed">
                  Belum ada agenda rapat dinas atau kegiatan kewilayahan khusus pada{' '}
                  <span className="font-semibold text-[#141514] dark:text-slate-200">
                    {activeDateTab.fullDateStr}
                  </span>
                  .
                </p>
              </div>
            </div>

            {/* Kartu Informasi Pelayanan Kantor Desa (Obsidian + Warm Sand) */}
            <div
              className={cn(
                'p-3.5 sm:p-4 rounded-xl bg-[#111211] text-white flex items-center gap-3.5 text-left border border-white/10',
                !isLanding && 'lg:col-span-5'
              )}
            >
              <div className="p-2.5 rounded-xl bg-white/10 text-[#E5CFC0] shrink-0">
                <Building2 className="h-4 w-4 sm:h-5 sm:w-5" />
              </div>
              <div className="min-w-0 flex-1">
                <span className="text-[9.5px] font-mono font-bold uppercase tracking-[0.14em] text-[#E5CFC0] block">
                  Pelayanan Balai Desa Tetap Buka
                </span>
                <p className="font-hero text-xs font-semibold text-white mt-0.5">
                  Senin – Jumat &bull; 08:00 – 15:30 WIB
                </p>
                <p className="font-hero text-[11px] text-[#C7C6C0] mt-0.5">
                  Layanan surat mandiri online aktif 24 jam.
                </p>
              </div>
            </div>
          </motion.div>
        ) : (
          /* Grid Kartu Agenda Modern */
          <motion.div
            key={`events-${activeDateTab.dateKey}`}
            variants={staggerContainer(0.08, 0.02)}
            initial="hidden"
            animate="visible"
            exit={{ opacity: 0, y: -10 }}
            className={cn(
              'grid grid-cols-1 gap-3.5',
              isLanding ? 'sm:grid-cols-2' : 'md:grid-cols-2 lg:grid-cols-3'
            )}
          >
            {currentEvents.map((event) => {
              const isEksternal = event.eventType === 'Eksternal';

              return (
                <motion.div
                  key={event.id}
                  variants={cardFadeUp}
                  whileHover={{ y: -4 }}
                  transition={SPRING_TACTILE}
                  className="bg-white dark:bg-[#0d1c2b] rounded-2xl p-4 sm:p-5 border border-slate-200/85 dark:border-white/10 flex flex-col justify-between hover:border-[#B09582]/50 hover:shadow-md transition-all duration-300 group"
                >
                  <div className="space-y-3">
                    {/* Jam & Tipe */}
                    <div className="flex items-center justify-between gap-2">
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#111211] text-white text-[10.5px] font-mono font-semibold">
                        <Clock className="h-3 w-3 text-[#f4c430]" />
                        <span>
                          {event.startTime} - {event.endTime} WIB
                        </span>
                      </div>

                      <span
                        className={cn(
                          'text-[9.5px] font-hero font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full',
                          isEksternal
                            ? 'bg-amber-100 text-amber-900 dark:bg-amber-950/70 dark:text-amber-300'
                            : 'bg-[#DFDFD9] text-[#B09582] dark:bg-cyan-950/70 dark:text-[#B09582]'
                        )}
                      >
                        {event.eventType}
                      </span>
                    </div>

                    {/* Disposisi */}
                    <div className="p-2.5 rounded-xl bg-[#DFDFD9] dark:bg-white/[0.04] border border-slate-200/70 dark:border-white/10 flex items-start gap-2">
                      <CheckCircle2 className="h-3.5 w-3.5 text-[#B09582] dark:text-cyan-400 shrink-0 mt-0.5" />
                      <div className="min-w-0 flex-1">
                        <span className="block text-[9px] font-mono font-bold uppercase tracking-widest text-[#B09582] dark:text-cyan-400">
                          DISPOSISI:
                        </span>
                        <p className="font-hero text-xs font-bold text-[#141514] dark:text-slate-100 uppercase leading-snug line-clamp-2">
                          {event.disposition}
                        </p>
                      </div>
                    </div>

                    {/* Judul Kegiatan */}
                    <div>
                      <h4 className="font-hero font-bold text-sm sm:text-[15px] text-[#141514] dark:text-white leading-snug line-clamp-3">
                        {event.title}
                      </h4>
                      {event.letterNumber && (
                        <span className="text-[10.5px] font-mono text-slate-500 dark:text-slate-400 block mt-1">
                          No. Surat: {event.letterNumber}
                        </span>
                      )}
                      {event.notes && (
                        <p className="text-[11px] font-hero text-slate-600 dark:text-slate-300 mt-1 line-clamp-2">
                          {event.notes}
                        </p>
                      )}
                    </div>
                  </div>

                  {/* Lokasi */}
                  <div className="pt-2.5 mt-3 border-t border-slate-200/70 dark:border-white/10 space-y-1.5">
                    <div className="flex items-start gap-1.5 text-slate-600 dark:text-slate-300">
                      {event.isOnline ? (
                        <Video className="h-3.5 w-3.5 text-sky-600 dark:text-sky-400 shrink-0 mt-0.5" />
                      ) : (
                        <MapPin className="h-3.5 w-3.5 text-[#B09582] dark:text-cyan-400 shrink-0 mt-0.5" />
                      )}
                      <span className="line-clamp-2 text-xs font-hero font-medium leading-tight">
                        {event.location}
                      </span>
                    </div>

                    {event.attachmentUrl && (
                      <a
                        href={event.attachmentUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[11px] font-hero font-bold text-[#B09582] dark:text-cyan-400 hover:underline pt-0.5"
                      >
                        <FileText className="h-3 w-3" />
                        <span>Buka Berkas Undangan</span>
                        <ExternalLink className="h-2.5 w-2.5" />
                      </a>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
