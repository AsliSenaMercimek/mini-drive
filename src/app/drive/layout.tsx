import { redirect } from 'next/navigation'
import { createClient } from '@/lib/supabase/server'
import { getStorageUsage } from '@/lib/drive/data'
import { DriveShell } from '@/components/drive/DriveShell'

export default async function DriveLayout({
  children,
}: {
  children: React.ReactNode
}) {
  const supabase = await createClient()

  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) {
    redirect('/login')
  }

  const usedBytes = await getStorageUsage(user.id)

  return (
    <DriveShell userEmail={user.email} usedBytes={usedBytes}>
      {children}
    </DriveShell>
  )
}
