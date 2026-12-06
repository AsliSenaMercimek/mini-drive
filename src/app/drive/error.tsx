'use client'

import * as React from 'react'
import Link from 'next/link'
import { AlertCircle, RotateCcw } from 'lucide-react'
import { Button } from '@/components/ui/button'

interface DriveErrorProps {
  error: Error & { digest?: string }
  reset: () => void
}

export default function DriveError({ error, reset }: DriveErrorProps) {
  return (
    <div className="flex-1 flex items-center justify-center p-6">
      <div
        role="alert"
        className="w-full max-w-sm rounded-[8px] border border-border-default bg-bg-surface p-5 space-y-4"
      >
        <div className="flex items-start gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[6px] border border-danger-border bg-danger-subtle text-danger">
            <AlertCircle className="h-4 w-4" strokeWidth={1.75} />
          </div>
          <div className="space-y-1 min-w-0">
            <h2 className="text-sm font-medium text-text-primary">
              Sayfa yüklenemedi
            </h2>
            <p className="text-xs text-text-secondary leading-relaxed">
              Beklenmeyen bir sorun oluştu. Bağlantınızı kontrol edip tekrar
              deneyin.
            </p>
            {error.digest && (
              <p className="text-[11px] font-mono text-text-tertiary pt-1">
                Kod: {error.digest}
              </p>
            )}
          </div>
        </div>

        <div className="flex items-center justify-end gap-2 pt-1">
          <Link href="/drive">
            <Button type="button" variant="secondary" size="sm">
              Drive&apos;a dön
            </Button>
          </Link>
          <Button type="button" variant="primary" size="sm" onClick={reset}>
            <RotateCcw className="h-3.5 w-3.5" strokeWidth={1.75} />
            <span>Tekrar dene</span>
          </Button>
        </div>
      </div>
    </div>
  )
}
