
"use client"

import { useState, useEffect, useCallback } from "react"
import { useUser, useFirestore, useDoc, useMemoFirebase, useCollection, useAuth } from "@/firebase"
import { doc, collection, query, where, orderBy, setDoc, limit } from "firebase/firestore"
import { signOut } from "firebase/auth"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Badge } from "@/components/ui/badge"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import {
  MapPin,
  CheckCircle2,
  XCircle,
  Loader2,
  LogOut,
  Calendar as CalendarIcon,
  Navigation,
  Timer,
  RefreshCw,
  Clock,
  Filter,
  UserCheck,
  Home
} from "lucide-react"
import { format, startOfMonth, endOfMonth } from "date-fns"
import { id as localeID } from "date-fns/locale"
import { useToast } from "@/hooks/use-toast"
import { calculateDistance, isHoliday, isWorkDay, parseTime } from "@/lib/attendance-utils"
import { useRouter } from "next/navigation"
import { cn } from "@/lib/utils"

const DAYS_MAP = ['minggu', 'senin', 'selasa', 'rabu', 'kamis', 'jumat', 'sabtu'];

export default function AbsensiDashboard() {
  const { user, isUserLoading } = useUser()
  const db = useFirestore()
  const auth = useAuth()
  const { toast } = useToast()
  const router = useRouter()

  const [currentTime, setCurrentTime] = useState(new Date())
  const [location, setLocation] = useState<{ lat: number, lng: number } | null>(null)
  const [isLocLoading, setIsLocLoading] = useState(false)
  const [isAbsenLoading, setIsAbsenLoading] = useState(false)
  const [distance, setDistance] = useState<number | null>(null)

  const [filterStart, setFilterStart] = useState(format(startOfMonth(new Date()), "yyyy-MM-dd"))
  const [filterEnd, setFilterEnd] = useState(format(endOfMonth(new Date()), "yyyy-MM-dd"))

  useEffect(() => {
    if (isUserLoading) return;
    if (!user) {
      router.replace("/absensi/login/")
      return;
    }
    // Jika admin, arahkan ke dashboard admin
    if (user.email === "admin@gandrungmangu.id" || user.uid === "sYuWEkzcvbUr1mYltcTqzxXEIr53") {
      router.replace("/absensi-admin/dashboard/")
    }
  }, [user, isUserLoading, router])

  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000)
    return () => clearInterval(timer)
  }, [])

  // PROFIL: Selalu sinkron dengan data yang dikelola Admin di Manajemen Akun
  const profileQuery = useMemoFirebase(() => {
    if (!db || !user) return null
    return query(collection(db, "personel"), where("uid", "==", user.uid), limit(1))
  }, [db, user])
  const { data: profileDocs, isLoading: isProfileLoading } = useCollection(profileQuery)
  const personelData = profileDocs && profileDocs.length > 0 ? profileDocs[0] : null

  // FOTO: Ambil data foto resmi dari /admin/pemerintahan (officials)
  const officialRef = useMemoFirebase(() => {
    if (!db || !personelData?.official_id) return null
    return doc(db, "officials", personelData.official_id)
  }, [db, personelData?.official_id])
  const { data: officialDoc } = useDoc(officialRef)

  // Fallback cari official berdasarkan nama jika official_id belum tersambung
  const officialByNameQuery = useMemoFirebase(() => {
    if (!db || !personelData?.nama || personelData?.official_id) return null
    return query(collection(db, "officials"), where("name", "==", personelData.nama), limit(1))
  }, [db, personelData?.nama, personelData?.official_id])
  const { data: officialByNameDocs } = useCollection(officialByNameQuery)
  const officialByName = officialByNameDocs?.[0] || null

  const userPhotoUrl = officialDoc?.imageUrl || officialByName?.imageUrl || personelData?.foto || ""

  const settingsRef = useMemoFirebase(() =>
    (db && user) ? doc(db, "absensi_settings", "global") : null,
    [db, user])
  const { data: settings } = useDoc(settingsRef)

  const todayStr = format(new Date(), "yyyy-MM-dd")
  const absenId = user ? `${user.uid}_${todayStr}` : ""

  // REAL-TIME: Pantau data absensi hari ini (bisa dari input Admin atau HP)
  const todayAbsenRef = useMemoFirebase(() =>
    (db && user && absenId) ? doc(db, "absensi", absenId) : null,
    [db, user, absenId])
  const { data: todayAbsen } = useDoc(todayAbsenRef)

  const historyQuery = useMemoFirebase(() => {
    if (!db || !user) return null
    return query(
      collection(db, "absensi"),
      where("personel_id", "==", user.uid),
      where("tanggal", ">=", filterStart),
      where("tanggal", "<=", filterEnd),
      orderBy("tanggal", "desc")
    )
  }, [db, user, filterStart, filterEnd])

  const { data: history, isLoading: isHistoryLoading } = useCollection(historyQuery)

  const handleLogout = async () => {
    try {
      await signOut(auth);
      router.push("/");
    } catch (error) {
      console.error("Sign out error", error);
    }
  }

  const getGeolocation = useCallback(() => {
    setIsLocLoading(true)
    if (!navigator.geolocation) {
      toast({ variant: "destructive", title: "GPS Error", description: "Browser tidak mendukung lokasi." })
      setIsLocLoading(false)
      return
    }

    navigator.geolocation.getCurrentPosition(
      (pos) => {
        const coords = { lat: pos.coords.latitude, lng: pos.coords.longitude }
        setLocation(coords)
        if (settings?.lokasi_kantor) {
          const d = calculateDistance(coords.lat, coords.lng, settings.lokasi_kantor.lat, settings.lokasi_kantor.lng)
          setDistance(d)
        }
        setIsLocLoading(false)
      },
      (err) => {
        toast({ variant: "destructive", title: "GPS Gagal", description: "Izinkan akses lokasi." })
        setIsLocLoading(false)
      },
      { enableHighAccuracy: true }
    )
  }, [settings, toast])

  useEffect(() => {
    if (settings && !location) getGeolocation()
  }, [settings, location, getGeolocation])

  const handleAbsenMasuk = async () => {
    if (!user || !settings || !location || !db || !personelData) return

    if (personelData.aktif === false) {
      toast({ variant: "destructive", title: "Akun Dinonaktifkan" });
      return;
    }

    if (distance !== null && distance > (settings.radius_lokasi || 100)) {
      toast({ variant: "destructive", title: "Luar Jangkauan", description: "Anda berada di luar radius kantor." })
      return
    }

    setIsAbsenLoading(true)
    const todayDayName = DAYS_MAP[currentTime.getDay()];
    const todaySchedule = settings.jadwal?.[todayDayName] || { masuk: settings.jam_masuk, pulang: settings.jam_pulang };
    const jamMasukSetting = parseTime(todaySchedule.masuk || "08:00")
    const limitMasuk = new Date(jamMasukSetting.getTime() + ((settings.toleransi_telat || 0) * 60000))
    const status = currentTime > limitMasuk ? "telat" : "hadir"

    try {
      await setDoc(doc(db, "absensi", absenId), {
        id: absenId,
        personel_id: user.uid,
        nama: personelData.nama || "Perangkat Desa",
        tanggal: todayStr,
        jam_masuk: format(currentTime, "HH:mm:ss"),
        status: status,
        lokasi_masuk: location,
        created_at: new Date().toISOString()
      }, { merge: true })
      toast({ title: "Absen Berhasil", description: status.toUpperCase() })
    } catch (e: any) {
      toast({ variant: "destructive", title: "Gagal Simpan" })
    } finally {
      setIsAbsenLoading(false)
    }
  }

  const handleAbsenPulang = async () => {
    if (!user || !todayAbsen || !location || !db) return
    setIsAbsenLoading(true)
    try {
      await setDoc(doc(db, "absensi", absenId), {
        jam_pulang: format(currentTime, "HH:mm:ss"),
        lokasi_pulang: location,
      }, { merge: true })
      toast({ title: "Absen Pulang Berhasil" })
    } catch (e) {
      toast({ variant: "destructive", title: "Gagal Simpan" })
    } finally {
      setIsAbsenLoading(false)
    }
  }

  if (isUserLoading || isProfileLoading) {
    return (
      <div className="flex h-[70vh] items-center justify-center">
        <div className="text-center space-y-4">
          <Loader2 className="h-10 w-10 animate-spin text-emerald-700/50 mx-auto" />
          <p className="text-[11px] font-condensed font-extrabold text-slate-600 uppercase tracking-widest">
            Sinkronisasi Sesi Presensi...
          </p>
        </div>
      </div>
    )
  }

  if (!user) return null
  const inRadius = distance !== null && distance <= (settings?.radius_lokasi || 100)
  const todayDayName = DAYS_MAP[currentTime.getDay()];
  const displaySchedule = settings?.jadwal?.[todayDayName] || { masuk: settings?.jam_masuk, pulang: settings?.jam_pulang };

  return (
    <div className="flex flex-col gap-6 max-w-2xl mx-auto pb-16">
      {/* Kartu Profil Aparatur Neumorphic */}
      <div className="bg-[#ECE8E1] rounded-3xl p-5 sm:p-6 shadow-[6px_6px_14px_#c8c4be,-6px_-6px_14px_#ffffff] border border-white/60 flex items-center justify-between">
        <div className="flex items-center gap-4">
          <div className="h-12 w-12 rounded-2xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-700 shrink-0 shadow-inner">
            <UserCheck className="h-6 w-6" />
          </div>
          <div>
            <h1 className="text-lg font-condensed font-extrabold text-slate-900 uppercase tracking-tight leading-none">
              Portal Presensi Mandiri
            </h1>
            <div className="mt-1">
              <p className="text-sm font-condensed font-extrabold text-slate-800 uppercase leading-tight">
                {personelData?.nama || "PENGGUNA"}
              </p>
              <p className="text-[10px] text-slate-500 font-bold uppercase tracking-wider">
                {personelData?.jabatan || "PERANGKAT DESA"}
              </p>
            </div>
          </div>
        </div>

        <button
          onClick={getGeolocation}
          disabled={isLocLoading}
          className="h-11 w-11 rounded-2xl bg-[#ECE8E1] shadow-[4px_4px_8px_#c8c4be,-4px_-4px_8px_#ffffff] active:shadow-[inset_2px_2px_5px_#c8c4be,inset_-2px_-2px_5px_#ffffff] border border-white/60 flex items-center justify-center text-slate-700 hover:text-emerald-700 transition-all cursor-pointer"
          title="Segarkan Lokasi GPS"
        >
          <RefreshCw className={cn("h-4 w-4", isLocLoading && "animate-spin text-emerald-600")} />
        </button>
      </div>

      {/* Clock & Geolocation Card in #0e1620 Dark Blue */}
      <section className="bg-[#111211] text-white p-5 sm:p-7 rounded-3xl shadow-xl border border-white/10 relative overflow-hidden">
        <div className="absolute top-0 right-0 p-6 opacity-5 pointer-events-none">
          <Timer className="h-36 w-36" />
        </div>

        <div className="relative z-10 flex flex-col sm:flex-row items-center sm:items-center gap-5 sm:gap-6">
          {/* Foto Resmi dari Pemerintahan Desa di Sebelah Kiri */}
          <div className="relative shrink-0">
            {userPhotoUrl ? (
              <div className="relative h-24 w-24 sm:h-28 sm:w-28 rounded-2xl overflow-hidden border-2 border-emerald-500/40 shadow-[0_4px_20px_rgba(0,0,0,0.5)] bg-slate-900/80">
                <img
                  src={userPhotoUrl}
                  alt={personelData?.nama || "Perangkat Desa"}
                  className="h-full w-full object-cover object-top"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-[#0e1620]/80 via-transparent to-transparent pointer-events-none" />
                <div className="absolute bottom-1 left-1 right-1 px-1 py-0.5 rounded-sm bg-black/60 backdrop-blur-xs text-[8px] font-bold uppercase text-center text-emerald-400 tracking-wider truncate">
                  Perangkat Desa
                </div>
              </div>
            ) : (
              <div className="h-24 w-24 sm:h-28 sm:w-28 rounded-2xl border-2 border-white/15 bg-white/5 flex flex-col items-center justify-center text-slate-400 shadow-inner">
                <div className="h-11 w-11 rounded-full bg-emerald-600/30 border border-emerald-500/40 text-emerald-400 font-black text-base flex items-center justify-center mb-1">
                  {personelData?.nama ? personelData.nama.substring(0, 2).toUpperCase() : "PD"}
                </div>
                <span className="text-[8px] font-bold uppercase tracking-wider text-stone-400">
                  Foto Resmi
                </span>
              </div>
            )}
          </div>

          {/* Bagian Jam, Tanggal & GPS */}
          <div className="flex-1 flex flex-col justify-center text-center sm:text-left space-y-2.5 min-w-0">
            <p className="text-xs font-condensed font-extrabold uppercase tracking-[0.2em] text-emerald-400">
              {format(currentTime, "EEEE, d MMMM yyyy", { locale: localeID })}
            </p>
            <h2 className="text-4xl sm:text-5xl md:text-6xl font-condensed font-black tracking-tight leading-none">
              {format(currentTime, "HH:mm")}
              <span className="text-xl ml-2 font-mono text-emerald-400 font-bold">
                {format(currentTime, "ss")}
              </span>
            </h2>
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2.5 pt-1">
              <div className="flex items-center gap-2 bg-white/10 px-3 py-1.5 rounded-xl border border-white/10">
                <MapPin className="h-3.5 w-3.5 text-emerald-400" />
                <p className="text-[10px] font-mono font-bold uppercase tracking-wider">
                  {location ? `${location.lat.toFixed(4)}, ${location.lng.toFixed(4)}` : "MENCARI GPS..."}
                </p>
              </div>
              <div className="flex items-center gap-2 bg-white/10 px-3 py-1.5 rounded-xl border border-white/10">
                <Clock className="h-3.5 w-3.5 text-amber-400" />
                <p className="text-[10px] font-condensed font-extrabold uppercase tracking-wider">
                  JADWAL: {displaySchedule?.masuk || '--'} - {displaySchedule?.pulang || '--'}
                </p>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Jam Masuk & Pulang Stats Neumorphic */}
      <div className="grid grid-cols-2 gap-4">
        <div className="bg-[#ECE8E1] rounded-3xl p-5 shadow-[5px_5px_12px_#c9c5be,-5px_-5px_12px_#ffffff] border border-white/60 space-y-1">
          <p className="text-[10px] font-condensed font-extrabold uppercase text-slate-500 tracking-wider">Jam Masuk</p>
          <p className="text-2xl sm:text-3xl font-mono font-black text-slate-900 leading-tight">
            {todayAbsen?.jam_masuk || "--:--"}
          </p>
          {todayAbsen?.status && (
            <Badge variant="outline" className={cn(
              "text-[9px] font-condensed font-extrabold uppercase mt-1 px-2 py-0.5",
              todayAbsen.status === 'telat' ? 'text-amber-700 border-amber-300 bg-amber-500/10' :
                todayAbsen.status === 'hadir' ? 'text-emerald-700 border-emerald-300 bg-emerald-500/10' :
                  todayAbsen.status === 'izin' || todayAbsen.status === 'dinas_luar' ? 'text-sky-700 border-sky-300 bg-sky-500/10' :
                    'text-rose-700 border-rose-300 bg-rose-500/10'
            )}>
              {todayAbsen.status}
            </Badge>
          )}
        </div>

        <div className="bg-[#ECE8E1] rounded-3xl p-5 shadow-[5px_5px_12px_#c9c5be,-5px_-5px_12px_#ffffff] border border-white/60 space-y-1">
          <p className="text-[10px] font-condensed font-extrabold uppercase text-slate-500 tracking-wider">Jam Pulang</p>
          <p className="text-2xl sm:text-3xl font-mono font-black text-slate-900 leading-tight">
            {todayAbsen?.jam_pulang || "--:--"}
          </p>
          {todayAbsen?.jam_pulang && (
            <Badge variant="outline" className="text-[9px] font-condensed font-extrabold uppercase text-emerald-700 border-emerald-300 bg-emerald-500/10 mt-1 px-2 py-0.5">
              SELESAI
            </Badge>
          )}
        </div>
      </div>

      {/* Tombol Utama Presensi Neumorphic */}
      <div className="space-y-4">
        {!todayAbsen?.jam_masuk ? (
          <button
            type="button"
            onClick={handleAbsenMasuk}
            disabled={isAbsenLoading || isLocLoading || !inRadius || personelData?.aktif === false}
            className="w-full h-18 sm:h-20 rounded-3xl text-base sm:text-lg font-condensed font-extrabold uppercase tracking-wider shadow-lg hover:-translate-y-0.5 active:translate-y-0.5 transition-all flex items-center justify-center gap-3 bg-[#059669] hover:bg-[#047857] text-white disabled:opacity-50 cursor-pointer"
          >
            {isAbsenLoading ? (
              <Loader2 className="animate-spin h-6 w-6 text-white" />
            ) : (
              <Navigation className="h-6 w-6 text-white" />
            )}
            {personelData?.aktif === false ? 'AKUN NONAKTIF' : 'Catat Absen Masuk'}
          </button>
        ) : !todayAbsen?.jam_pulang ? (
          <button
            type="button"
            onClick={handleAbsenPulang}
            disabled={isAbsenLoading || isLocLoading}
            className="w-full h-18 sm:h-20 rounded-3xl text-base sm:text-lg font-condensed font-extrabold uppercase tracking-wider shadow-lg hover:-translate-y-0.5 active:translate-y-0.5 transition-all flex items-center justify-center gap-3 bg-[#0284c7] hover:bg-[#0369a1] text-white disabled:opacity-50 cursor-pointer"
          >
            {isAbsenLoading ? (
              <Loader2 className="animate-spin h-6 w-6 text-white" />
            ) : (
              <Navigation className="h-6 w-6 rotate-180 text-white" />
            )}
            Catat Absen Pulang
          </button>
        ) : (
          <div className="bg-[#ECE8E1] rounded-3xl p-6 shadow-[inset_3px_3px_6px_#c8c4be,inset_-3px_-3px_6px_#ffffff] border border-stone-300/50 text-center space-y-2">
            <CheckCircle2 className="h-10 w-10 text-emerald-600 mx-auto" />
            <p className="text-sm font-condensed font-extrabold text-emerald-800 uppercase tracking-wider">
              Presensi Hari Ini Selesai
            </p>
            <p className="text-xs text-slate-600 font-bold">
              Terima kasih atas dedikasi dan kerja keras Anda hari ini.
            </p>
          </div>
        )}

        {/* Indikator Radius GPS Neumorphic */}
        <div className={cn(
          "p-4 rounded-2xl flex items-center gap-3.5 border transition-all shadow-[5px_5px_12px_#c9c5be,-5px_-5px_12px_#ffffff]",
          inRadius ? "bg-[#ECE8E1] border-emerald-400/60" : "bg-[#ECE8E1] border-rose-400/60"
        )}>
          {inRadius ? (
            <div className="h-8 w-8 rounded-xl bg-emerald-500/20 text-emerald-700 flex items-center justify-center shrink-0">
              <CheckCircle2 className="h-5 w-5" />
            </div>
          ) : (
            <div className="h-8 w-8 rounded-xl bg-rose-500/20 text-rose-700 flex items-center justify-center shrink-0">
              <XCircle className="h-5 w-5" />
            </div>
          )}
          <div className="flex-1 min-w-0">
            <p className="text-xs font-condensed font-extrabold uppercase text-slate-800">
              {inRadius ? "Berada Dalam Radius Kantor Desa" : "Berada di Luar Radius Kantor Desa"}
            </p>
            <p className="text-[10px] text-slate-500 font-bold uppercase truncate">
              {distance ? `${Math.round(distance)} meter dari titik koordinat kantor` : "Memeriksa jangkauan GPS..."}
            </p>
          </div>
          <button
            onClick={getGeolocation}
            disabled={isLocLoading}
            className="h-8 w-8 rounded-xl bg-[#ECE8E1] shadow-[3px_3px_6px_#c8c4be,-3px_-3px_6px_#ffffff] active:shadow-[inset_2px_2px_4px_#c8c4be] flex items-center justify-center text-slate-600 hover:text-emerald-700"
            title="Update Titik Lokasi"
          >
            <RefreshCw className={cn("h-3.5 w-3.5", isLocLoading && "animate-spin text-emerald-600")} />
          </button>
        </div>
      </div>

      {/* Riwayat Kehadiran Neumorphic */}
      <section className="space-y-3.5 pt-2">
        <h3 className="text-sm font-condensed font-extrabold text-slate-900 uppercase tracking-wider flex items-center gap-2 px-1">
          <CalendarIcon className="h-4 w-4 text-emerald-700" />
          <span>Riwayat Kehadiran Bulan Ini</span>
        </h3>

        <div className="grid gap-3">
          {isHistoryLoading ? (
            <div className="py-12 text-center bg-[#ECE8E1] rounded-3xl shadow-[inset_2px_2px_5px_#c8c4be,inset_-2px_-2px_5px_#ffffff] border border-stone-300/40">
              <Loader2 className="h-6 w-6 animate-spin text-emerald-700 mx-auto" />
              <p className="text-xs font-condensed font-bold uppercase text-slate-500 mt-2">Memuat riwayat presensi...</p>
            </div>
          ) : (history || []).length === 0 ? (
            <div className="py-10 text-center bg-[#ECE8E1] rounded-3xl shadow-[inset_2px_2px_5px_#c8c4be,inset_-2px_-2px_5px_#ffffff] border border-stone-300/40">
              <p className="text-xs font-condensed font-bold uppercase text-slate-500">Belum ada catatan presensi pada periode ini.</p>
            </div>
          ) : (
            (history || []).map((h) => (
              <div
                key={h.id}
                className="p-4 bg-[#ECE8E1] rounded-2xl shadow-[4px_4px_10px_#c9c5be,-4px_-4px_10px_#ffffff] border border-white/60 flex items-center justify-between transition-all hover:scale-[1.01]"
              >
                <div>
                  <p className="text-xs font-condensed font-extrabold text-slate-900 uppercase">
                    {format(new Date(h.tanggal), "EEEE, d MMMM yyyy", { locale: localeID })}
                  </p>
                  <p className="text-[11px] font-mono text-slate-500 font-bold mt-0.5">
                    Masuk: {h.jam_masuk || "-"} • Pulang: {h.jam_pulang || "-"}
                  </p>
                </div>
                <Badge
                  className={cn(
                    "text-[9px] font-condensed font-extrabold uppercase px-2.5 py-1 rounded-lg border-0 shadow-xs",
                    h.status === 'hadir' ? 'bg-emerald-600 text-white' :
                      h.status === 'telat' ? 'bg-amber-500 text-white' :
                        h.status === 'izin' || h.status === 'dinas_luar' ? 'bg-sky-600 text-white' :
                          'bg-rose-600 text-white'
                  )}
                >
                  {h.status}
                </Badge>
              </div>
            ))
          )}
        </div>
      </section>
    </div>
  )
}
