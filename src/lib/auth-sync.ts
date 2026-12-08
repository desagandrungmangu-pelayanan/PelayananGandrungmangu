"use client"

import { initializeApp, getApps } from "firebase/app"
import {
  getAuth,
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  updatePassword,
  sendPasswordResetEmail,
  signOut
} from "firebase/auth"
import { firebaseConfig } from "@/firebase/config"
import { SystemAccountRole } from "@/lib/types"

/**
 * Email bootstrap resmi desa yang selalu diizinkan masuk sebagai Superadmin
 * bahkan sebelum dokumen `users/{uid}` dibuat.
 */
export const BOOTSTRAP_SUPERADMIN_EMAILS = [
  "gandrungmangu@gmail.id",
  "desagandrungmangu@gmail.com",
  "pemdesgandrungmangu@gmail.com",
  "gandrungmangu.desa@mail.id",
] as const

export function isBootstrapSuperadminEmail(email?: string | null): boolean {
  if (!email) return false
  return BOOTSTRAP_SUPERADMIN_EMAILS.includes(email.toLowerCase().trim() as any)
}

export function canAccessAdminWebsite(role?: string | null, email?: string | null, status?: string | null): boolean {
  if (status === "disabled") return false
  if (isBootstrapSuperadminEmail(email)) return true
  return !!role && ["admin_website", "superadmin", "admin", "admin_desa"].includes(role)
}

export function canAccessManajemen(role?: string | null, email?: string | null, status?: string | null): boolean {
  if (status === "disabled") return false
  if (isBootstrapSuperadminEmail(email)) return true
  return !!role && ["manajemen", "superadmin"].includes(role)
}

export function canAccessAdminAbsensi(role?: string | null, email?: string | null, status?: string | null): boolean {
  if (status === "disabled") return false
  if (isBootstrapSuperadminEmail(email)) return true
  const cleanEmail = email?.toLowerCase().trim() || ""
  if (cleanEmail === "admin@gandrungmangu.id" || cleanEmail === "admingandrungmangu@gandrungmangu.id") return true
  return !!role && ["admin_absensi", "superadmin"].includes(role)
}

export function getRoleLabel(role?: SystemAccountRole | string | null): string {
  switch (role) {
    case "superadmin":
      return "Superadmin (Semua Portal)"
    case "admin_website":
    case "admin":
    case "admin_desa":
      return "Admin Website"
    case "manajemen":
      return "Manajemen Desa"
    case "admin_absensi":
      return "Admin Absensi"
    default:
      return role || "Tidak Dikenal"
  }
}

/**
 * Inisialisasi Firebase Auth pada app sekunder agar tidak mengganggu sesi aktif
 * administrator yang sedang login di browser.
 */
export function getSecondaryAuth() {
  const secondaryAppName = "SecondaryAuthApp"
  const existingApp = getApps().find(app => app.name === secondaryAppName)
  const secondaryApp = existingApp || initializeApp(firebaseConfig, secondaryAppName)
  return getAuth(secondaryApp)
}

/**
 * Sinkronisasi satu akun (Admin Website / Manajemen / Personel) ke Firebase Authentication.
 * Menggunakan SecondaryAuthApp sehingga sesi admin yang sedang login TIDAK ter-logout.
 *
 * @param email - Email login (misal: operator@gandrungmangu.desa.id atau gmail)
 * @param password - Kata sandi baru/aktif (minimal 6 karakter)
 * @param oldPassword - Kata sandi lama (opsional, jika ingin mengganti kata sandi akun yang sudah ada)
 */
export async function syncUserToFirebaseAuth(
  email: string,
  password: string,
  oldPassword?: string
): Promise<{ success: boolean; created?: boolean; updated?: boolean; uid?: string; message?: string }> {
  const secondaryAuth = getSecondaryAuth()
  const cleanEmail = email.toLowerCase().trim()
  const cleanPassword = password.trim()

  if (!cleanEmail || !cleanEmail.includes("@")) {
    return { success: false, message: "Format email tidak valid." }
  }
  if (!cleanPassword || cleanPassword.length < 6) {
    return { success: false, message: "Kata sandi minimal 6 karakter." }
  }

  try {
    // 1. Coba daftarkan sebagai akun baru di Firebase Authentication
    const userCredential = await createUserWithEmailAndPassword(secondaryAuth, cleanEmail, cleanPassword)
    const uid = userCredential.user.uid
    await signOut(secondaryAuth)
    return { success: true, created: true, uid, message: "Akun baru berhasil dibuat di Firebase Auth." }
  } catch (createErr: any) {
    // 2. Jika akun sudah terdaftar di Firebase Auth (auth/email-already-in-use)
    if (createErr.code === "auth/email-already-in-use") {
      try {
        // A. Coba login dengan password saat ini (memastikan password sinkron & mengambil UID)
        try {
          const cred = await signInWithEmailAndPassword(secondaryAuth, cleanEmail, cleanPassword)
          const uid = cred.user.uid
          await signOut(secondaryAuth)
          return {
            success: true,
            updated: false,
            uid,
            message: "Akun sudah terdaftar di Firebase Auth & kata sandi cocok.",
          }
        } catch {
          // B. Jika login dengan password baru gagal, coba login dengan oldPassword atau password bawaan/historis
          const prefix = cleanEmail.split("@")[0]
          const candidatePasswords = Array.from(new Set([
            oldPassword,
            "arum123",
            "gandrungmangu123",
            `${prefix}123`,
            "123456",
            "admin123",
            "superadmin00"
          ])).filter(Boolean) as string[]

          for (const cand of candidatePasswords) {
            try {
              const cred = await signInWithEmailAndPassword(secondaryAuth, cleanEmail, cand)
              try {
                await updatePassword(cred.user, cleanPassword)
              } catch (pwUpErr: any) {
                console.warn(`Update password untuk ${cleanEmail} warning:`, pwUpErr.message)
              }
              const uid = cred.user.uid
              await signOut(secondaryAuth)
              return {
                success: true,
                updated: true,
                uid,
                message: "Kata sandi akun di Firebase Auth berhasil diperbarui.",
              }
            } catch {
              // lanjut ke kandidat berikutnya
            }
          }
        }
      } catch (authUpdateErr: any) {
        console.warn(`Sinkronisasi password Auth untuk ${cleanEmail}:`, authUpdateErr.message)
      }
      return {
        success: false,
        message:
          "Email sudah terdaftar di Firebase Auth dengan kata sandi berbeda. Masukkan kata sandi lama atau gunakan tombol Kirim Reset Password.",
      }
    }
    return { success: false, message: createErr.message || "Gagal menyinkronkan ke Firebase Auth." }
  } finally {
    try {
      await signOut(secondaryAuth)
    } catch { }
  }
}

/**
 * Mengirim email reset kata sandi resmi dari Firebase Authentication
 * (digunakan jika admin ingin mereset akun yang sudah terdaftar namun lupa kata sandi lamanya).
 */
export async function sendAccountPasswordReset(email: string): Promise<{ success: boolean; message: string }> {
  const secondaryAuth = getSecondaryAuth()
  const cleanEmail = email.toLowerCase().trim()
  try {
    await sendPasswordResetEmail(secondaryAuth, cleanEmail)
    return {
      success: true,
      message: `Tautan reset kata sandi telah dikirim ke ${cleanEmail}.`,
    }
  } catch (err: any) {
    return {
      success: false,
      message: err?.message || "Gagal mengirim email reset kata sandi.",
    }
  }
}
