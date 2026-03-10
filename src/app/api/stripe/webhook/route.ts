import { NextRequest, NextResponse } from 'next/server'
import { createClient as createSupabaseAdmin } from '@supabase/supabase-js'
import { stripe } from '@/lib/stripe'
import type Stripe from 'stripe'

/**
 * Webhook は Cookie/Session を持たないため、Service Role クライアントを使う。
 * RLS をバイパスして subscriptions テーブルを更新する。
 */
function getAdminClient() {
  return createSupabaseAdmin(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!
  )
}

/**
 * Stripe API 2026-02-25.clover 以降、current_period_end はトップレベルから
 * items.data[0] に移動した。両方を試してタイムスタンプを取得する。
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function extractPeriodEnd(sub: any): string | null {
  const raw =
    sub.current_period_end ??
    sub.items?.data?.[0]?.current_period_end
  return raw ? new Date(raw * 1000).toISOString() : null
}

export async function POST(request: NextRequest) {
  const body = await request.text()
  const sig = request.headers.get('stripe-signature')

  if (!sig) {
    return NextResponse.json({ error: 'Missing stripe-signature' }, { status: 400 })
  }

  let event: Stripe.Event
  try {
    event = stripe.webhooks.constructEvent(body, sig, process.env.STRIPE_WEBHOOK_SECRET!)
  } catch (err) {
    console.error('[webhook] signature verification failed', err)
    return NextResponse.json({ error: 'Invalid signature' }, { status: 400 })
  }

  const supabase = getAdminClient()

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object as Stripe.Checkout.Session
        const userId = session.metadata?.userId
        if (!userId) break

        const customerId =
          typeof session.customer === 'string' ? session.customer : session.customer?.id
        const subId =
          typeof session.subscription === 'string'
            ? session.subscription
            : session.subscription?.id

        let periodEnd: string | null = null
        if (subId) {
          const sub = await stripe.subscriptions.retrieve(subId)
          periodEnd = extractPeriodEnd(sub)
        }

        const { error } = await supabase.from('subscriptions').upsert(
          {
            user_id: userId,
            stripe_customer_id: customerId ?? null,
            stripe_sub_id: subId ?? null,
            status: 'active',
            plan: 'premium',
            current_period_end: periodEnd,
          },
          { onConflict: 'user_id' }
        )
        if (error) console.error('[webhook] upsert error', error)
        break
      }

      case 'customer.subscription.deleted': {
        const sub = event.data.object as Stripe.Subscription
        const customerId =
          typeof sub.customer === 'string' ? sub.customer : sub.customer.id

        const { error } = await supabase
          .from('subscriptions')
          .update({
            status: 'canceled',
            plan: 'free',
            stripe_sub_id: null,
            current_period_end: null,
          })
          .eq('stripe_customer_id', customerId)
        if (error) console.error('[webhook] update error', error)
        break
      }

      case 'customer.subscription.updated': {
        const sub = event.data.object as Stripe.Subscription
        const customerId =
          typeof sub.customer === 'string' ? sub.customer : sub.customer.id
        const periodEnd = extractPeriodEnd(sub)
        const isActive = sub.status === 'active'

        const { error } = await supabase
          .from('subscriptions')
          .update({
            status: sub.status,
            plan: isActive ? 'premium' : 'free',
            current_period_end: periodEnd,
          })
          .eq('stripe_customer_id', customerId)
        if (error) console.error('[webhook] update error', error)
        break
      }

      default:
        break
    }
  } catch (err) {
    console.error('[webhook] handler error', err)
    return NextResponse.json({ error: 'Handler error' }, { status: 500 })
  }

  return NextResponse.json({ received: true })
}
