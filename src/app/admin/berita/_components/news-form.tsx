'use client';

import { useState, useEffect, useRef } from 'react';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { useToast } from '@/hooks/use-toast';
import {
  Loader2,
  Save,
  Image as ImageIcon,
  Sparkles,
  Star,
  Trash2,
  ArrowLeft,
  ArrowRight,
  Plus,
  Calendar as CalendarIcon,
  CalendarDays,
  Bold,
  Italic,
  Underline,
  List,
  ListOrdered,
  Heading3,
  Quote,
  Eye,
  Edit3,
} from 'lucide-react';
import { FormattedNarrative } from '@/lib/narrative-formatter';
import { doc, setDoc, addDoc, collection, serverTimestamp, writeBatch, query, where, getDocs } from 'firebase/firestore';
import { useFirestore, invalidateCollectionCache, invalidateDocCache } from '@/firebase';
import { News } from '@/lib/types';
import { useRouter } from 'next/navigation';
import { Checkbox } from '@/components/ui/checkbox';
import { generateVillageNewsDraft } from '@/lib/gemini-client';
import { getVideoEmbedUrl } from '@/lib/video-utils';
import { NewsImageGrid } from '@/components/news-image-grid';
import { uploadToCloudinary } from '@/lib/upload-cloudinary';
import { Popover, PopoverContent, PopoverTrigger } from '@/components/ui/popover';
import { Calendar } from '@/components/ui/calendar';
import { cn } from '@/lib/utils';
import { format } from 'date-fns';
import { id as localeID } from 'date-fns/locale';

interface NewsFormProps {
  initialData?: News | null;
}

function parseIndonesianDate(dateStr?: string): Date | undefined {
  if (!dateStr || typeof dateStr !== 'string') return undefined;

  const direct = new Date(dateStr);
  if (!Number.isNaN(direct.getTime())) {
    return direct;
  }

  const monthsMap: Record<string, number> = {
    jan: 0, januari: 0,
    feb: 1, februari: 1,
    mar: 2, maret: 2,
    apr: 3, april: 3,
    mei: 4,
    jun: 5, juni: 5,
    jul: 6, juli: 6,
    agu: 7, agustus: 7,
    sep: 8, september: 8,
    okt: 9, oktober: 9,
    nop: 10, nov: 10, november: 10,
    des: 11, desember: 11
  };

  const clean = dateStr.toLowerCase().replace(/[^a-z0-9\s]/g, ' ');
  const parts = clean.split(/\s+/).filter(Boolean);
  let day: number | null = null;
  let month: number | null = null;
  let year: number | null = null;

  for (const p of parts) {
    if (/^\d{4}$/.test(p)) {
      year = parseInt(p, 10);
    } else if (/^\d{1,2}$/.test(p) && day === null) {
      day = parseInt(p, 10);
    } else if (monthsMap[p] !== undefined && month === null) {
      month = monthsMap[p];
    }
  }

  if (day !== null && month !== null && year !== null) {
    const d = new Date(year, month, day);
    if (!Number.isNaN(d.getTime())) return d;
  }

  return undefined;
}

