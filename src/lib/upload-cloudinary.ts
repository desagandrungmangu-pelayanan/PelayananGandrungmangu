/**
 * Cloudinary upload utility.
 *
 * Primary Strategy: Uses the Next.js internal `/api/upload-cloudinary` server endpoint.
 * This completely prevents browser CORS issues, ad-blocker interferences, and network blocking.
 *
 * Fallback Strategy: Client-side unsigned upload using `cloudName` & `uploadPreset`
 * configured in `/admin/settings` (Firestore `settings/cloudinary`), falling back to env/default.
 */

import { firebaseConfig } from '@/firebase/config';

const CACHE_TTL_MS = 60_000;
let cachedCloudinary: { cloudName: string; uploadPreset: string; ts: number } | null = null;

export function invalidateCloudinaryConfigCache() {
  cachedCloudinary = null;
}

async function getCloudinaryClientConfig(): Promise<{ cloudName: string; uploadPreset: string }> {
  if (cachedCloudinary && Date.now() - cachedCloudinary.ts < CACHE_TTL_MS) {
    return { cloudName: cachedCloudinary.cloudName, uploadPreset: cachedCloudinary.uploadPreset };
  }

  let cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || process.env.CLOUDINARY_CLOUD_NAME || 'bloitwcz';
  let uploadPreset = process.env.NEXT_PUBLIC_CLOUDINARY_UPLOAD_PRESET || 'desa_digital_preset';

  try {
    const projectId = firebaseConfig.projectId;
    if (projectId) {
      const res = await fetch(
        `https://firestore.googleapis.com/v1/projects/${projectId}/databases/(default)/documents/settings/cloudinary`,
        { cache: 'no-store' }
      );
      if (res.ok) {
        const json = await res.json();
        const fields = json?.fields;
        const dbCloudName = fields?.cloudName?.stringValue?.trim();
        const dbUploadPreset = fields?.uploadPreset?.stringValue?.trim();
        if (dbCloudName) cloudName = dbCloudName;
        if (dbUploadPreset) uploadPreset = dbUploadPreset;
      }
    }
  } catch (err) {
    console.warn('[upload-cloudinary] Gagal membaca settings/cloudinary dari Firestore:', err);
  }

  cachedCloudinary = { cloudName, uploadPreset, ts: Date.now() };
  return { cloudName, uploadPreset };
}

export async function uploadToCloudinary(
  file: File | Blob,
  folder: string = 'desa_digital_preset'
): Promise<string> {
  // 1. Try server-side API route first (most reliable, immune to CORS and ad-blockers)
  try {
    const serverFormData = new FormData();
    serverFormData.append('file', file);
    serverFormData.append('folder', folder);

    const apiRes = await fetch('/api/upload-cloudinary', {
      method: 'POST',
      body: serverFormData,
    });

    if (apiRes.ok) {
      const apiData = await apiRes.json();
      if (apiData.secure_url) {
        return apiData.secure_url as string;
      }
    }
  } catch (serverErr) {
    console.warn('Server upload route failed, attempting direct Cloudinary upload fallback...', serverErr);
  }

  // 2. Fallback: Direct unsigned client upload to Cloudinary
  const { cloudName, uploadPreset } = await getCloudinaryClientConfig();

  if (!cloudName) {
    throw new Error('Cloud Name Cloudinary belum diatur di Pengaturan (/admin/settings).');
  }

  const formData = new FormData();
  formData.append('file', file);
  formData.append('upload_preset', uploadPreset);
  formData.append('folder', folder);

  const res = await fetch(
    `https://api.cloudinary.com/v1_1/${cloudName}/image/upload`,
    {
      method: 'POST',
      body: formData,
    }
  );

  const data = await res.json();

  if (!res.ok) {
    throw new Error(
      data?.error?.message || 'Gagal mengunggah foto ke Cloudinary.'
    );
  }

  return data.secure_url as string;
}
