'use client';

import React, { useState, useMemo } from 'react';
import {
  collection,
  doc,
  setDoc,
  addDoc,
  updateDoc,
  deleteDoc,
  deleteField,
  serverTimestamp,
} from 'firebase/firestore';
import { useFirestore, useCollection, useMemoFirebase, useFirebase, invalidateCollectionCache } from '@/firebase';
import {
  SystemAccount,
  SystemAccountRole,
  SystemAccountStatus,
} from '@/lib/types';
import {
  syncUserToFirebaseAuth,
  sendAccountPasswordReset,
  getRoleLabel,
} from '@/lib/auth-sync';
import { useToast } from '@/hooks/use-toast';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Badge } from '@/components/ui/badge';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import {
  UserPlus,
  RefreshCw,
  ShieldCheck,
  ShieldAlert,
  Clock,
  KeyRound,
  Pencil,
  Trash2,
  Eye,
  EyeOff,
  Loader2,
  CheckCircle2,
  XCircle,
  Globe,
  Landmark,
  Mail,
  Power,
  Sparkles,
} from 'lucide-react';

function generateRandomPassword(length = 10): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789!@#';
  let result = '';
  for (let i = 0; i < length; i++) {
    result += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return result;
}

export function UserManagementTab() {
  const firestore = useFirestore();
  const { user: currentAdmin } = useFirebase();
  const { toast } = useToast();

  const accountsQuery = useMemoFirebase(() => {
    if (!firestore || !currentAdmin || currentAdmin.isAnonymous) return null;
    return collection(firestore, 'systemAccounts');
  }, [firestore, currentAdmin]);

  const {
    data: accountsRaw,
    isLoading,
    error: accountsError,
    refresh: refreshAccounts,
  } = useCollection<SystemAccount>(accountsQuery, {
    realtime: true,
    suppressGlobalError: true,
  });

  const accounts = useMemo(() => {
    const list = accountsRaw ? [...accountsRaw] : [];
    return list.sort((a, b) => {
      const ta = a.createdAt?.toMillis?.() ?? a.createdAt?.seconds * 1000 ?? Date.now();
      const tb = b.createdAt?.toMillis?.() ?? b.createdAt?.seconds * 1000 ?? Date.now();
      return tb - ta;
    });
  }, [accountsRaw]);

  // Modal Tambah / Edit Akun
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<SystemAccount | null>(null);
  const [nama, setNama] = useState('');
  const [jabatan, setJabatan] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [oldPassword, setOldPassword] = useState('');
  const [role, setRole] = useState<SystemAccountRole>('manajemen');
  const [status, setStatus] = useState<SystemAccountStatus>('active');
  const [showPassword, setShowPassword] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // State Integrasi Firebase Auth
  const [syncingId, setSyncingId] = useState<string | null>(null);
  const [isBatchSyncing, setIsBatchSyncing] = useState(false);
  const [resettingId, setResettingId] = useState<string | null>(null);
  const [roleFilter, setRoleFilter] = useState<'all' | SystemAccountRole>('all');

  const stats = useMemo(() => {
    const total = accounts.length;
    const synced = accounts.filter((a) => a.authSyncStatus === 'synced').length;
    const pending = accounts.filter((a) => a.authSyncStatus !== 'synced').length;
    const disabled = accounts.filter((a) => a.status === 'disabled').length;
    return { total, synced, pending, disabled };
  }, [accounts]);

  const filteredAccounts = useMemo(() => {
    if (roleFilter === 'all') return accounts;
    return accounts.filter((a) => a.role === roleFilter);
  }, [accounts, roleFilter]);

  const openCreateDialog = () => {
    setEditingAccount(null);
    setNama('');
    setJabatan('');
    setEmail('');
    setPassword('');
    setOldPassword('');
    setRole('manajemen');
    setStatus('active');
    setShowPassword(false);
    setIsDialogOpen(true);
  };

  const openEditDialog = (acc: SystemAccount) => {
    setEditingAccount(acc);
    setNama(acc.nama || '');
    setJabatan(acc.jabatan || '');
    setEmail(acc.email || '');
    setPassword(acc.pendingPassword || '');
    setOldPassword('');
    setRole(acc.role || 'manajemen');
    setStatus(acc.status || 'active');
    setShowPassword(false);
    setIsDialogOpen(true);
  };

  const handleSaveAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firestore) return;

    const cleanNama = nama.trim();
    const cleanEmail = email.trim().toLowerCase();
    const cleanPassword = password.trim();

    if (!cleanNama || !cleanEmail || !cleanEmail.includes('@')) {
      toast({
        title: 'Data Belum Lengkap',
        description: 'Nama lengkap dan email yang valid wajib diisi.',
        variant: 'destructive',
      });
      return;
    }

    if (!editingAccount && cleanPassword.length < 6) {
      toast({
        title: 'Kata Sandi Terlalu Pendek',
        description: 'Kata sandi awal minimal 6 karakter untuk autentikasi Firebase.',
        variant: 'destructive',
      });
      return;
    }

    if (editingAccount && cleanPassword && cleanPassword.length < 6) {
      toast({
        title: 'Kata Sandi Terlalu Pendek',
        description: 'Kata sandi baru minimal 6 karakter.',
        variant: 'destructive',
      });
      return;
    }

    setIsSaving(true);
    try {
      if (editingAccount) {
        const accountRef = doc(firestore, 'systemAccounts', editingAccount.id);
        const updatePayload: Record<string, any> = {
          nama: cleanNama,
          jabatan: jabatan.trim(),
          role,
          status,
          updatedAt: serverTimestamp(),
        };

        if (cleanPassword) {
          updatePayload.pendingPassword = cleanPassword;
          updatePayload.authSyncStatus = 'pending';
          updatePayload.authSyncMessage = 'Kata sandi baru siap diintegrasikan ke Firebase Auth.';
        }

        await updateDoc(accountRef, updatePayload);

        // Sinkronkan langsung perubahan role/status ke users/{uid} (dan personel/{uid} bila admin_absensi) jika sudah punya UID
        if (editingAccount.uid) {
          await setDoc(
            doc(firestore, 'users', editingAccount.uid),
            {
              uid: editingAccount.uid,
              accountId: editingAccount.id,
              nama: cleanNama,
              jabatan: jabatan.trim(),
              email: editingAccount.email,
              role,
              status,
              updatedAt: serverTimestamp(),
            },
            { merge: true }
          );

          if (role === 'admin_absensi' || role === 'superadmin') {
            await setDoc(
              doc(firestore, 'personel', editingAccount.uid),
              {
                uid: editingAccount.uid,
                email: editingAccount.email,
                username: editingAccount.email.split('@')[0],
                nama: cleanNama,
                jabatan: jabatan.trim() || 'Admin Absensi',
                role: 'admin_absensi',
                aktif: status === 'active',
                updated_at: new Date().toISOString(),
              },
              { merge: true }
            );
          }
        }

        toast({
          title: 'Akun Diperbarui',
          description: cleanPassword
            ? 'Perubahan tersimpan. Klik tombol "Integrasikan" untuk memperbarui kata sandi di Firebase Auth.'
            : 'Perubahan role & status langsung aktif.',
        });
      } else {
        await addDoc(collection(firestore, 'systemAccounts'), {
          uid: null,
          nama: cleanNama,
          jabatan: jabatan.trim(),
          email: cleanEmail,
          role,
          status,
          authSyncStatus: 'pending',
          authSyncedAt: null,
          authSyncMessage: 'Menunggu klik tombol Integrasikan ke Firebase Auth.',
          pendingPassword: cleanPassword,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
          createdBy: currentAdmin?.email || 'admin',
        });

        toast({
          title: 'Akun Ditambahkan',
          description: 'Klik tombol "Integrasikan" pada baris akun untuk mendaftarkannya otomatis ke Firebase Authentication.',
        });
      }

      invalidateCollectionCache('systemAccounts');
      refreshAccounts();
      setIsDialogOpen(false);
    } catch (err: any) {
      toast({
        title: 'Gagal Menyimpan Akun',
        description: err?.message || 'Terjadi kesalahan saat menyimpan ke Firestore.',
        variant: 'destructive',
      });
    } finally {
      setIsSaving(false);
    }
  };

  /**
   * Otomasi Integrasi 1 Akun ke Firebase Authentication + Firestore `users/{uid}`
   */
  const handleIntegrateSingle = async (acc: SystemAccount, customOldPassword?: string) => {
    if (!firestore) return;

    const targetPassword = (acc.pendingPassword || '').trim();
    if (!targetPassword && !acc.uid) {
      toast({
        title: 'Kata Sandi Diperlukan',
        description: 'Edit akun dan isi kata sandi terlebih dahulu sebelum melakukan integrasi Firebase Auth.',
        variant: 'destructive',
      });
      return;
    }

    setSyncingId(acc.id);
    try {
      const accountRef = doc(firestore, 'systemAccounts', acc.id);

      // Jika akun sudah punya UID dan tidak ada password baru, cukup sinkronkan profil users/{uid}
      if (acc.uid && !targetPassword) {
        await setDoc(
          doc(firestore, 'users', acc.uid),
          {
            uid: acc.uid,
            accountId: acc.id,
            nama: acc.nama,
            jabatan: acc.jabatan || '',
            email: acc.email.toLowerCase().trim(),
            role: acc.role,
            status: acc.status,
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
        if (acc.role === 'admin_absensi' || acc.role === 'superadmin') {
          await setDoc(
            doc(firestore, 'personel', acc.uid),
            {
              uid: acc.uid,
              email: acc.email.toLowerCase().trim(),
              username: acc.email.toLowerCase().trim().split('@')[0],
              nama: acc.nama,
              jabatan: acc.jabatan || 'Admin Absensi',
              role: 'admin_absensi',
              aktif: acc.status === 'active',
              updated_at: new Date().toISOString(),
            },
            { merge: true }
          );
        }
        await updateDoc(accountRef, {
          authSyncStatus: 'synced',
          authSyncedAt: serverTimestamp(),
          authSyncMessage: 'Profil hak akses users/{uid} tersinkronisasi.',
          updatedAt: serverTimestamp(),
        });
        toast({
          title: 'Sinkronisasi Berhasil',
          description: `Hak akses ${acc.email} telah disinkronkan.`,
        });
        return;
      }

      // Jalankan otomasi Firebase Auth via SecondaryAuthApp (sesi admin tetap aman)
      const syncResult = await syncUserToFirebaseAuth(acc.email, targetPassword, customOldPassword);

      if (!syncResult.success || !syncResult.uid) {
        await updateDoc(accountRef, {
          authSyncStatus: 'error',
          authSyncMessage: syncResult.message || 'Gagal menyinkronkan ke Firebase Auth.',
          updatedAt: serverTimestamp(),
        });
        toast({
          title: 'Integrasi Gagal',
          description: syncResult.message || 'Gagal mendaftarkan akun ke Firebase Auth.',
          variant: 'destructive',
        });
        return;
      }

      // 1. Tulis profil otorisasi resmi ke users/{uid} (dibaca oleh firestore.rules & layout guard)
      await setDoc(
        doc(firestore, 'users', syncResult.uid),
        {
          uid: syncResult.uid,
          accountId: acc.id,
          nama: acc.nama,
          jabatan: acc.jabatan || '',
          email: acc.email.toLowerCase().trim(),
          role: acc.role,
          status: acc.status,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );

      // 1b. Sinkronkan juga ke koleksi personel/{uid} khusus untuk Admin Absensi / Superadmin
      if (acc.role === 'admin_absensi' || acc.role === 'superadmin') {
        await setDoc(
          doc(firestore, 'personel', syncResult.uid),
          {
            uid: syncResult.uid,
            email: acc.email.toLowerCase().trim(),
            username: acc.email.toLowerCase().trim().split('@')[0],
            nama: acc.nama,
            jabatan: acc.jabatan || 'Admin Absensi',
            role: 'admin_absensi',
            aktif: acc.status === 'active',
            updated_at: new Date().toISOString(),
          },
          { merge: true }
        );
      }

      // 2. Tandai synced & HAPUS pendingPassword dari Firestore demi keamanan
      await updateDoc(accountRef, {
        uid: syncResult.uid,
        authSyncStatus: 'synced',
        authSyncedAt: serverTimestamp(),
        authSyncMessage: syncResult.message || 'Terintegrasi dengan Firebase Authentication.',
        pendingPassword: deleteField(),
        updatedAt: serverTimestamp(),
      });

      toast({
        title: 'Integrasi Firebase Berhasil',
        description: `${acc.email} kini aktif di Firebase Auth (${getRoleLabel(acc.role)}).`,
      });
      invalidateCollectionCache('systemAccounts');
      refreshAccounts();
    } catch (err: any) {
      toast({
        title: 'Error Integrasi',
        description: err?.message || 'Gagal memproses integrasi Firebase Auth.',
        variant: 'destructive',
      });
    } finally {
      setSyncingId(null);
    }
  };

  /**
   * Otomasi Integrasi Massal untuk seluruh akun yang berstatus pending/error
   */
  const handleIntegrateAllPending = async () => {
    const targets = accounts.filter((a) => a.authSyncStatus !== 'synced' && (a.pendingPassword || a.uid));
    if (targets.length === 0) {
      toast({
        title: 'Semua Sudah Terintegrasi',
        description: 'Tidak ada akun pending yang perlu disinkronkan.',
      });
      return;
    }

    setIsBatchSyncing(true);
    let successCount = 0;
    for (const acc of targets) {
      await handleIntegrateSingle(acc);
      successCount++;
    }
    setIsBatchSyncing(false);

    toast({
      title: 'Proses Integrasi Massal Selesai',
      description: `${successCount} akun telah diproses ke Firebase Authentication.`,
    });
  };

  const handleToggleStatus = async (acc: SystemAccount) => {
    if (!firestore) return;
    const nextStatus: SystemAccountStatus = acc.status === 'active' ? 'disabled' : 'active';
    try {
      await updateDoc(doc(firestore, 'systemAccounts', acc.id), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
      });
      if (acc.uid) {
        await setDoc(
          doc(firestore, 'users', acc.uid),
          { status: nextStatus, updatedAt: serverTimestamp() },
          { merge: true }
        );
        if (acc.role === 'admin_absensi' || acc.role === 'superadmin') {
          await setDoc(
            doc(firestore, 'personel', acc.uid),
            { aktif: nextStatus === 'active', updated_at: new Date().toISOString() },
            { merge: true }
          );
        }
      }
      toast({
        title: nextStatus === 'active' ? 'Akun Diaktifkan' : 'Akun Dinonaktifkan',
        description: `${acc.email} sekarang berstatus ${nextStatus === 'active' ? 'Aktif' : 'Nonaktif'}.`,
      });
      invalidateCollectionCache('systemAccounts');
      refreshAccounts();
    } catch (err: any) {
      toast({ title: 'Gagal Mengubah Status', description: err?.message, variant: 'destructive' });
    }
  };

  const handleSendResetEmail = async (acc: SystemAccount) => {
    setResettingId(acc.id);
    try {
      const res = await sendAccountPasswordReset(acc.email);
      toast({
        title: res.success ? 'Email Reset Terkirim' : 'Gagal Mengirim Reset',
        description: res.message,
        variant: res.success ? 'default' : 'destructive',
      });
    } finally {
      setResettingId(null);
    }
  };

  const handleDeleteAccount = async (acc: SystemAccount) => {
    if (!firestore) return;
    const confirmed = window.confirm(
      `Hapus akun "${acc.nama}" (${acc.email})? Akses akun ini ke portal Admin/Manajemen akan dicabut segera.`
    );
    if (!confirmed) return;

    try {
      await deleteDoc(doc(firestore, 'systemAccounts', acc.id));
      if (acc.uid) {
        await deleteDoc(doc(firestore, 'users', acc.uid));
        if (acc.role === 'admin_absensi') {
          await deleteDoc(doc(firestore, 'personel', acc.uid));
        }
      }
      toast({
        title: 'Akun Dihapus',
        description: `Hak akses ${acc.email} telah dicabut dari sistem.`,
      });
      invalidateCollectionCache('systemAccounts');
      refreshAccounts();
    } catch (err: any) {
      toast({ title: 'Gagal Menghapus Akun', description: err?.message, variant: 'destructive' });
    }
  };

  return (
    <div className="space-y-5">
      {/* KPI Ringkas */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <Card className="border-slate-200 rounded-2xl shadow-xs">
          <CardContent className="p-4">
            <p className="text-[11px] font-semibold text-slate-500 uppercase">Total Akun</p>
            <p className="text-2xl font-extrabold text-[#141514] dark:text-white mt-1">{stats.total}</p>
          </CardContent>
        </Card>
        <Card className="border-emerald-200/80 bg-emerald-50/40 dark:bg-emerald-950/20 rounded-2xl shadow-xs">
          <CardContent className="p-4">
            <p className="text-[11px] font-semibold text-emerald-700 dark:text-emerald-300 uppercase">Terintegrasi Firebase</p>
            <p className="text-2xl font-extrabold text-emerald-700 dark:text-emerald-300 mt-1">{stats.synced}</p>
          </CardContent>
        </Card>
        <Card className="border-amber-200/80 bg-amber-50/40 dark:bg-amber-950/20 rounded-2xl shadow-xs">
          <CardContent className="p-4">
            <p className="text-[11px] font-semibold text-amber-700 dark:text-amber-300 uppercase">Menunggu Integrasi</p>
            <p className="text-2xl font-extrabold text-amber-700 dark:text-amber-300 mt-1">{stats.pending}</p>
          </CardContent>
        </Card>
        <Card className="border-rose-200/80 bg-rose-50/40 dark:bg-rose-950/20 rounded-2xl shadow-xs">
          <CardContent className="p-4">
            <p className="text-[11px] font-semibold text-rose-700 dark:text-rose-300 uppercase">Akun Nonaktif</p>
            <p className="text-2xl font-extrabold text-rose-700 dark:text-rose-300 mt-1">{stats.disabled}</p>
          </CardContent>
        </Card>
      </div>

      {/* Panel Utama Manajemen Akun */}
      <Card className="border border-slate-200 rounded-2xl sm:rounded-3xl overflow-hidden shadow-xs">
        <CardHeader className="p-4 sm:p-6 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
          <div className="space-y-1">
            <CardTitle className="text-sm sm:text-base font-bold flex items-center gap-2">
              <ShieldCheck className="h-4 w-4 text-[#B09582]" />
              Manajemen Akun &amp; Otomasi Integrasi Firebase Auth
            </CardTitle>
            <CardDescription className="text-xs">
              Buat akun login terpisah untuk <strong>Admin Website</strong> (<code>/admin/login</code>), <strong>Manajemen Desa</strong> (<code>/manajemen/login</code>), dan <strong>Admin Absensi</strong> (<code>/absensi-admin/login</code>), lalu klik <strong>Integrasikan</strong> untuk mendaftarkannya otomatis ke Firebase Authentication.
            </CardDescription>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            {stats.pending > 0 && (
              <Button
                variant="outline"
                size="sm"
                onClick={handleIntegrateAllPending}
                disabled={isBatchSyncing}
                className="h-9 text-xs font-bold border-emerald-300 text-emerald-700 hover:bg-emerald-50 rounded-xl"
              >
                {isBatchSyncing ? (
                  <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                ) : (
                  <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
                )}
                Integrasikan Semua ({stats.pending})
              </Button>
            )}
            <Button
              size="sm"
              onClick={openCreateDialog}
              className="h-9 text-xs font-bold bg-[#111211] hover:bg-[#B09582] text-white rounded-xl"
            >
              <UserPlus className="mr-1.5 h-3.5 w-3.5" />
              Tambah Akun Baru
            </Button>
          </div>
        </CardHeader>

        <CardContent className="p-4 sm:p-6 space-y-4">
          {/* Filter Role */}
          <div className="flex flex-wrap items-center gap-2">
            {(
              [
                { id: 'all', label: 'Semua Role' },
                { id: 'admin_website', label: 'Admin Website' },
                { id: 'manajemen', label: 'Manajemen Desa' },
                { id: 'admin_absensi', label: 'Admin Absensi' },
                { id: 'superadmin', label: 'Superadmin' },
              ] as const
            ).map((f) => (
              <Button
                key={f.id}
                size="sm"
                variant={roleFilter === f.id ? 'default' : 'outline'}
                onClick={() => setRoleFilter(f.id)}
                className="h-8 text-xs rounded-full px-3"
              >
                {f.label}
              </Button>
            ))}
          </div>

          {/* Daftar Akun */}
          {accountsError ? (
            <div className="p-4 rounded-2xl border border-rose-200 bg-rose-50 text-rose-700 text-xs space-y-1.5">
              <p className="font-bold">Gagal memuat koleksi systemAccounts dari Firestore:</p>
              <p className="font-mono text-[11px]">{accountsError.message}</p>
              <p>
                Pastikan <strong>firestore.rules</strong> terbaru sudah di-publish ke Firebase Console dan Anda login dengan akun Admin Website / email bootstrap resmi.
              </p>
            </div>
          ) : isLoading ? (
            <div className="py-12 text-center text-xs text-slate-500 flex items-center justify-center gap-2">
              <Loader2 className="h-4 w-4 animate-spin" />
              Memuat daftar akun sistem...
            </div>
          ) : filteredAccounts.length === 0 ? (
            <div className="py-12 text-center border border-dashed border-slate-200 rounded-2xl space-y-2">
              <p className="text-sm font-semibold text-slate-700 dark:text-slate-200">
                Belum ada akun terdaftar di kategori ini
              </p>
              <p className="text-xs text-slate-500 max-w-md mx-auto">
                Klik <strong>Tambah Akun Baru</strong> untuk membuat login Admin Website atau Manajemen Desa, lalu klik tombol <strong>Integrasikan</strong> agar langsung aktif di Firebase Auth.
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredAccounts.map((acc) => {
                const isSyncing = syncingId === acc.id;
                const isSynced = acc.authSyncStatus === 'synced';
                const isError = acc.authSyncStatus === 'error';

                return (
                  <div
                    key={acc.id}
                    className="rounded-2xl border border-slate-200 dark:border-white/10 bg-white dark:bg-[#161716] p-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4"
                  >
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-bold text-sm text-[#141514] dark:text-white">
                          {acc.nama}
                        </span>
                        {acc.jabatan && (
                          <span className="text-[11px] text-slate-500">• {acc.jabatan}</span>
                        )}
                        <Badge
                          variant="outline"
                          className={
                            acc.role === 'superadmin'
                              ? 'border-indigo-300 bg-indigo-50 text-indigo-700 text-[10px] font-bold'
                              : acc.role === 'admin_website'
                                ? 'border-cyan-300 bg-cyan-50 text-cyan-800 text-[10px] font-bold'
                                : acc.role === 'admin_absensi'
                                  ? 'border-amber-300 bg-amber-50 text-amber-800 text-[10px] font-bold'
                                  : 'border-emerald-300 bg-emerald-50 text-emerald-700 text-[10px] font-bold'
                          }
                        >
                          {acc.role === 'admin_website' && <Globe className="mr-1 h-3 w-3" />}
                          {acc.role === 'manajemen' && <Landmark className="mr-1 h-3 w-3" />}
                          {acc.role === 'admin_absensi' && <Clock className="mr-1 h-3 w-3" />}
                          {acc.role === 'superadmin' && <ShieldCheck className="mr-1 h-3 w-3" />}
                          {getRoleLabel(acc.role)}
                        </Badge>
                        {acc.status === 'disabled' && (
                          <Badge variant="destructive" className="text-[10px] font-bold">
                            Nonaktif
                          </Badge>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-600 dark:text-slate-300">
                        <span className="inline-flex items-center gap-1 font-mono">
                          <Mail className="h-3.5 w-3.5 text-slate-400" />
                          {acc.email}
                        </span>
                        {acc.uid && (
                          <span className="text-[10px] font-mono text-slate-400">
                            UID: {acc.uid.slice(0, 10)}...
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-2 pt-0.5">
                        {isSynced ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-emerald-700 dark:text-emerald-400">
                            <CheckCircle2 className="h-3.5 w-3.5" />
                            Terintegrasi Firebase Auth
                          </span>
                        ) : isError ? (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-rose-600">
                            <XCircle className="h-3.5 w-3.5" />
                            {acc.authSyncMessage || 'Integrasi Gagal'}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-amber-600">
                            <Clock className="h-3.5 w-3.5" />
                            {acc.authSyncMessage || 'Belum Terintegrasi — Klik tombol Integrasikan'}
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Aksi Per Baris */}
                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <Button
                        size="sm"
                        variant={isSynced ? 'outline' : 'default'}
                        onClick={() => handleIntegrateSingle(acc)}
                        disabled={isSyncing || isBatchSyncing}
                        className={
                          isSynced
                            ? 'h-8 text-xs font-semibold rounded-xl'
                            : 'h-8 text-xs font-bold bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl'
                        }
                      >
                        {isSyncing ? (
                          <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />
                        ) : (
                          <RefreshCw className="mr-1.5 h-3.5 w-3.5" />
                        )}
                        {isSynced ? 'Sinkron Ulang' : 'Integrasikan'}
                      </Button>

                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => openEditDialog(acc)}
                        className="h-8 text-xs rounded-xl"
                        title="Edit Role / Ubah Kata Sandi"
                      >
                        <Pencil className="mr-1 h-3.5 w-3.5" />
                        Edit
                      </Button>

                      {acc.uid && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => handleSendResetEmail(acc)}
                          disabled={resettingId === acc.id}
                          className="h-8 text-xs rounded-xl"
                          title="Kirim Email Reset Password Firebase"
                        >
                          {resettingId === acc.id ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            <KeyRound className="h-3.5 w-3.5" />
                          )}
                        </Button>
                      )}

                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleToggleStatus(acc)}
                        className="h-8 text-xs rounded-xl"
                        title={acc.status === 'active' ? 'Nonaktifkan Akun' : 'Aktifkan Akun'}
                      >
                        <Power className={`h-3.5 w-3.5 ${acc.status === 'active' ? 'text-emerald-600' : 'text-rose-500'}`} />
                      </Button>

                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleDeleteAccount(acc)}
                        className="h-8 text-xs rounded-xl text-rose-600 hover:text-rose-700 hover:bg-rose-50"
                        title="Hapus Akun"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </Button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Info Keamanan */}
          <div className="rounded-xl bg-slate-50 dark:bg-white/5 border border-slate-200/80 dark:border-white/10 p-3.5 text-[11px] text-slate-600 dark:text-slate-300 flex items-start gap-2.5">
            <ShieldAlert className="h-4 w-4 text-[#B09582] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold text-[#141514] dark:text-white">Catatan Keamanan &amp; Isolasi Portal:</p>
              <p>
                Kata sandi sementara otomatis dihapus dari database segera setelah integrasi ke Firebase Authentication berhasil. Setiap portal berdiri sendiri: <strong>Admin Website</strong> (<code>/admin/login</code>), <strong>Manajemen Desa</strong> (<code>/manajemen/login</code>), dan <strong>Admin Absensi</strong> (<code>/absensi-admin/login</code>).
              </p>
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Dialog Tambah / Edit Akun */}
      <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
        <DialogContent className="sm:max-w-md rounded-2xl">
          <DialogHeader>
            <DialogTitle className="text-base font-bold">
              {editingAccount ? 'Edit Akun & Hak Akses' : 'Buat Akun Login Baru'}
            </DialogTitle>
            <DialogDescription className="text-xs">
              {editingAccount
                ? 'Ubah role, status, atau masukkan kata sandi baru lalu klik Integrasikan.'
                : 'Setelah disimpan, klik tombol Integrasikan agar akun otomatis terdaftar di Firebase Auth.'}
            </DialogDescription>
          </DialogHeader>

          <form onSubmit={handleSaveAccount} className="space-y-3.5 pt-1">
            <div className="space-y-1.5">
              <Label htmlFor="acc-nama" className="text-xs font-semibold">Nama Lengkap *</Label>
              <Input
                id="acc-nama"
                placeholder="Contoh: Budi Santoso"
                value={nama}
                onChange={(e) => setNama(e.target.value)}
                required
                className="h-9 text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="acc-jabatan" className="text-xs font-semibold">Jabatan / Unit</Label>
              <Input
                id="acc-jabatan"
                placeholder="Contoh: Operator Website / Kaur Keuangan"
                value={jabatan}
                onChange={(e) => setJabatan(e.target.value)}
                className="h-9 text-xs"
              />
            </div>

            <div className="space-y-1.5">
              <Label htmlFor="acc-email" className="text-xs font-semibold">Email Login Firebase *</Label>
              <Input
                id="acc-email"
                type="email"
                placeholder="Contoh: operator.gandrungmangu@gmail.com"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                disabled={!!editingAccount}
                required
                className="h-9 text-xs font-mono"
              />
              {editingAccount && (
                <p className="text-[10px] text-slate-400">
                  Email tidak dapat diubah setelah akun dibuat. Buat akun baru jika ingin mengganti email.
                </p>
              )}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Portal / Role Akses *</Label>
                <Select value={role} onValueChange={(v) => setRole(v as SystemAccountRole)}>
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="admin_website">Admin Website</SelectItem>
                    <SelectItem value="manajemen">Manajemen Desa</SelectItem>
                    <SelectItem value="admin_absensi">Admin Absensi</SelectItem>
                    <SelectItem value="superadmin">Superadmin (Semua Portal)</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div className="space-y-1.5">
                <Label className="text-xs font-semibold">Status Akun</Label>
                <Select value={status} onValueChange={(v) => setStatus(v as SystemAccountStatus)}>
                  <SelectTrigger className="h-9 text-xs">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="active">Aktif</SelectItem>
                    <SelectItem value="disabled">Nonaktif</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <Label htmlFor="acc-pass" className="text-xs font-semibold">
                  {editingAccount ? 'Kata Sandi Baru (Opsional)' : 'Kata Sandi Awal *'}
                </Label>
                <button
                  type="button"
                  onClick={() => {
                    setPassword(generateRandomPassword());
                    setShowPassword(true);
                  }}
                  className="inline-flex items-center gap-1 text-[10px] font-bold text-[#B09582] hover:underline"
                >
                  <Sparkles className="h-3 w-3" />
                  Buat Sandi Acak
                </button>
              </div>
              <div className="relative">
                <Input
                  id="acc-pass"
                  type={showPassword ? 'text' : 'password'}
                  placeholder={editingAccount ? 'Kosongkan jika tidak ganti sandi' : 'Minimal 6 karakter'}
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  required={!editingAccount}
                  className="h-9 pr-9 text-xs font-mono"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((p) => !p)}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600"
                  tabIndex={-1}
                >
                  {showPassword ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
                </button>
              </div>
            </div>

            {editingAccount?.uid && password.trim().length > 0 && (
              <div className="space-y-1.5">
                <Label htmlFor="acc-old-pass" className="text-xs font-semibold">
                  Kata Sandi Lama (Opsional untuk sinkron ganti sandi)
                </Label>
                <Input
                  id="acc-old-pass"
                  type="password"
                  placeholder="Isi jika ingin mengganti sandi langsung di Firebase Auth"
                  value={oldPassword}
                  onChange={(e) => setOldPassword(e.target.value)}
                  className="h-9 text-xs font-mono"
                />
              </div>
            )}

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setIsDialogOpen(false)} className="h-9 text-xs rounded-xl">
                Batal
              </Button>
              <Button type="submit" disabled={isSaving} className="h-9 text-xs font-bold bg-[#111211] hover:bg-[#B09582] text-white rounded-xl">
                {isSaving && <Loader2 className="mr-1.5 h-3.5 w-3.5 animate-spin" />}
                {editingAccount ? 'Simpan Perubahan' : 'Simpan Akun'}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
