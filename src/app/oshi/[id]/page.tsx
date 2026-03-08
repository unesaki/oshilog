import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import OshiDetailClient from '@/components/OshiDetailClient'

type Props = {
  params: Promise<{ id: string }>
}

export default async function OshiDetailPage({ params }: Props) {
  const { id } = await params

  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const now = new Date()
  const year = now.getFullYear()
  const month = now.getMonth() + 1
  const yearMonth = `${year}-${String(month).padStart(2, '0')}`
  const monthStart = `${yearMonth}-01`
  const monthEnd = new Date(year, month, 0).toISOString().split('T')[0]

  const [{ data: oshi }, { data: expenses }, { data: budget }] = await Promise.all([
    supabase
      .from('oshis')
      .select('*')
      .eq('id', id)
      .eq('user_id', user.id)
      .single(),
    supabase
      .from('expenses')
      .select('*')
      .eq('oshi_id', id)
      .eq('user_id', user.id)
      .gte('spent_at', monthStart)
      .lte('spent_at', monthEnd)
      .order('spent_at', { ascending: false }),
    supabase
      .from('budgets')
      .select('*')
      .eq('oshi_id', id)
      .eq('user_id', user.id)
      .eq('year_month', yearMonth)
      .maybeSingle(),
  ])

  // 存在しない or 他ユーザーの推し → ホームへ
  if (!oshi) redirect('/')

  return (
    <OshiDetailClient
      oshi={oshi}
      expenses={expenses ?? []}
      budget={budget ?? null}
      currentYear={year}
      currentMonth={month}
    />
  )
}
