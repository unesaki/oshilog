import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import OshiListClient from '@/components/OshiListClient'

export default async function OshiListPage() {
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

  const [{ data: oshis }, { data: expenses }, { data: budgets }] = await Promise.all([
    supabase.from('oshi').select('*').eq('user_id', user.id).order('sort_order'),
    supabase
      .from('expenses')
      .select('id, oshi_id, amount')
      .eq('user_id', user.id)
      .gte('spent_at', monthStart)
      .lte('spent_at', monthEnd),
    supabase.from('budgets').select('*').eq('user_id', user.id).eq('year_month', yearMonth),
  ])

  return (
    <OshiListClient
      oshis={oshis ?? []}
      expenses={expenses ?? []}
      budgets={budgets ?? []}
      currentYear={year}
      currentMonth={month}
    />
  )
}
