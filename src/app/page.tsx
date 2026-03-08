import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import HomeClient from '@/components/HomeClient'

export default async function Home() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const now = new Date()
  const year = now.getFullYear()
  const month = now.getMonth() + 1
  const yearMonth = `${year}-${String(month).padStart(2, '0')}`

  const lastMonth = month === 1 ? 12 : month - 1
  const lastYear = month === 1 ? year - 1 : year
  const lastYearMonth = `${lastYear}-${String(lastMonth).padStart(2, '0')}`

  const monthStart = `${yearMonth}-01`
  const monthEnd = new Date(year, month, 0).toISOString().split('T')[0]
  const lastMonthStart = `${lastYearMonth}-01`
  const lastMonthEnd = new Date(lastYear, lastMonth, 0).toISOString().split('T')[0]

  const [
    { data: oshis },
    { data: expenses },
    { data: lastMonthExpenses },
    { data: budgets },
  ] = await Promise.all([
    supabase
      .from('oshis')
      .select('*')
      .eq('user_id', user.id)
      .order('sort_order'),
    supabase
      .from('expenses')
      .select('*')
      .eq('user_id', user.id)
      .gte('spent_at', monthStart)
      .lte('spent_at', monthEnd)
      .order('spent_at', { ascending: false }),
    supabase
      .from('expenses')
      .select('amount')
      .eq('user_id', user.id)
      .gte('spent_at', lastMonthStart)
      .lte('spent_at', lastMonthEnd),
    supabase
      .from('budgets')
      .select('*')
      .eq('user_id', user.id)
      .eq('year_month', yearMonth),
  ])

  const monthTotal = (expenses ?? []).reduce((sum, e) => sum + e.amount, 0)
  const lastMonthTotal = (lastMonthExpenses ?? []).reduce((sum, e) => sum + e.amount, 0)
  const lastMonthDiff = lastMonthTotal - monthTotal

  return (
    <HomeClient
      oshis={oshis ?? []}
      expenses={expenses ?? []}
      budgets={budgets ?? []}
      monthTotal={monthTotal}
      lastMonthDiff={lastMonthDiff}
      currentYear={year}
      currentMonth={month}
    />
  )
}
