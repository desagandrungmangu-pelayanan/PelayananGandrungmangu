"use client"

import { useEffect } from "react"
import { useRouter } from "next/navigation"
import { Loader2 } from "lucide-react"

export default function AbsensiRedirectPage() {
  const router = useRouter()

  useEffect(() => {
    // Gerbang /absensi/ selalu mengarahkan ke form login presensi agar wajib isi user & password
    router.replace("/absensi/login/")
  }, [router])

  return (
    <div className="flex h-screen w-full items-center justify-center bg-[#ECE8E1] neu-canvas">
      <Loader2 className="h-10 w-10 animate-spin text-emerald-700/40" />
    </div>
  )
}
