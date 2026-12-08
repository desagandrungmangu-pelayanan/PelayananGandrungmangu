"use client"

import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Calendar, FilePlus, Globe } from "lucide-react"
import { RincianKegiatan } from "@/components/agenda/RincianKegiatan"
import { InputAgendaForm } from "@/components/agenda/InputAgendaForm"
import { Card, CardContent } from "@/components/ui/card"

export default function AgendaPage() {
  return (
    <div className="flex flex-col gap-6 p-4 md:p-8 max-w-6xl mx-auto font-sans">
      <header className="flex items-center gap-4">
        <div className="h-12 w-12 rounded-2xl bg-[#ECE8E1] shadow-[inset_2px_2px_5px_#c8c4be,inset_-2px_-2px_5px_#ffffff] border border-stone-300/40 text-emerald-800 flex items-center justify-center shrink-0">
          <Calendar className="h-6 w-6" />
        </div>
        <div>
          <h1 className="text-xl sm:text-2xl md:text-3xl font-condensed font-extrabold text-slate-900 uppercase tracking-tight">
            Agenda Kegiatan Desa
          </h1>
          <p className="text-xs text-stone-500 font-bold uppercase tracking-wider">
            Manajemen Kalender & Penjadwalan Acara Pemerintahan Desa
          </p>
        </div>
      </header>

      <Tabs defaultValue="rincian" className="w-full">
        <TabsList className="grid w-full grid-cols-3 h-14 bg-[#ECE8E1] p-1.5 rounded-2xl shadow-[inset_2px_2px_5px_#c8c4be,inset_-2px_-2px_5px_#ffffff] border border-stone-300/40 text-stone-600">
          <TabsTrigger
            value="rincian"
            className="gap-2 text-[10px] sm:text-xs font-condensed font-black uppercase rounded-xl h-full data-[state=active]:bg-[#ECE8E1] data-[state=active]:text-slate-900 data-[state=active]:shadow-[4px_4px_10px_#c8c4be,-4px_-4px_10px_#ffffff] data-[state=active]:border data-[state=active]:border-white/80 text-stone-600 hover:text-slate-900 transition-all"
          >
            <Calendar className="h-4 w-4 text-emerald-700" />
            Rincian Agenda
          </TabsTrigger>
          <TabsTrigger
            value="input"
            className="gap-2 text-[10px] sm:text-xs font-condensed font-black uppercase rounded-xl h-full data-[state=active]:bg-[#ECE8E1] data-[state=active]:text-slate-900 data-[state=active]:shadow-[4px_4px_10px_#c8c4be,-4px_-4px_10px_#ffffff] data-[state=active]:border data-[state=active]:border-white/80 text-stone-600 hover:text-slate-900 transition-all"
          >
            <FilePlus className="h-4 w-4 text-stone-700" />
            Input Jadwal Baru
          </TabsTrigger>
          <TabsTrigger
            value="visual"
            className="gap-2 text-[10px] sm:text-xs font-condensed font-black uppercase rounded-xl h-full data-[state=active]:bg-[#ECE8E1] data-[state=active]:text-slate-900 data-[state=active]:shadow-[4px_4px_10px_#c8c4be,-4px_-4px_10px_#ffffff] data-[state=active]:border data-[state=active]:border-white/80 text-stone-600 hover:text-slate-900 transition-all"
          >
            <Globe className="h-4 w-4 text-sky-700" />
            Tampilan Kalender
          </TabsTrigger>
        </TabsList>

        <TabsContent value="rincian" className="mt-6">
          <RincianKegiatan />
        </TabsContent>

        <TabsContent value="input" className="mt-6">
          <InputAgendaForm />
        </TabsContent>

        <TabsContent value="visual" className="mt-6">
          <div className="bg-[#ECE8E1] shadow-[6px_6px_14px_#c8c4be,-6px_-6px_14px_#ffffff] border border-white/60 rounded-3xl overflow-hidden p-3 sm:p-4">
            <div className="aspect-[4/3] md:aspect-video w-full rounded-2xl overflow-hidden shadow-[inset_2px_2px_5px_#c8c4be,inset_-2px_-2px_5px_#ffffff] border border-stone-300/40">
              <iframe
                src="https://calendar.google.com/calendar/embed?src=pemdesagandrungmangu%40gmail.com&ctz=Asia%2FJakarta"
                style={{ border: 0 }}
                width="100%"
                height="100%"
                frameBorder="0"
                scrolling="no"
                className="w-full h-full"
              ></iframe>
            </div>
          </div>
          <p className="text-[10px] text-center text-stone-500 mt-4 font-bold uppercase tracking-widest font-condensed">
            * Sinkronisasi langsung dengan Google Calendar resmi Desa Gandrungmangu.
          </p>
        </TabsContent>
      </Tabs>
    </div>
  )
}
