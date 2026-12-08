'use client';

import { useState, useEffect } from 'react';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { useToast } from '@/hooks/use-toast';
import { Loader2, Save, Image as ImageIcon } from 'lucide-react';
import { doc, setDoc, serverTimestamp } from 'firebase/firestore';
import { useFirestore, useDoc, useMemoFirebase, updateDocCache } from '@/firebase';
import { CloudinarySettingsInfo } from '@/lib/types';
import { invalidateCloudinaryConfigCache } from '@/lib/upload-cloudinary';
import { Skeleton } from '@/components/ui/skeleton';

export function CloudinarySettingsForm() {
  const [cloudName, setCloudName] = useState('bloitwcz');
  const [uploadPreset, setUploadPreset] = useState('desa_digital_preset');
  const [isSaving, setIsSaving] = useState(false);
  const { toast } = useToast();
  const firestore = useFirestore();

  const cloudinaryRef = useMemoFirebase(() => {
    if (!firestore) return null;
    return doc(firestore, 'settings', 'cloudinary');
  }, [firestore]);

  const { data, isLoading } = useDoc<CloudinarySettingsInfo>(cloudinaryRef);

  useEffect(() => {
    if (data) {
      if (data.cloudName) setCloudName(data.cloudName);
      if (data.uploadPreset) setUploadPreset(data.uploadPreset);
    }
  }, [data]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firestore || !cloudinaryRef) return;
    setIsSaving(true);

    try {
      const payload = {
        cloudName: cloudName.trim(),
        uploadPreset: uploadPreset.trim() || 'desa_digital_preset',
        updatedAt: serverTimestamp(),
      };
      await setDoc(cloudinaryRef, payload, { merge: true });
      updateDocCache('settings/cloudinary', {
        cloudName: payload.cloudName,
        uploadPreset: payload.uploadPreset,
      });
      invalidateCloudinaryConfigCache();

      toast({
        title: 'Pengaturan Cloudinary Tersimpan',
        description: 'Cloud Name dan Upload Preset berhasil diperbarui.',
      });
    } catch (error: any) {
      toast({
        title: 'Gagal Menyimpan',
        description: error.message,
        variant: 'destructive',
      });
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) return <Skeleton className="h-56 w-full rounded-2xl" />;

  return (
    <Card className="border border-slate-200 rounded-2xl sm:rounded-3xl overflow-hidden shadow-xs h-full flex flex-col">
      <CardHeader className="p-3.5 sm:p-6 pb-2.5 sm:pb-4 border-b border-slate-100">
        <CardTitle className="flex items-center gap-2 text-xs sm:text-base font-bold">
          <ImageIcon className="h-4 w-4 text-primary shrink-0" />
          Konfigurasi Cloudinary (Media Gambar)
        </CardTitle>
        <CardDescription className="text-[11px] sm:text-xs">
          Atur Cloud Name &amp; Unsigned Upload Preset untuk penyimpanan foto/gambar website tanpa perlu mengubah .env.
        </CardDescription>
      </CardHeader>
      <CardContent className="p-3.5 sm:p-6 pt-3.5 sm:pt-4 flex-1 flex flex-col">
        <form onSubmit={handleSubmit} className="space-y-3 flex-1 flex flex-col">
          <div className="space-y-1.5">
            <Label htmlFor="cloudinary-cloud-name" className="text-xs font-semibold">
              Cloud Name
            </Label>
            <Input
              id="cloudinary-cloud-name"
              placeholder="Contoh: bloitwcz"
              value={cloudName}
              onChange={(e) => setCloudName(e.target.value)}
              disabled={isSaving}
              className="font-mono text-xs w-full h-8 sm:h-9"
            />
          </div>

          <div className="space-y-1.5">
            <Label htmlFor="cloudinary-upload-preset" className="text-xs font-semibold">
              Unsigned Upload Preset
            </Label>
            <Input
              id="cloudinary-upload-preset"
              placeholder="Contoh: desa_digital_preset"
              value={uploadPreset}
              onChange={(e) => setUploadPreset(e.target.value)}
              disabled={isSaving}
              className="font-mono text-xs w-full h-8 sm:h-9"
            />
            <p className="text-[10px] text-muted-foreground">
              Catatan: API Key &amp; API Secret server tetap disimpan aman di file .env.
            </p>
          </div>

          <Button type="submit" disabled={isSaving} className="w-full sm:w-auto h-8 sm:h-9 text-xs mt-auto">
            {isSaving ? <Loader2 className="mr-2 h-3.5 w-3.5 animate-spin" /> : <Save className="mr-2 h-3.5 w-3.5" />}
            Simpan Cloudinary
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
