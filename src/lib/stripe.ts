import Stripe from 'stripe'

export const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!, {
  apiVersion: '2026-02-25.clover',
})

export const PREMIUM_PRICE_JPY = 480

/** Stripe Checkout Session を作成して URL を返す */
export async function createCheckoutSession({
  userId,
  email,
  customerId,
}: {
  userId: string
  email: string
  customerId?: string | null
}): Promise<string> {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'

  // 既存の Customer ID があれば再利用、なければ新規作成
  let stripeCustomerId = customerId ?? undefined
  if (!stripeCustomerId) {
    const customer = await stripe.customers.create({ email, metadata: { userId } })
    stripeCustomerId = customer.id
  }

  const priceId = process.env.STRIPE_PRICE_ID

  const session = await stripe.checkout.sessions.create({
    customer: stripeCustomerId,
    mode: 'subscription',
    line_items: [
      priceId
        ? { price: priceId, quantity: 1 }
        : {
            price_data: {
              currency: 'jpy',
              product_data: {
                name: 'oshilog プレミアムプラン',
                description: '推し無制限・CSVエクスポート・年間レポート',
              },
              unit_amount: PREMIUM_PRICE_JPY,
              recurring: { interval: 'month' },
            },
            quantity: 1,
          },
    ],
    success_url: `${appUrl}/api/stripe/success?session_id={CHECKOUT_SESSION_ID}`,
    cancel_url: `${appUrl}/upgrade`,
    metadata: { userId },
  })

  return session.url!
}
