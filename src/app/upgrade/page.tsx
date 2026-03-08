import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import UpgradeClient from '@/components/UpgradeClient'

export default async function UpgradePage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const { data: subscription } = await supabase
    .from('subscriptions')
    .select('plan')
    .eq('user_id', user.id)
    .maybeSingle()

  // 既にプレミアムなら / へ
  if (subscription?.plan === 'premium') redirect('/')

  return <UpgradeClient />
}
