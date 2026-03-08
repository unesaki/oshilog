import { createClient } from '@/lib/supabase/server'
import { redirect } from 'next/navigation'
import AddExpenseClient from '@/components/AddExpenseClient'

export default async function AddPage() {
  const supabase = await createClient()
  const {
    data: { user },
  } = await supabase.auth.getUser()

  if (!user) redirect('/login')

  const { data: oshis } = await supabase
    .from('oshis')
    .select('*')
    .eq('user_id', user.id)
    .order('sort_order')

  return <AddExpenseClient userId={user.id} oshis={oshis ?? []} />
}
