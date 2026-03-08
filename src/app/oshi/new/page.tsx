import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import OshiNewClient from '@/components/OshiNewClient'

export default async function OshiNewPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const now = new Date()
  const yearMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`

  const [{ count: oshiCount }, { data: subscription }] = await Promise.all([
    supabase
      .from('oshis')
      .select('*', { count: 'exact', head: true })
      .eq('user_id', user.id),
    supabase
      .from('subscriptions')
      .select('plan')
      .eq('user_id', user.id)
      .maybeSingle(),
  ])

  return (
    <OshiNewClient
      userId={user.id}
      oshiCount={oshiCount ?? 0}
      isPremium={subscription?.plan === 'premium'}
      yearMonth={yearMonth}
    />
  )
}
