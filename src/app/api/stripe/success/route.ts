import { NextRequest, NextResponse } from 'next/server'

/**
 * Stripe の success_url から戻ってくる GET リクエストを受け取り、
 * Webhook が非同期で subscriptions を更新するのを待ちつつ / にリダイレクト。
 */
export async function GET(request: NextRequest) {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3000'
  return NextResponse.redirect(`${appUrl}/?upgraded=1`)
}
