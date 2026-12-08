'use client';

import { SidebarProvider, SidebarInset, SidebarTrigger } from '@/components/ui/sidebar';
import { ManajemenSidebar } from '@/components/layout/ManajemenSidebar';
import { BottomNav } from '@/components/layout/BottomNav';
import { Toaster } from '@/components/ui/toaster';
import { Button } from '@/components/ui/button';
import { Settings, Loader2, ArrowRightLeft } from 'lucide-react';
import Link from 'next/link';
import { useState, useEffect } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { useFirebase, useFirestore } from '@/firebase';
import { useVillageIdentity } from '@/lib/village-identity';
import { canAccessManajemen, isBootstrapSuperadminEmail } from '@/lib/auth-sync';
import { doc, getDoc } from 'firebase/firestore';

function ManagementGuard({ children }: { children: React.ReactNode }) {
  const { auth, user, isUserLoading } = useFirebase();
  const db = useFirestore();
  const router = useRouter();
  const [authorized, setAuthorized] = useState(false);
  useVillageIdentity();

  useEffect(() => {
    if (!isUserLoading) {
      const activeUser = user || auth?.currentUser;

      if (!activeUser) {
        if (typeof window !== 'undefined') {
          localStorage.removeItem('isAdmin');
          localStorage.removeItem('adminEmail');
          localStorage.removeItem('adminRole');
          localStorage.removeItem('lastWorkspace');
        }
        setAuthorized(false);
        router.replace('/manajemen/login');
        return;
      }

      const checkManagementAccess = async () => {
        const email = activeUser.email?.toLowerCase() || '';

        // 1. ISOLASI: Blokir akun Admin Absensi & Perangkat Absensi dari Manajemen Desa
        if (email.endsWith('@gandrungmangu.id') || email === 'admingandrungmangu@gandrungmangu.id') {
          if (email.startsWith('admingandrungmangu') || email === 'admin@gandrungmangu.id') {
            setAuthorized(false);
            router.replace('/absensi-admin/dashboard');
            return;
          }
          setAuthorized(false);
          router.replace('/absensi/dashboard');
          return;
        }

        // 2. Izinkan email bootstrap Superadmin resmi desa
        if (isBootstrapSuperadminEmail(email)) {
          setAuthorized(true);
          return;
        }

        // 3. Verifikasi ketat berbasis role di Firestore users/{uid}
        if (db) {
          try {
            const userSnap = await getDoc(doc(db, 'users', activeUser.uid));
            if (userSnap.exists()) {
              const uData = userSnap.data();
              if (canAccessManajemen(uData?.role, email, uData?.status)) {
                setAuthorized(true);
                return;
              }
              if (['admin_website', 'admin', 'admin_desa'].includes(uData?.role) && uData?.status !== 'disabled') {
                setAuthorized(false);
                router.replace('/admin');
                return;
              }
            }
          } catch (err) {
            console.error('Error verifying management access:', err);
          }
        }

        if (typeof window !== 'undefined') {
          localStorage.removeItem('isAdmin');
          localStorage.removeItem('adminEmail');
          localStorage.removeItem('adminRole');
          localStorage.removeItem('lastWorkspace');
        }
        setAuthorized(false);
        router.replace('/manajemen/login');
      };

      checkManagementAccess();
    }
  }, [user, auth, isUserLoading, router, db]);

  if (isUserLoading || !authorized) {
    return (
      <div className="h-screen w-full flex flex-col items-center justify-center bg-[#F2F2EE] dark:bg-[#0B0C0B] font-sans">
        <div className="flex flex-col items-center bg-white dark:bg-[#161716] p-8 rounded-2xl border border-[#141514]/10 dark:border-white/10 shadow-sm">
          <div className="h-12 w-12 rounded-xl bg-[#EEF5F8] dark:bg-cyan-950/60 flex items-center justify-center mb-4">
            <Loader2 className="h-6 w-6 animate-spin text-[#B09582] dark:text-[#B09582]" />
          </div>
          <p className="text-xs font-bold text-[#141514] dark:text-slate-200 uppercase tracking-wider">
            Memverifikasi Akses Manajemen Desa...
          </p>
        </div>
      </div>
    );
  }

  return <>{children}</>;
}

export default function ManajemenLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [mounted, setMounted] = useState(false);
  const isLoginRoute = pathname === '/manajemen/login' || pathname?.startsWith('/manajemen/login/');

  useEffect(() => {
    setMounted(true);
  }, []);

  if (isLoginRoute) {
    return (
      <>
        {children}
        <Toaster />
      </>
    );
  }

  if (!mounted) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-[#F2F2EE] dark:bg-[#0B0C0B]">
        <div className="flex flex-col items-center bg-white dark:bg-[#161716] p-8 rounded-2xl border border-[#141514]/10 dark:border-white/10 shadow-sm">
          <Loader2 className="h-8 w-8 animate-spin text-[#B09582] dark:text-[#B09582]" />
        </div>
      </div>
    );
  }

  return (
    <ManagementGuard>
      <SidebarProvider>
        <div className="flex min-h-screen w-full overflow-hidden bg-[#F2F2EE] dark:bg-[#0B0C0B] font-sans transition-colors duration-300">
          <ManajemenSidebar />
          <SidebarInset className="flex-1 flex flex-col min-w-0 bg-[#F2F2EE] dark:bg-[#0B0C0B] transition-colors duration-300">
            {/* Header Mobile */}
            <header className="sticky top-0 z-40 flex h-14 shrink-0 items-center justify-between border-b border-white/10 bg-[#111211] px-4 md:hidden text-white shadow-xs">
              <div className="flex items-center gap-2">
                <SidebarTrigger className="h-9 w-9 rounded-xl bg-[#B09582] hover:bg-[#C1A693] text-white shadow-md active:scale-95 transition-all" />
                <span className="font-hero font-extrabold text-sm text-white uppercase tracking-wider">Manajemen Desa</span>
              </div>
              <div className="flex items-center gap-1.5">
                <Link href="/admin/surat">
                  <Button variant="outline" size="sm" className="h-8 px-2.5 text-[10px] font-condensed font-extrabold uppercase text-slate-200 bg-white/5 border-white/15 hover:bg-white/10 hover:text-white gap-1 rounded-full">
                    <ArrowRightLeft className="h-3.5 w-3.5 text-[#B09582]" />
                    <span className="hidden min-[380px]:inline">Web Admin</span>
                  </Button>
                </Link>
                <Button variant="ghost" size="icon" asChild className="rounded-full h-8 w-8 text-slate-300 hover:text-white hover:bg-white/10">
                  <Link href="/manajemen/settings">
                    <Settings className="h-4 w-4" />
                  </Link>
                </Button>
              </div>
            </header>

            {/* Main Content Area */}
            <main className="flex-1 w-full max-w-screen-2xl mx-auto p-0 overflow-y-auto bg-white dark:bg-[#070b10] neu-canvas transition-colors duration-300">
              <div className="pb-24 md:pb-8">
                {children}
              </div>
            </main>
          </SidebarInset>
        </div>
        <BottomNav />
        <Toaster />
      </SidebarProvider>
    </ManagementGuard>
  );
}
