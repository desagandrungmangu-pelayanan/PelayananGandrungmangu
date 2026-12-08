'use client';

import { useFirestore, useDoc, useMemoFirebase } from '@/firebase';
import { VillageLogoInfo } from '@/lib/types';
import { doc } from 'firebase/firestore';
import Image from 'next/image';
import { Mountain } from "lucide-react";
import { Skeleton } from './ui/skeleton';
import { useVillageIdentity } from '@/lib/village-identity';

import { cn } from '@/lib/utils';

export function Logo({ className }: { className?: string }) {
  const firestore = useFirestore();
  const { identity } = useVillageIdentity();
  const logoRef = useMemoFirebase(() => {
    if (!firestore) return null;
    return doc(firestore, 'villageLogo', 'default');
  }, [firestore]);

  const { data: logoData, isLoading } = useDoc<VillageLogoInfo>(logoRef, { suppressGlobalError: true });

  return (
    <div className={cn("flex items-center gap-3", className)}>
      {isLoading ? (
        <Skeleton className="h-9 w-9 rounded-xl" />
      ) : logoData?.logoImageUrl ? (
        <Image
          src={logoData.logoImageUrl}
          alt={`Logo ${identity.sebutanDesa} ${identity.namaDesa}`}
          width={36}
          height={36}
          className="h-9 w-9 object-contain"
        />
      ) : (
        <div className="h-9 w-9 bg-[#B09582] rounded-xl flex items-center justify-center text-white shadow-lg shadow-[#B09582]/25">
          <Mountain className="h-5 w-5" />
        </div>
      )}
      <div className="flex flex-col">
        <span className="text-xs sm:text-sm font-display font-bold leading-tight uppercase tracking-[0.14em]">
          {identity.sebutanDesa.toUpperCase()} {identity.namaDesa.toUpperCase()}
        </span>
        <span className="text-[9.5px] font-mono font-semibold text-[#B09582] uppercase tracking-[0.18em] mt-0.5">
          {identity.namaKecamatan.toUpperCase()} • {identity.namaKabupaten.toUpperCase()}
        </span>
      </div>
    </div>
  );
}