export function NewsForm({ initialData }: NewsFormProps) {
  const [formData, setFormData] = useState({
    title: '',
    subtitle: '',
    date: '',
    content: '',
    author: '',
    imageUrl: '', // Cloudinary URL for primary photo
    imageUrls: [] as string[], // Cloudinary URLs array
    videoUrl: '',
    mediaType: 'photo' as 'photo' | 'video',
    isHeadline: false,
  });
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const [contentMode, setContentMode] = useState<'edit' | 'preview'>('edit');
  const contentRef = useRef<HTMLTextAreaElement | null>(null);

  const applyWrapFormat = (prefix: string, suffix: string, placeholder: string) => {
    const el = contentRef.current;
    const text = formData.content ?? '';
    if (!el) {
      setFormData((p) => ({ ...p, content: `${p.content ?? ''}${prefix}${placeholder}${suffix}` }));
      return;
    }
    const start = el.selectionStart ?? text.length;
    const end = el.selectionEnd ?? text.length;
    const selected = text.slice(start, end) || placeholder;
    const next = text.slice(0, start) + prefix + selected + suffix + text.slice(end);
    setFormData((p) => ({ ...p, content: next }));
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(start + prefix.length, start + prefix.length + selected.length);
    });
  };

  const applyLinePrefix = (mode: 'bullet' | 'number' | 'heading' | 'quote') => {
    const el = contentRef.current;
    const text = formData.content ?? '';
    if (!el) return;
    const start = el.selectionStart ?? text.length;
    const end = el.selectionEnd ?? text.length;
    const lineStart = text.lastIndexOf('\n', start - 1) + 1;
    const selectedChunk =
      text.slice(lineStart, end) ||
      (mode === 'heading' ? 'Sub Judul Berita' : mode === 'quote' ? 'Kutipan narasumber' : 'Poin uraian');
    const lines = selectedChunk.split('\n');
    const formatted = lines
      .map((line, idx) => {
        const clean = line.replace(/^(#{1,3}\s+|>\s?|[-•*]\s+|\d+[.)]\s+)/, '');
        if (mode === 'bullet') return `- ${clean}`;
        if (mode === 'number') return `${idx + 1}. ${clean}`;
        if (mode === 'heading') return `### ${clean}`;
        return `> ${clean}`;
      })
      .join('\n');
    const next = text.slice(0, lineStart) + formatted + text.slice(end);
    setFormData((p) => ({ ...p, content: next }));
    requestAnimationFrame(() => {
      el.focus();
      el.setSelectionRange(lineStart, lineStart + formatted.length);
    });
  };
  const [isCalendarOpen, setIsCalendarOpen] = useState(false);
  const { toast } = useToast();
  const firestore = useFirestore();
  const router = useRouter();

  const handleDateSelect = (selectedDate: Date | undefined) => {
    if (!selectedDate) return;
    const formatted = format(selectedDate, 'EEEE, dd MMMM yyyy', { locale: localeID });
    setFormData(p => ({ ...p, date: formatted }));
    setIsCalendarOpen(false);
  };

  const handleSetToday = () => {
    const today = new Date();
    const formatted = format(today, 'EEEE, dd MMMM yyyy', { locale: localeID });
    setFormData(p => ({ ...p, date: formatted }));
  };

  useEffect(() => {
    if (initialData) {
      const urls = initialData.imageUrls && initialData.imageUrls.length > 0
        ? initialData.imageUrls
        : (initialData.imageUrl ? [initialData.imageUrl] : []);

      setFormData({
        title: initialData.title ?? '',
        subtitle: initialData.subtitle ?? '',
        date: initialData.date ?? '',
        content: initialData.content ?? '',
        author: initialData.author ?? '',
        imageUrl: urls[0] || initialData.imageUrl || '',
        imageUrls: urls,
        videoUrl: initialData.videoUrl ?? '',
        mediaType: initialData.mediaType ?? (initialData.videoUrl ? 'video' : 'photo'),
        isHeadline: initialData.isHeadline ?? false,
      });
    }
  }, [initialData]);

  const compressImage = (file: File): Promise<File> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (event) => {
        const dataUrl = event.target?.result;
        if (typeof dataUrl !== 'string') {
          reject(new Error('Gagal membaca file gambar.'));
          return;
        }

        const img = new Image();
        img.onload = () => {
          const canvas = document.createElement('canvas');
          const maxDimension = 1600;
          let { width, height } = img;

          if (width > height) {
            if (width > maxDimension) {
              height = Math.round((height * maxDimension) / width);
              width = maxDimension;
            }
          } else if (height > maxDimension) {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }

          canvas.width = width;
          canvas.height = height;

          const ctx = canvas.getContext('2d');
          if (!ctx) {
            reject(new Error('Tidak dapat memproses gambar.'));
            return;
          }

          ctx.drawImage(img, 0, 0, width, height);

          const tryCompress = (quality: number, attempt: number) => {
            canvas.toBlob(
              (blob) => {
                if (!blob) {
                  reject(new Error('Gagal mengompresi gambar.'));
                  return;
                }

                const compressedFile = new File([blob], file.name.replace(/\.[^.]+$/, '.jpg'), {
                  type: 'image/jpeg',
                  lastModified: Date.now(),
                });

                if (compressedFile.size > 700 * 1024 && attempt < 4) {
                  tryCompress(Math.max(0.55, quality - 0.15), attempt + 1);
                } else {
                  resolve(compressedFile);
                }
              },
              'image/jpeg',
              quality
            );
          };

          tryCompress(0.9, 1);
        };
        img.onerror = () => reject(new Error('Gambar tidak valid.'));
        img.src = dataUrl;
      };
      reader.onerror = () => reject(new Error('Gagal membaca file gambar.'));
      reader.readAsDataURL(file);
    });
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;

    setIsUploading(true);
    const newUrls: string[] = [];

    try {
      for (const file of files) {
        const processingFile = await compressImage(file);
        const secureUrl = await uploadToCloudinary(processingFile, 'berita-desa');
        newUrls.push(secureUrl);
      }

      setFormData(prev => {
        const updatedUrls = [...prev.imageUrls, ...newUrls];
        return {
          ...prev,
          imageUrls: updatedUrls,
          imageUrl: updatedUrls[0] || prev.imageUrl,
        };
      });

      toast({
        title: 'Unggah Berhasil',
        description: `${newUrls.length} gambar berhasil dikompresi dan diunggah ke Cloudinary.`,
      });
    } catch (error: any) {
      let description = error.message;
      if (error instanceof SyntaxError) {
        description = 'Respons dari server tidak valid. Periksa konfigurasi Cloudinary Anda.';
      }

      toast({
        title: 'Gagal Mengunggah',
        description,
        variant: 'destructive',
      });
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  const handleRemovePhoto = (index: number) => {
    setFormData(prev => {
      const updated = prev.imageUrls.filter((_, i) => i !== index);
      return {
        ...prev,
        imageUrls: updated,
        imageUrl: updated[0] || '',
      };
    });
  };

  const handleMovePhoto = (fromIndex: number, toIndex: number) => {
    setFormData(prev => {
      if (toIndex < 0 || toIndex >= prev.imageUrls.length) return prev;
      const updated = [...prev.imageUrls];
      const [movedItem] = updated.splice(fromIndex, 1);
      updated.splice(toIndex, 0, movedItem);
      return {
        ...prev,
        imageUrls: updated,
        imageUrl: updated[0] || '',
      };
    });
  };

  const handleGenerateWithAI = async () => {
    if (!formData.title.trim() && !formData.subtitle.trim()) {
      toast({
        title: 'Data belum lengkap',
        description: 'Isi judul kegiatan atau sub judul terlebih dahulu agar AI bisa membuat draft berita.',
        variant: 'destructive',
      });
      return;
    }

    setIsGenerating(true);
    try {
      const draft = await generateVillageNewsDraft({
        title: formData.title || 'Kegiatan Desa Gandrungmangu',
        subtitle: formData.subtitle || 'Pembangunan dan Pelayanan Masyarakat',
        date: formData.date || 'Hari ini',
        author: formData.author || 'Tim Media Desa',
      });

      const formatted = formatNewsContent(draft.content);
      setFormData(prev => ({ ...prev, content: formatted }));

      toast({
        title: 'Draft Berita Berhasil Dibuat',
        description: 'Narasi berita telah dibuat otomatis oleh AI sesuai judul dan tanggal kegiatan.',
      });
    } catch (error: any) {
      console.error("AI Generation Error:", error);
      toast({
        title: 'Gagal membuat berita AI',
        description: error.message || 'Terjadi kesalahan saat memproses draft berita AI.',
        variant: 'destructive',
      });
    } finally {
      setIsGenerating(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!firestore) return;

    if (formData.imageUrls.some(url => !url.includes('res.cloudinary.com'))) {
      toast({
        title: 'URL Gambar tidak valid',
        description: 'Harap unggah ulang gambar untuk mendapatkan URL Cloudinary yang benar.',
        variant: 'destructive',
      });
      return;
    }

    if (formData.mediaType === 'video' && !getVideoEmbedUrl(formData.videoUrl)) {
      toast({
        title: 'URL Video tidak valid',
        description: 'Harap masukkan tautan TikTok, Instagram, atau YouTube yang benar.',
        variant: 'destructive',
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const primaryUrl = formData.imageUrls[0] || formData.imageUrl || '';
      const dataToSave = {
        title: formData.title,
        subtitle: formData.subtitle,
        date: formData.date,
        author: formData.author,
        isHeadline: formData.isHeadline,
        mediaType: formData.mediaType,
        imageUrl: primaryUrl,
        imageUrls: formData.imageUrls,
        videoUrl: formData.mediaType === 'video' ? formData.videoUrl : '',
        content: formData.content ? formatNewsContent(formData.content) : '',
      };

      if (initialData) {
        const batch = writeBatch(firestore);
        if (dataToSave.isHeadline) {
          const headlineQuery = query(collection(firestore, 'news'), where('isHeadline', '==', true));
          const headlineSnapshot = await getDocs(headlineQuery);
          headlineSnapshot.docs.forEach((docSnapshot) => {
            if (docSnapshot.id !== initialData.id) {
              batch.update(doc(firestore, 'news', docSnapshot.id), { isHeadline: false, updatedAt: serverTimestamp() });
            }
          });
        }
        batch.set(doc(firestore, 'news', initialData.id), {
          ...dataToSave,
          updatedAt: serverTimestamp(),
        }, { merge: true });
        await batch.commit();
        toast({ title: 'Berhasil Diperbarui' });
      } else {
        if (dataToSave.isHeadline) {
          const batch = writeBatch(firestore);
          const headlineQuery = query(collection(firestore, 'news'), where('isHeadline', '==', true));
          const headlineSnapshot = await getDocs(headlineQuery);
          headlineSnapshot.docs.forEach((docSnapshot) => {
            batch.update(doc(firestore, 'news', docSnapshot.id), { isHeadline: false, updatedAt: serverTimestamp() });
          });
          const newDocRef = doc(collection(firestore, 'news'));
          batch.set(newDocRef, {
            ...dataToSave,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
          await batch.commit();
        } else {
          await addDoc(collection(firestore, 'news'), {
            ...dataToSave,
            createdAt: serverTimestamp(),
            updatedAt: serverTimestamp(),
          });
        }
        toast({ title: 'Berita Berhasil Dibuat' });
      }
      invalidateCollectionCache('news');
      invalidateDocCache('news');
      router.push('/admin/berita');
      router.refresh();
    } catch (error: any) {
      toast({ title: 'Gagal Menyimpan', description: error.message, variant: 'destructive' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const formatNewsContent = (rawContent: string) => {
    return rawContent
      .split(/\n\s*\n+/)
      .map((paragraph) => paragraph.trim())
      .filter(Boolean)
      .join('\n\n');
  };

  return (
    <Card className="max-w-4xl mx-auto rounded-[1.6rem] border border-stone-200/90 shadow-sm overflow-hidden bg-white">
      <CardHeader className="p-5 sm:p-7 border-b border-stone-200 bg-stone-50">
        <CardTitle className="text-lg sm:text-xl font-condensed font-extrabold uppercase tracking-tight text-slate-900">{initialData ? 'Edit Berita Kegiatan' : 'Buat Berita Baru'}</CardTitle>
        <CardDescription className="text-xs sm:text-sm text-slate-500 font-medium">Lengkapi informasi berita kegiatan desa di bawah ini. Anda dapat mengunggah beberapa foto sekaligus.</CardDescription>
      </CardHeader>
      <CardContent className="p-5 sm:p-7">
        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="grid gap-4 lg:grid-cols-[1fr_2fr]">
            <div className="space-y-4">
              <Label className="font-condensed font-bold uppercase text-xs text-slate-700 tracking-wider">Jenis Berita</Label>
              <Tabs
                value={formData.mediaType}
                onValueChange={(value: string) => setFormData((prev) => ({ ...prev, mediaType: value as 'photo' | 'video' }))}
                className="w-full"
              >
                <TabsList className="bg-[#070b10] border border-white/10 p-1.5 rounded-2xl grid w-full grid-cols-2 gap-1.5">
                  <TabsTrigger value="photo" className="text-slate-400 hover:text-white data-[state=active]:bg-[#d4e157] data-[state=active]:text-slate-950 font-condensed font-extrabold uppercase tracking-wider text-xs rounded-xl">Berita Foto</TabsTrigger>
                  <TabsTrigger value="video" className="text-slate-400 hover:text-white data-[state=active]:bg-[#d4e157] data-[state=active]:text-slate-950 font-condensed font-extrabold uppercase tracking-wider text-xs rounded-xl">Berita Video</TabsTrigger>
                </TabsList>
              </Tabs>
              <div className="rounded-3xl border border-slate-200 bg-slate-50 p-4">
                <p className="text-sm font-semibold text-slate-900">
                  {formData.mediaType === 'photo'
                    ? 'Pilih tab Foto untuk unggah satu atau beberapa gambar berita.'
                    : 'Pilih tab Video untuk masukkan tautan video berita.'}
                </p>
                <p className="mt-2 text-xs text-slate-500">
                  {formData.mediaType === 'photo'
                    ? 'Foto akan ditampilkan dalam layout grid modern (1, 2, 3, atau 4+ foto).'
                    : 'Video akan diputar langsung di halaman berita.'}
                </p>
              </div>
            </div>

            <div className="space-y-4">
              <Label>
                {formData.mediaType === 'photo'
                  ? `Foto Kegiatan (${formData.imageUrls.length} foto diunggah)`
                  : 'Preview & Video Link'}
              </Label>

              {formData.mediaType === 'photo' ? (
                <div className="space-y-4">
                  {/* UPLOAD BUTTON */}
                  <div className="flex flex-wrap items-center gap-4">
                    <Label
                      htmlFor="multi-photo-upload"
                      className="cursor-pointer inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-primary text-white hover:bg-primary/90 font-medium text-sm transition-colors"
                    >
                      {isUploading ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Plus className="h-4 w-4" />
                      )}
                      <span>{formData.imageUrls.length > 0 ? 'Tambah Foto Lain' : 'Unggah Foto'}</span>
                    </Label>
                    <Input
                      id="multi-photo-upload"
                      type="file"
                      accept="image/*"
                      multiple
                      onChange={handleFileChange}
                      disabled={isUploading || isSubmitting}
                      className="hidden"
                    />
                    <span className="text-[10px] text-muted-foreground uppercase font-bold">
                      Format JPG/PNG. Anda dapat memilih lebih dari satu foto.
                    </span>
                  </div>

                  {/* THUMBNAILS LIST & REORDER */}
                  {formData.imageUrls.length > 0 && (
                    <div className="space-y-3 rounded-2xl border p-4 bg-slate-50">
                      <p className="text-xs font-semibold text-slate-700">Daftar Foto (Foto 1 = Utama / Cover):</p>
                      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                        {formData.imageUrls.map((url, idx) => (
                          <div key={idx} className="relative group aspect-square rounded-xl overflow-hidden border bg-white shadow-sm">
                            <img src={url} alt={`Preview ${idx + 1}`} className="w-full h-full object-cover" />
                            {idx === 0 && (
                              <span className="absolute top-1.5 left-1.5 bg-emerald-600 text-white text-[9px] font-bold uppercase px-2 py-0.5 rounded-full shadow">
                                Utama
                              </span>
                            )}
                            {/* ACTION OVERLAY */}
                            <div className="absolute inset-0 bg-slate-950/70 opacity-0 group-hover:opacity-100 transition-opacity flex items-center justify-center gap-1.5 p-1">
                              {idx > 0 && (
                                <Button
                                  type="button"
                                  variant="secondary"
                                  size="icon"
                                  className="h-7 w-7 rounded-full text-slate-800"
                                  onClick={() => handleMovePhoto(idx, idx - 1)}
                                  title="Geser ke kiri"
                                >
                                  <ArrowLeft className="h-3.5 w-3.5" />
                                </Button>
                              )}
                              {idx < formData.imageUrls.length - 1 && (
                                <Button
                                  type="button"
                                  variant="secondary"
                                  size="icon"
                                  className="h-7 w-7 rounded-full text-slate-800"
                                  onClick={() => handleMovePhoto(idx, idx + 1)}
                                  title="Geser ke kanan"
                                >
                                  <ArrowRight className="h-3.5 w-3.5" />
                                </Button>
                              )}
                              <Button
                                type="button"
                                variant="destructive"
                                size="icon"
                                className="h-7 w-7 rounded-full"
                                onClick={() => handleRemovePhoto(idx)}
                                title="Hapus foto"
                              >
                                <Trash2 className="h-3.5 w-3.5" />
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* LIVE PREVIEW OF GRID LAYOUT */}
                      <div className="mt-4 pt-4 border-t space-y-2">
                        <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                          Pratinjau Layout Tampilan ({formData.imageUrls.length} Foto):
                        </p>
                        <div className="max-w-md rounded-2xl border bg-white p-3 shadow-inner">
                          <NewsImageGrid imageUrls={formData.imageUrls} title={formData.title || 'Pratinjau'} interactive={false} />
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="space-y-3">
                  <Input
                    type="url"
                    value={formData.videoUrl ?? ''}
                    onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFormData((prev) => ({ ...prev, videoUrl: e.target.value }))}
                    placeholder="https://www.youtube.com/watch?v=..."
                    disabled={isSubmitting}
                    required
                  />
                  <p className="text-[10px] text-muted-foreground uppercase font-bold">
                    Dapat menggunakan link YouTube, TikTok, atau Instagram.
                  </p>
                  {formData.imageUrls.length > 0 && (
                    <div className="relative aspect-video w-full max-w-md overflow-hidden rounded-lg border bg-muted">
                      <img src={formData.imageUrls[0]} alt="Preview Video" className="h-full w-full object-cover" />
                    </div>
                  )}
                  <div className="flex items-center gap-4">
                    <Input type="file" accept="image/*" onChange={handleFileChange} disabled={isUploading || isSubmitting} className="max-w-xs" />
                    {isUploading && <Loader2 className="h-5 w-5 animate-spin text-primary" />}
                  </div>
                  <p className="text-[10px] text-muted-foreground uppercase font-bold">
                    Upload gambar preview untuk ditampilkan di kartu berita video.
                  </p>
                </div>
              )}
            </div>
          </div>

          <div className="flex items-center space-x-2 bg-amber-50 p-4 rounded-xl border border-amber-100">
            <Checkbox
              id="isHeadline"
              checked={formData.isHeadline}
              onCheckedChange={(checked: boolean | 'indeterminate') => setFormData(p => ({ ...p, isHeadline: !!checked }))}
            />
            <Label htmlFor="isHeadline" className="flex items-center gap-2 cursor-pointer font-bold text-amber-900">
              <Star className="h-4 w-4 fill-amber-500 text-amber-500" />
              Tandai sebagai Berita Headline (Utama)
            </Label>
          </div>

          <div className="space-y-2">
            <Label htmlFor="title">Judul Kegiatan (Maskot)</Label>
            <Input
              id="title"
              value={formData.title ?? ''}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFormData(p => ({ ...p, title: e.target.value }))}
              placeholder="Contoh: Musyawarah Desa Gandrungmangu 2026"
              required
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="subtitle">Sub Judul</Label>
            <Input
              id="subtitle"
              value={formData.subtitle ?? ''}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFormData(p => ({ ...p, subtitle: e.target.value }))}
              placeholder="Ringkasan singkat berita..."
            />
          </div>

          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="date" className="text-sm font-bold text-slate-800 flex items-center gap-1.5">
                <CalendarDays className="h-4 w-4 text-emerald-700" />
                Tanggal Berita
              </Label>
              <span className="text-[11px] font-medium text-slate-500">
                Format: <span className="font-semibold text-emerald-800">Hari, DD MMMM YYYY</span>
              </span>
            </div>

            <div className="flex flex-col sm:flex-row items-stretch gap-2">
              <Popover open={isCalendarOpen} onOpenChange={setIsCalendarOpen}>
                <PopoverTrigger asChild>
                  <Button
                    id="date-picker-trigger"
                    type="button"
                    variant="outline"
                    className={cn(
                      "flex-1 h-12 justify-start text-left font-normal rounded-xl border-stone-300 bg-white hover:bg-stone-50 px-3.5 transition-all shadow-sm",
                      !formData.date && "text-muted-foreground"
                    )}
                  >
                    <CalendarIcon className="mr-2.5 h-4 w-4 text-emerald-700 shrink-0" />
                    {formData.date ? (
                      <span className="text-slate-900 font-bold text-sm tracking-tight">{formData.date}</span>
                    ) : (
                      <span className="text-stone-400 text-sm">Klik untuk memilih tanggal...</span>
                    )}
                  </Button>
                </PopoverTrigger>
                <PopoverContent className="w-auto p-0 rounded-2xl shadow-2xl border-stone-200 bg-white z-50" align="start">
                  <div className="p-3 border-b border-stone-100 flex items-center justify-between gap-2">
                    <span className="text-xs font-black uppercase tracking-wider text-emerald-800">
                      Pilih Tanggal Berita
                    </span>
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        handleSetToday();
                        setIsCalendarOpen(false);
                      }}
                      className="h-7 px-2 text-[11px] font-bold text-emerald-700 hover:bg-emerald-50 rounded-lg"
                    >
                      Pilih Hari Ini
                    </Button>
                  </div>
                  <Calendar
                    mode="single"
                    selected={parseIndonesianDate(formData.date)}
                    onSelect={handleDateSelect}
                    locale={localeID}
                    initialFocus
                    className="p-3 pointer-events-auto"
                  />
                </PopoverContent>
              </Popover>

              <Button
                type="button"
                variant="outline"
                onClick={handleSetToday}
                className="h-12 px-4 text-xs font-black uppercase tracking-wider text-emerald-800 border-emerald-300/80 bg-emerald-50 hover:bg-emerald-100/80 rounded-xl transition-all shadow-sm shrink-0"
              >
                Hari Ini
              </Button>
            </div>

            {/* Hidden input for HTML form validation */}
            <input
              type="text"
              id="date"
              name="date"
              value={formData.date ?? ''}
              onChange={(e) => setFormData(p => ({ ...p, date: e.target.value }))}
              required
              className="sr-only"
              tabIndex={-1}
            />

            {formData.date && (
              <p className="text-xs text-stone-500 flex items-center gap-1.5 pl-1">
                <span className="inline-block w-1.5 h-1.5 rounded-full bg-emerald-600"></span>
                Terpilih: <strong className="text-slate-800 font-semibold">{formData.date}</strong>
              </p>
            )}
          </div>

          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <Label htmlFor="content">Isi Berita</Label>
              <div className="flex flex-wrap items-center gap-2">
                <div className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-100 p-0.5">
                  <button
                    type="button"
                    onClick={() => setContentMode('edit')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                      contentMode === 'edit'
                        ? 'bg-[#111211] text-white shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Edit3 className="h-3 w-3" />
                    <span>Tulis</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setContentMode('preview')}
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[10px] font-bold uppercase tracking-wider transition-all cursor-pointer ${
                      contentMode === 'preview'
                        ? 'bg-[#111211] text-white shadow-2xs'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    <Eye className="h-3 w-3" />
                    <span>Pratinjau</span>
                  </button>
                </div>
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={handleGenerateWithAI}
                  disabled={isGenerating || isSubmitting || isUploading}
                  className="border-[#d4e157]/50 bg-[#d4e157]/15 text-[#4c5b08] hover:bg-[#d4e157]/25 font-black uppercase text-xs tracking-wider rounded-xl transition-all"
                >
                  {isGenerating ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Sparkles className="mr-2 h-4 w-4" />}
                  Buat dengan AI
                </Button>
              </div>
            </div>

            {contentMode === 'edit' && (
              <div className="flex flex-wrap items-center gap-1 p-1.5 rounded-xl bg-slate-100/90 border border-slate-200">
                <Button type="button" variant="ghost" size="sm" onClick={() => applyWrapFormat('**', '**', 'teks tebal')} className="h-7 px-2 rounded-lg text-slate-700 hover:bg-white hover:text-slate-950" title="Tebal (Bold)">
                  <Bold className="h-3.5 w-3.5" />
                </Button>
                <Button type="button" variant="ghost" size="sm" onClick={() => applyWrapFormat('*', '*', 'teks miring')} className="h-7 px-2 rounded-lg text-slate-700 hover:bg-white hover:text-slate-950" title="Miring (Italic)">
                  <Italic className="h-3.5 w-3.5" />
                </Button>
                <Button type="button" variant="ghost" size="sm" onClick={() => applyWrapFormat('__', '__', 'garis bawah')} className="h-7 px-2 rounded-lg text-slate-700 hover:bg-white hover:text-slate-950" title="Garis Bawah (Underline)">
                  <Underline className="h-3.5 w-3.5" />
                </Button>
                <div className="h-4 w-px bg-slate-300 mx-0.5" />
                <Button type="button" variant="ghost" size="sm" onClick={() => applyLinePrefix('heading')} className="h-7 px-2 rounded-lg text-slate-700 hover:bg-white hover:text-slate-950" title="Sub-Judul">
                  <Heading3 className="h-3.5 w-3.5" />
                </Button>
                <Button type="button" variant="ghost" size="sm" onClick={() => applyLinePrefix('bullet')} className="h-7 px-2 rounded-lg text-slate-700 hover:bg-white hover:text-slate-950" title="Poin Bullet (Dot)">
                  <List className="h-3.5 w-3.5" />
                </Button>
                <Button type="button" variant="ghost" size="sm" onClick={() => applyLinePrefix('number')} className="h-7 px-2 rounded-lg text-slate-700 hover:bg-white hover:text-slate-950" title="Poin Nomor (1, 2, 3)">
                  <ListOrdered className="h-3.5 w-3.5" />
                </Button>
                <Button type="button" variant="ghost" size="sm" onClick={() => applyLinePrefix('quote')} className="h-7 px-2 rounded-lg text-slate-700 hover:bg-white hover:text-slate-950" title="Kutipan / Highlight">
                  <Quote className="h-3.5 w-3.5" />
                </Button>
              </div>
            )}

            {contentMode === 'edit' ? (
              <Textarea
                ref={contentRef}
                id="content"
                value={formData.content ?? ''}
                onChange={(e: React.ChangeEvent<HTMLTextAreaElement>) => setFormData(p => ({ ...p, content: e.target.value }))}
                placeholder="Tulis narasi lengkap berita di sini... Gunakan tombol di atas untuk **tebal**, *miring*, - poin dot, atau 1. poin angka."
                rows={15}
                className="leading-relaxed"
              />
            ) : (
              <div className="rounded-xl border border-slate-200 bg-[#FAF9F6] min-h-[260px] p-5">
                {(formData.content ?? '').trim() ? (
                  <FormattedNarrative content={formData.content} className="text-sm sm:text-base" />
                ) : (
                  <p className="text-xs text-slate-400 italic">Belum ada isi berita untuk dipratinjau.</p>
                )}
              </div>
            )}
            <p className="text-[10px] text-slate-400 font-medium">
              Mendukung **tebal**, *miring*, __garis bawah__, ### Sub-Judul, - poin dot, 1. poin angka, &gt; kutipan. Otomatis tampil rata kiri-kanan di /BeritaDesa.
            </p>
          </div>

          <div className="space-y-2">
            <Label htmlFor="author">Pembuat Berita</Label>
            <Input
              id="author"
              value={formData.author ?? ''}
              onChange={(e: React.ChangeEvent<HTMLInputElement>) => setFormData(p => ({ ...p, author: e.target.value }))}
              placeholder="Nama Penulis / Tim Media Desa"
              required
            />
          </div>

          <Button type="submit" size="lg" disabled={isSubmitting || isUploading} className="w-full bg-[#d4e157] text-slate-950 hover:bg-[#c2cf38] font-black uppercase tracking-wider rounded-xl h-12 shadow-sm transition-all border border-black/10">
            {isSubmitting ? <Loader2 className="mr-2 h-4 w-4 animate-spin" /> : <Save className="mr-2 h-4 w-4" />}
            Simpan Berita
          </Button>
        </form>
      </CardContent>
    </Card>
  );
}
