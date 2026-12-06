import * as React from 'react'
import { Skeleton } from '@/components/ui/skeleton'

export default function DriveLoading() {
  return (
    <div
      className="flex-1 flex flex-col min-w-0 h-full p-4 sm:p-6 overflow-y-auto"
      aria-busy="true"
      aria-label="Drive içeriği yükleniyor"
    >
      {/* Üst araç çubuğu iskeleti */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 pb-4 border-b border-border-subtle shrink-0">
        <Skeleton className="h-5 w-32 rounded-[4px]" />

        <div className="flex flex-wrap items-center gap-2">
          <Skeleton className="h-8 w-full sm:w-52 rounded-[6px]" />
          <Skeleton className="h-8 w-32 rounded-[6px]" />
          <Skeleton className="h-8 w-24 rounded-[6px]" />
          <Skeleton className="h-8 w-20 rounded-[6px]" />
          <Skeleton className="h-8 w-16 rounded-[6px]" />
        </div>
      </div>

      {/* Tablo başlık + satır iskeletleri */}
      <div className="flex-1 pt-4 min-h-0 flex flex-col">
        <div className="flex items-center h-8 px-3 gap-3 border-b border-border-subtle">
          <Skeleton className="h-3.5 w-4 rounded-[4px]" />
          <Skeleton className="h-3.5 w-5 rounded-[4px]" />
          <Skeleton className="h-3.5 w-16 rounded-[4px]" />
          <div className="flex-1" />
          <Skeleton className="h-3.5 w-20 rounded-[4px] hidden sm:block" />
          <Skeleton className="h-3.5 w-14 rounded-[4px] hidden md:block" />
          <div className="w-24 shrink-0" />
        </div>

        <div className="flex flex-col">
          {Array.from({ length: 8 }).map((_, idx) => (
            <div
              key={idx}
              className="flex items-center gap-3 h-[38px] px-3 border-b border-border-subtle"
            >
              <Skeleton className="h-3.5 w-3.5 rounded-[4px] shrink-0" />
              <Skeleton className="h-4 w-4 rounded-[4px] shrink-0" />
              <Skeleton className="h-3.5 flex-1 max-w-xs rounded-[4px]" />
              <div className="flex-1" />
              <Skeleton className="h-3.5 w-24 rounded-[4px] hidden sm:block shrink-0" />
              <Skeleton className="h-3.5 w-14 rounded-[4px] hidden md:block shrink-0" />
              <div className="w-24 shrink-0" />
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}
