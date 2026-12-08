'use client';

import { useState, useEffect } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import {
  signInWithEmailAndPassword,
  createUserWithEmailAndPassword,
  sendPasswordResetEmail,
  setPersistence,
  browserSessionPersistence,
} from 'firebase/auth';
import { doc, getDoc, setDoc, serverTimestamp } from 'firebase/firestore';
import {
  Loader2,
  Lock,
  Mail,
  Eye,
  EyeOff,
  ArrowLeft,
  Globe,
  ShieldCheck,
  LogOut,
  ArrowRight,
  KeyRound,
  UserPlus,
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Logo } from '@/components/logo';
import { useToast } from '@/hooks/use-toast';
import { useFirebase, useDoc, useMemoFirebase } from '@/firebase';
import {
  BOOTSTRAP_SUPERADMIN_EMAILS,
  canAccessAdminWebsite,
  isBootstrapSuperadminEmail,
} from '@/lib/auth-sync';
import { useVillageIdentity } from '@/lib/village-identity';

export default function AdminLoginPage() {
  const router = useRouter();
  const { toast } = useToast();
  const { auth, firestore, user, isUserLoading } = useFirebase();
  const { identity } = useVillageIdentity();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [mode, setMode] = useState<'login' | 'bootstrap'>('login');
  const [isLoading, setIsLoading] = useState(false);
  const [isResetting, setIsResetting] = useState(false);
  const [activeAdminEmail, setActiveAdminEmail] = useState<string | null>(null);

  const heroRef = useMemoFirebase(() => {
    if (!firestore) return null;
    return doc(firestore, 'heroImage', 'default');
  }, [firestore]);
  const { data: heroData } = useDoc<{ imageUrl: string }>(heroRef);
  const heroImageUrl =
    heroData?.imageUrl || 'https://images.unsplash.com/photo-1497366216548-37526070297c?q=80&w=2000';

  // Cek sesi aktif khusus Admin Website
  useEffect(() => {
    if (isUserLoading || typeof window === 'undefined') return;
    const activeUser = user || auth?.currentUser;
    if (!activeUser || !activeUser.email) {
      setActiveAdminEmail(null);
      return;
    }

    const verifySession = async () => {
      const userEmail = activeUser.email!.toLowerCase();
      if (isBootstrapSuperadminEmail(userEmail)) {
        setActiveAdminEmail(userEmail);
        return;
      }
      if (!firestore) return;
      try {
        const userSnap = await getDoc(doc(firestore, 'users', activeUser.uid));
        const userData = userSnap.exists() ? userSnap.data() : null;
        if (canAccessAdminWebsite(userData?.role, userEmail, userData?.status)) {
          setActiveAdminEmail(userEmail);
        } else {
          setActiveAdminEmail(null);
        }
      } catch {
        setActiveAdminEmail(null);
      }
    };

    verifySession();
  }, [user, auth, isUserLoading, firestore]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPassword = password.trim();

    if (!cleanEmail || !cleanPassword) {
      toast({
        title: 'Input Belum Lengkap',
        description: 'Masukkan email dan kata sandi Admin Website.',
        variant: 'destructive',
      });
      return;
    }

    if (cleanEmail.endsWith('@gandrungmangu.id')) {
      toast({
        title: 'Portal Login Tidak Sesuai',
        description: 'Akun Presensi/Absensi (@gandrungmangu.id) tidak dapat masuk di Portal Admin Website.',
        variant: 'destructive',
      });
      return;
    }

    setIsLoading(true);
    try {
      if (!auth) {
        throw new Error('Layanan autentikasi Firebase belum siap.');
      }

      await setPersistence(auth, browserSessionPersistence);
      const credential = await signInWithEmailAndPassword(auth, cleanEmail, cleanPassword);
      await credential.user.getIdToken(true);
      const authedEmail = credential.user.email?.toLowerCase() || '';

      let allowed = isBootstrapSuperadminEmail(authedEmail);
      let userRole = allowed ? 'superadmin' : '';
      let userStatus = 'active';

      if (!allowed && firestore) {
        const userSnap = await getDoc(doc(firestore, 'users', credential.user.uid));
        if (userSnap.exists()) {
          const data = userSnap.data();
          userRole = data?.role || '';
          userStatus = data?.status || 'active';
          allowed = canAccessAdminWebsite(userRole, authedEmail, userStatus);
        }
      }

      if (!allowed) {
        await auth.signOut();
        if (userStatus === 'disabled') {
          throw new Error('Akun Anda sedang dinonaktifkan oleh administrator.');
        }
        if (userRole === 'manajemen') {
          throw new Error(
            'Akun ini khusus untuk Portal Manajemen Desa. Silakan login melalui /manajemen/login.'
          );
        }
        throw new Error(
          'Akun tidak memiliki hak akses Admin Website. Pastikan akun sudah diintegrasikan dengan role Admin Website atau Superadmin.'
        );
      }

      if (typeof window !== 'undefined') {
        sessionStorage.setItem('isAdmin', 'true');
        sessionStorage.setItem('adminEmail', authedEmail);
        sessionStorage.setItem('adminRole', userRole || 'admin_website');
        sessionStorage.setItem('lastWorkspace', 'website');
      }

      toast({
        title: 'Login Admin Website Berhasil',
        description: `Selamat datang kembali, ${authedEmail}`,
      });

      router.replace('/admin');
    } catch (error: any) {
      let msg = error?.message || 'Gagal masuk ke Portal Admin Website.';
      if (
        error?.code === 'auth/invalid-credential' ||
        error?.code === 'auth/wrong-password' ||
        error?.code === 'auth/user-not-found'
      ) {
        msg = 'Email atau kata sandi salah, atau akun belum diintegrasikan ke Firebase Auth.';
      } else if (error?.code === 'auth/too-many-requests') {
        msg = 'Terlalu banyak percobaan login. Tunggu beberapa saat lalu coba lagi.';
      }
      toast({
        title: 'Gagal Masuk',
        description: msg,
        variant: 'destructive',
      });
    } finally {
      setIsLoading(false);
    }
  };

  const handleBootstrapActivate = async (e: React.FormEvent) => {
    e.preventDefault();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPassword = password.trim();
    const cleanConfirm = confirmPassword.trim();

    if (!isBootstrapSuperadminEmail(cleanEmail)) {
      toast({
        title: 'Email Tidak Termasuk Admin Utama',
        description: `Aktivasi awalan hanya diizinkan untuk email resmi: ${BOOTSTRAP_SUPERADMIN_EMAILS.join(', ')}.`,
        variant: 'destructive',
      });
      return;
    }

    if (cleanPassword.length < 6) {
      toast({
        title: 'Kata Sandi Terlalu Pendek',
        description: 'Kata sandi minimal harus 6 karakter.',
        variant: 'destructive',
      });
      return;
    }

    if (cleanPassword !== cleanConfirm) {
      toast({
        title: 'Konfirmasi Sandi Tidak Cocok',
        description: 'Pastikan kata sandi dan konfirmasi kata sandi sama persis.',
        variant: 'destructive',
      });
      return;
    }

    setIsLoading(true);
    try {
      if (!auth) {
        throw new Error('Layanan autentikasi Firebase belum siap.');
      }

      await setPersistence(auth, browserSessionPersistence);
      const credential = await createUserWithEmailAndPassword(auth, cleanEmail, cleanPassword);
      await credential.user.getIdToken(true);

      if (firestore) {
        try {
          await setDoc(
            doc(firestore, 'users', credential.user.uid),
            {
              uid: credential.user.uid,
              email: cleanEmail,
              nama: `Superadmin Desa ${identity.namaDesa}`,
              jabatan: 'Administrator Utama',
              role: 'superadmin',
              status: 'active',
              updatedAt: serverTimestamp(),
            },
            { merge: true }
          );
        } catch (profileErr) {
          console.warn('Gagal menulis profil users/{uid} awal:', profileErr);
        }
      }

      if (typeof window !== 'undefined') {
        sessionStorage.setItem('isAdmin', 'true');
        sessionStorage.setItem('adminEmail', cleanEmail);
        sessionStorage.setItem('adminRole', 'superadmin');
        sessionStorage.setItem('lastWorkspace', 'website');
      }

      toast({
        title: 'Aktivasi Admin Utama Berhasil',
        description: 'Anda diarahkan ke Pengaturan Akun untuk mengatur user & password akun lainnya.',
      });

      router.replace('/admin/settings?tab=akun-login');
    } catch (error: any) {
      if (error?.code === 'auth/email-already-in-use') {
        setMode('login');
        toast({
          title: 'Akun Sudah Terdaftar',
          description:
            'Email ini sudah aktif di Firebase Auth. Silakan langsung login, atau klik "Lupa Kata Sandi?" untuk mereset password.',
        });
      } else {
        toast({
          title: 'Gagal Aktivasi Awalan',
          description: error?.message || 'Terjadi kesalahan saat membuat akun Admin Utama.',
          variant: 'destructive',
        });
      }
    } finally {
      setIsLoading(false);
    }
  };

  const handlePasswordReset = async () => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !cleanEmail.includes('@')) {
      toast({
        title: 'Masukkan Email Terlebih Dahulu',
        description: 'Isi kolom email admin untuk mengirim tautan reset kata sandi.',
        variant: 'destructive',
      });
      return;
    }
    if (!auth) return;
    setIsResetting(true);
    try {
      await sendPasswordResetEmail(auth, cleanEmail);
      toast({
        title: 'Tautan Reset Terkirim',
        description: `Periksa kotak masuk / spam email ${cleanEmail} untuk mengatur ulang kata sandi.`,
      });
    } catch (err: any) {
      toast({
        title: 'Gagal Mengirim Reset Sandi',
        description: err?.message || 'Pastikan email sudah terdaftar di Firebase Authentication.',
        variant: 'destructive',
      });
    } finally {
      setIsResetting(false);
    }
  };

  const handleLogout = async () => {
    if (auth) await auth.signOut();
    localStorage.removeItem('isAdmin');
    localStorage.removeItem('adminEmail');
    localStorage.removeItem('adminRole');
    setActiveAdminEmail(null);
  };

  return (
    <div className="min-h-screen w-full grid lg:grid-cols-2 bg-[#F2F2EE] dark:bg-[#0B0C0B]">
      {/* Kolom Kiri: Form Login Admin Website */}
      <div className="flex flex-col justify-between p-6 sm:p-10 lg:p-14">
        <div className="flex items-center justify-between">
          <Link href="/login" className="inline-flex items-center gap-2 text-xs font-semibold text-slate-600 hover:text-[#B09582] transition-colors">
            <ArrowLeft className="h-4 w-4" />
            <span>Pilih Portal Lain</span>
          </Link>
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#F2F2EE] dark:bg-cyan-950/60 border border-[#B09582]/35 dark:border-cyan-800 text-[11px] font-bold text-[#B09582] dark:text-[#B09582]">
            <Globe className="h-3.5 w-3.5" />
            Admin Website
          </span>
        </div>

        <div className="w-full max-w-md mx-auto my-8 space-y-6">
          <div className="space-y-3">
            <Logo />
            <div className="pt-1">
              <p className="text-[11px] font-bold uppercase tracking-widest text-[#B09582]">
                Portal Terpisah • Pengaturan &amp; Publikasi
              </p>
              <h1 className="text-2xl font-extrabold tracking-tight text-[#141514] dark:text-white">
                Login Admin Website
              </h1>
            </div>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              Khusus pengelola portal publik, berita, profil desa, layanan surat, dan pengaturan akun Desa {identity.namaDesa}.
            </p>
          </div>

          {activeAdminEmail ? (
            <div className="rounded-2xl border border-emerald-200 bg-emerald-50/70 dark:bg-emerald-950/30 dark:border-emerald-800 p-5 space-y-4">
              <div className="flex items-start gap-3">
                <ShieldCheck className="h-5 w-5 text-emerald-600 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="text-sm font-bold text-emerald-900 dark:text-emerald-200">
                    Sesi Admin Website Aktif
                  </p>
                  <p className="text-xs text-emerald-700 dark:text-emerald-300 break-all">
                    Masuk sebagai <span className="font-mono font-semibold">{activeAdminEmail}</span>
                  </p>
                </div>
              </div>
              <div className="flex flex-col sm:flex-row gap-2">
                <Button onClick={() => router.push('/admin')} className="flex-1 bg-[#111211] hover:bg-[#B09582] text-white text-xs font-bold h-10 rounded-xl">
                  Masuk Dashboard Admin
                  <ArrowRight className="ml-2 h-4 w-4" />
                </Button>
                <Button
                  variant="outline"
                  onClick={() => router.push('/admin/settings?tab=akun-login')}
                  className="text-xs font-semibold h-10 rounded-xl border-[#B09582]/50 text-[#B09582] hover:bg-[#F2F2EE]"
                >
                  <KeyRound className="mr-1.5 h-3.5 w-3.5" />
                  Atur User &amp; Sandi
                </Button>
                <Button variant="outline" onClick={handleLogout} className="text-xs font-semibold h-10 rounded-xl">
                  <LogOut className="mr-1.5 h-3.5 w-3.5" />
                  Ganti Akun
                </Button>
              </div>
            </div>
          ) : mode === 'bootstrap' ? (
            <form onSubmit={handleBootstrapActivate} className="space-y-4 bg-white dark:bg-[#161716] p-6 rounded-2xl border border-[#B09582]/35 dark:border-cyan-900/60 shadow-sm">
              <div className="rounded-xl bg-[#F2F2EE] dark:bg-cyan-950/40 border border-[#B09582]/30 dark:border-cyan-800/60 p-3 space-y-1.5">
                <p className="text-xs font-bold text-[#B09582] dark:text-[#B09582] flex items-center gap-1.5">
                  <UserPlus className="h-3.5 w-3.5" />
                  Aktivasi Awalan Admin Utama (Superadmin)
                </p>
                <p className="text-[11px] text-slate-600 dark:text-slate-300 leading-relaxed">
                  Gunakan salah satu email resmi di bawah ini untuk mengaktifkan akun Superadmin pertama kali. Setelah berhasil, Anda langsung masuk ke menu <strong>Manajemen Akun</strong> untuk mengatur user &amp; password masing-masing portal.
                </p>
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {BOOTSTRAP_SUPERADMIN_EMAILS.map((bootEmail) => (
                    <button
                      key={bootEmail}
                      type="button"
                      onClick={() => setEmail(bootEmail)}
                      className={`text-[10px] font-mono px-2 py-1 rounded-lg border transition-colors ${
                        email.trim().toLowerCase() === bootEmail
                          ? 'bg-[#B09582] text-white border-[#B09582]'
                          : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-white/10 hover:border-[#B09582]'
                      }`}
                    >
                      {bootEmail}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="bootstrap-email" className="text-xs font-semibold">
                  Email Admin Utama Resmi
                </Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <Input
                    id="bootstrap-email"
                    type="email"
                    placeholder="desagandrungmangu@gmail.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={isLoading}
                    className="pl-9 h-10 text-sm rounded-xl"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="bootstrap-password" className="text-xs font-semibold">
                  Buat Kata Sandi Baru (min. 6 karakter)
                </Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <Input
                    id="bootstrap-password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Minimal 6 karakter"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={isLoading}
                    autoComplete="new-password"
                    className="pl-9 pr-10 h-10 text-sm rounded-xl"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    tabIndex={-1}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="bootstrap-confirm" className="text-xs font-semibold">
                  Konfirmasi Kata Sandi
                </Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <Input
                    id="bootstrap-confirm"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="Ulangi kata sandi"
                    value={confirmPassword}
                    onChange={(e) => setConfirmPassword(e.target.value)}
                    disabled={isLoading}
                    autoComplete="new-password"
                    className="pl-9 h-10 text-sm rounded-xl"
                  />
                </div>
              </div>

              <Button
                type="submit"
                disabled={isLoading}
                className="w-full h-11 rounded-xl bg-[#B09582] hover:bg-[#111211] text-white font-bold text-sm"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Mengaktifkan Akun Superadmin...
                  </>
                ) : (
                  <>
                    Aktifkan &amp; Masuk ke Pengaturan Akun
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </>
                )}
              </Button>

              <div className="pt-2 border-t border-slate-100 dark:border-white/5 text-center">
                <button
                  type="button"
                  onClick={() => setMode('login')}
                  className="text-[11px] font-semibold text-slate-500 hover:text-[#B09582] transition-colors"
                >
                  ← Kembali ke Form Login Admin
                </button>
              </div>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="space-y-4 bg-white dark:bg-[#161716] p-6 rounded-2xl border border-slate-200 dark:border-white/10 shadow-sm">
              <div className="space-y-1.5">
                <Label htmlFor="admin-email" className="text-xs font-semibold">
                  Email Admin Website
                </Label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <Input
                    id="admin-email"
                    type="email"
                    placeholder="desagandrungmangu@gmail.com"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    disabled={isLoading}
                    autoComplete="email"
                    className="pl-9 h-10 text-sm rounded-xl"
                  />
                </div>
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="admin-password" className="text-xs font-semibold">
                  Kata Sandi
                </Label>
                <div className="relative">
                  <Lock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <Input
                    id="admin-password"
                    type={showPassword ? 'text' : 'password'}
                    placeholder="••••••••"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    disabled={isLoading}
                    autoComplete="current-password"
                    className="pl-9 pr-10 h-10 text-sm rounded-xl"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword((prev) => !prev)}
                    className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                    tabIndex={-1}
                  >
                    {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                  </button>
                </div>
              </div>

              <Button
                type="submit"
                disabled={isLoading}
                className="w-full h-11 rounded-xl bg-[#111211] hover:bg-[#B09582] text-white font-bold text-sm"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                    Memverifikasi Akses...
                  </>
                ) : (
                  <>
                    Masuk Admin Website
                    <ArrowRight className="ml-2 h-4 w-4" />
                  </>
                )}
              </Button>

              <div className="pt-2 border-t border-slate-100 dark:border-white/5 flex flex-col gap-2 text-center">
                <div className="flex items-center justify-between gap-2 text-[11px]">
                  <button
                    type="button"
                    onClick={() => {
                      if (!email) setEmail(BOOTSTRAP_SUPERADMIN_EMAILS[0]);
                      setMode('bootstrap');
                    }}
                    className="font-semibold text-[#B09582] hover:underline flex items-center gap-1"
                  >
                    <UserPlus className="h-3.5 w-3.5" />
                    Aktivasi Awalan Admin Utama
                  </button>
                  <button
                    type="button"
                    onClick={handlePasswordReset}
                    disabled={isResetting}
                    className="font-semibold text-slate-500 hover:text-[#B09582] transition-colors disabled:opacity-50"
                  >
                    {isResetting ? 'Mengirim...' : 'Lupa Kata Sandi?'}
                  </button>
                </div>
                <Link
                  href="/manajemen/login"
                  className="text-[11px] font-semibold text-slate-500 hover:text-[#B09582] transition-colors"
                >
                  Ingin masuk ke Portal Manajemen Desa? Klik di sini →
                </Link>
              </div>
            </form>
          )}
        </div>

        <p className="text-[11px] text-slate-400 text-center lg:text-left">
          Pemerintah Desa {identity.namaDesa} • Autentikasi Terpisah Berbasis Role Firebase
        </p>
      </div>

      {/* Kolom Kanan: Visual Editorial */}
      <div className="hidden lg:block relative overflow-hidden bg-[#111211]">
        <Image
          src={heroImageUrl}
          alt={`Desa ${identity.namaDesa}`}
          fill
          className="object-cover opacity-35"
          priority
        />
        <div className="absolute inset-0 bg-gradient-to-t from-[#0B0C0B] via-[#0B0C0B]/70 to-transparent" />
        <div className="relative z-10 h-full flex flex-col justify-end p-14 text-white space-y-4">
          <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white/10 backdrop-blur-md border border-white/15 w-fit text-xs font-semibold">
            <ShieldCheck className="h-4 w-4 text-[#B09582]" />
            Zona Administrasi Website Publik
          </div>
          <h2 className="text-3xl font-extrabold leading-tight">
            Kendali Penuh Konten, Layanan Surat &amp; Hak Akses Sistem
          </h2>
          <p className="text-sm text-slate-300 max-w-md leading-relaxed">
            Portal ini berdiri sendiri terpisah dari Sistem Manajemen Desa untuk menjaga keamanan data dan pemisahan tugas antar operator.
          </p>
        </div>
      </div>
    </div>
  );
}
