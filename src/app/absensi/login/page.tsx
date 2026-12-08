"use client"

import { useEffect, useState } from "react"
import { useRouter } from "next/navigation"
import { useAuth, useFirestore } from "@/firebase"
import { LogIn, UserCheck, Eye, EyeOff, ArrowLeft, ArrowRight, User, KeyRound, Loader2 } from "lucide-react"
import { useToast } from "@/hooks/use-toast"
import { zodResolver } from "@hookform/resolvers/zod"
import { useForm } from "react-hook-form"
import * as z from "zod"
import { Form, FormControl, FormField, FormItem, FormLabel, FormMessage } from "@/components/ui/form"
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  signOut,
  setPersistence,
  browserSessionPersistence,
} from "firebase/auth"
import { collection, query, where, getDocs, limit, doc } from "firebase/firestore"
import { setDocumentNonBlocking } from "@/firebase/non-blocking-updates"
import Link from "next/link"

const loginSchema = z.object({
  username: z.string().min(1, "Username aparatur / ID perangkat harus diisi."),
  password: z.string().min(1, "Kata sandi harus diisi."),
})

export default function AbsensiLoginPage() {
  const auth = useAuth()
  const db = useFirestore()
  const router = useRouter()
  const { toast } = useToast()
  const [isProcessing, setIsProcessing] = useState(false)
  const [showPassword, setShowPassword] = useState(false)
  const [mounted, setMounted] = useState(false)

  // Tandai komponen mounted (tidak memaksa signOut otomatis agar tidak mengganggu sesi tab lain)
  useEffect(() => {
    setMounted(true)
  }, [])

  const form = useForm<z.infer<typeof loginSchema>>({
    resolver: zodResolver(loginSchema),
    defaultValues: { username: "", password: "" },
  })

  async function onSubmit(values: z.infer<typeof loginSchema>) {
    if (!db || !auth) return
    setIsProcessing(true)
    try {
      const cleanUsername = values.username.trim().toLowerCase()

      // 0. KEAMANAN: Blokir akun admin agar tidak bisa login di portal absensi karyawan mandiri
      if (
        cleanUsername === "admingandrungmangu" ||
        cleanUsername === "admin@gandrungmangu.id" ||
        cleanUsername === "admin"
      ) {
        throw new Error(
          "Akun Administrator tidak dapat digunakan untuk presensi mandiri. Silakan login melalui Portal Admin Absensi (/absensi-admin/login)."
        )
      }

      let targetEmail = `${cleanUsername}@gandrungmangu.id`
      let userDocId: string | null = null
      let displayName = cleanUsername
      let matchedUserData: any = null

      // 1. Cari user di database 'personel' berdasarkan username
      try {
        const personelRef = collection(db, "personel")
        const q = query(personelRef, where("username", "==", cleanUsername), limit(1))
        const querySnapshot = await getDocs(q)

        if (!querySnapshot.empty) {
          const userDoc = querySnapshot.docs[0]
          const userData = userDoc.data()
          userDocId = userDoc.id
          matchedUserData = userData
          targetEmail = (userData.email || targetEmail).toLowerCase()
          displayName = userData.nama || cleanUsername

          // Blokir jika akun memiliki role admin
          if (userData.role === "admin" || userData.role === "admin_absensi" || userData.is_admin === true) {
            throw new Error(
              "Akun Administrator tidak dapat digunakan untuk presensi mandiri. Silakan login melalui Portal Admin Absensi (/absensi-admin/login)."
            )
          }

          if (userData.aktif === false) {
            throw new Error("Akun Anda telah dinonaktifkan oleh Administrator. Hubungi Admin Desa.")
          }
        }
      } catch (dbErr: any) {
        if (dbErr.message?.includes("Akun Administrator")) {
          throw dbErr
        }
        console.warn("Username lookup warning:", dbErr.message)
      }

      // 2. Login ke Firebase Auth dengan sinkronisasi otomatis jika belum ada di Auth
      let userCredential: any
      try {
        await setPersistence(auth, browserSessionPersistence)
        userCredential = await signInWithEmailAndPassword(auth, targetEmail, values.password)
      } catch (authErr: any) {
        // Fallback: Jika data akun ada di database Firestore 'personel' dan passwordnya cocok,
        // daftarkan secara otomatis ke Firebase Authenticator agar login langsung berhasil
        if (
          userDocId &&
          matchedUserData &&
          matchedUserData.password === values.password &&
          (authErr.code === "auth/user-not-found" || authErr.code === "auth/invalid-credential")
        ) {
          try {
            userCredential = await createUserWithEmailAndPassword(auth, targetEmail, values.password)
          } catch (createErr: any) {
            throw authErr
          }
        } else {
          throw authErr
        }
      }

      const currentUser = userCredential.user

      // Verifikasi ganda pasca autentikasi untuk mendeteksi email admin
      if (currentUser.email === "admin@gandrungmangu.id" || currentUser.uid === "sYuWEkzcvbUr1mYltcTqzxXEIr53") {
        await signOut(auth)
        throw new Error(
          "Akun Administrator tidak dapat digunakan untuk presensi mandiri. Silakan login melalui Portal Admin Absensi (/absensi-admin/login)."
        )
      }

      // 3. AUTO-SYNC UID (NON-BLOCKING)
      if (userDocId) {
        setDocumentNonBlocking(
          doc(db, "personel", userDocId),
          {
            uid: currentUser.uid,
            email: targetEmail,
            last_login: new Date().toISOString(),
          },
          { merge: true }
        )
      }

      toast({
        title: "Berhasil Masuk Presensi",
        description: `Selamat bertugas, ${displayName}.`,
      })

      router.push("/absensi/dashboard/")
    } catch (error: any) {
      console.error("Login Error:", error)
      let msg = "Gagal masuk. Periksa kembali username dan kata sandi Anda."

      if (
        error.code === "auth/invalid-credential" ||
        error.code === "auth/wrong-password" ||
        error.code === "auth/user-not-found"
      ) {
        msg = "Username atau kata sandi salah. Pastikan sudah sesuai dengan data di Manajemen Akun."
      } else if (error.message?.includes("Missing or insufficient permissions")) {
        msg = "Kendala izin akses sistem. Silakan muat ulang halaman atau hubungi Admin."
      } else {
        msg = error.message || msg
      }

      toast({ variant: "destructive", title: "Gagal Masuk", description: msg })
    } finally {
      setIsProcessing(false)
    }
  }

  if (!mounted) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-[#ECE8E1] neu-canvas">
        <Loader2 className="h-8 w-8 animate-spin text-emerald-700/50" />
      </div>
    )
  }

  return (
    <div className="min-h-screen bg-[#ECE8E1] neu-canvas flex items-center justify-center p-4 sm:p-6 text-slate-800 font-sans">
      <div className="neu-card-elevated rounded-[28px] sm:rounded-[36px] w-full max-w-[440px] p-7 sm:p-10 border border-white/80 relative shadow-2xl animate-in fade-in zoom-in-95 duration-300">
        {/* Tombol Kembali ke Login Utama */}
        <Link
          href="/login"
          title="Kembali ke Portal Login Utama"
          className="neu-btn-circle h-10 w-10 text-slate-600 hover:text-slate-900 absolute left-6 top-6 transition-all"
        >
          <ArrowLeft className="h-4 w-4" />
        </Link>

        {/* Badge Pill Header */}
        <div className="flex justify-center mb-3 pt-2">
          <span className="neu-pill px-3 py-1 rounded-full text-[9.5px] font-sans font-bold uppercase tracking-widest text-emerald-800 bg-[#ECE8E1] border border-white/80">
            Portal Karyawan • GPS Presensi
          </span>
        </div>

        {/* Emblem Ikon Neumorphism */}
        <div className="neu-convex mx-auto h-20 w-20 rounded-2xl flex items-center justify-center shadow-md mb-4 bg-gradient-to-br from-white/90 to-[#ded8cd]">
          <UserCheck className="h-10 w-10 text-emerald-700" />
        </div>

        {/* Judul & Keterangan */}
        <div className="text-center space-y-1 mb-6">
          <h1 className="text-2xl sm:text-[26px] font-display font-light uppercase tracking-tight text-slate-900">
            Absensi Aparatur
          </h1>
          <p className="text-xs text-slate-600 font-sans max-w-xs mx-auto">
            Presensi mandiri harian perangkat &amp; staf desa berbasis titik lokasi GPS kantor
          </p>
        </div>

        {/* Form Login Presensi */}
        <Form {...form}>
          <form onSubmit={form.handleSubmit(onSubmit)} className="space-y-4" autoComplete="off">
            <FormField
              control={form.control}
              name="username"
              render={({ field }) => (
                <FormItem className="space-y-1.5">
                  <FormLabel className="text-[10.5px] font-sans font-bold uppercase tracking-wider text-slate-700 ml-1">
                    Username / ID Aparatur
                  </FormLabel>
                  <FormControl>
                    <div className="neu-inset rounded-xl flex items-center px-3.5 h-12 bg-[#ECE8E1] border border-white/60 focus-within:ring-2 focus-within:ring-emerald-500/30 transition-all">
                      <User className="h-4 w-4 text-slate-400 shrink-0" />
                      <input
                        placeholder="Contoh: fitri (huruf kecil)"
                        {...field}
                        className="w-full border-0 bg-transparent text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-0 px-2.5"
                        autoComplete="off"
                      />
                    </div>
                  </FormControl>
                  <FormMessage className="text-xs text-red-600 ml-1" />
                </FormItem>
              )}
            />

            <FormField
              control={form.control}
              name="password"
              render={({ field }) => (
                <FormItem className="space-y-1.5">
                  <FormLabel className="text-[10.5px] font-sans font-bold uppercase tracking-wider text-slate-700 ml-1">
                    Kata Sandi
                  </FormLabel>
                  <FormControl>
                    <div className="neu-inset rounded-xl flex items-center px-3.5 h-12 bg-[#ECE8E1] border border-white/60 focus-within:ring-2 focus-within:ring-emerald-500/30 transition-all">
                      <KeyRound className="h-4 w-4 text-slate-400 shrink-0" />
                      <input
                        type={showPassword ? "text" : "password"}
                        placeholder="••••••••"
                        {...field}
                        className="w-full border-0 bg-transparent text-sm font-medium text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-0 px-2.5"
                        autoComplete="new-password"
                      />
                      <button
                        type="button"
                        tabIndex={-1}
                        onClick={() => setShowPassword(!showPassword)}
                        className="p-1 text-slate-400 hover:text-slate-700 transition-colors cursor-pointer shrink-0"
                        aria-label={showPassword ? "Sembunyikan kata sandi" : "Tampilkan kata sandi"}
                      >
                        {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                      </button>
                    </div>
                  </FormControl>
                  <FormMessage className="text-xs text-red-600 ml-1" />
                </FormItem>
              )}
            />

            <button
              type="submit"
              disabled={isProcessing}
              className="neu-btn-primary w-full h-12 rounded-xl text-xs sm:text-sm font-sans font-extrabold uppercase tracking-wider shadow-md hover:-translate-y-0.5 active:translate-y-0.5 transition-all flex items-center justify-center gap-2 mt-4 disabled:opacity-60 cursor-pointer text-white"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="h-4 w-4 animate-spin text-white" />
                  <span>Memverifikasi Akun...</span>
                </>
              ) : (
                <>
                  <LogIn className="h-4 w-4 text-white" />
                  <span>Masuk Presensi</span>
                </>
              )}
            </button>
          </form>
        </Form>

        {/* Footer Link & Akses Cepat */}
        <div className="pt-5 mt-6 border-t border-slate-300/60 flex flex-col items-center gap-2 text-center">
          <Link
            href="/absensi-admin/login"
            className="text-[11px] font-sans text-slate-600 hover:text-amber-800 transition-colors flex items-center gap-1 font-semibold group"
          >
            <span>Login sebagai Administrator Absensi?</span>
            <ArrowRight className="h-3 w-3 text-amber-700 group-hover:translate-x-0.5 transition-transform" />
          </Link>
          <Link
            href="/login"
            className="text-[10px] font-sans font-semibold uppercase tracking-wider text-slate-500 hover:text-slate-800 transition-colors inline-flex items-center gap-1 mt-1"
          >
            <ArrowLeft className="h-3 w-3" />
            <span>Kembali ke Portal Login Utama</span>
          </Link>
        </div>
      </div>
    </div>
  )
}
