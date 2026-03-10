'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import type { Oshi, Expense, Budget } from '@/types'

type Props = {
  oshis: Oshi[]
  expenses: Expense[]
  budgets: Budget[]
  monthTotal: number
  lastMonthDiff: number
  currentYear: number
  currentMonth: number
}

const font = 'var(--font-zen-maru), "Hiragino Maru Gothic ProN", sans-serif'

export default function HomeClient({
  oshis,
  expenses,
  budgets,
  monthTotal,
  lastMonthDiff,
  currentYear,
  currentMonth,
}: Props) {
  const [menuOpen, setMenuOpen] = useState(false)
  const router = useRouter()
  const supabase = createClient()

  const hasMoreOshis = oshis.length > 3
  const displayOshis = oshis.slice(0, hasMoreOshis ? 2 : 3)
  const recentExpenses = expenses.slice(0, 3)
  const hasOshi = oshis.length > 0

  async function handleLogout() {
    await supabase.auth.signOut()
    router.push('/login')
  }

  return (
    <div style={{ height: '100svh', display: 'flex', flexDirection: 'column', backgroundColor: 'var(--cream)', fontFamily: font, position: 'relative' }}>

      {/* ── ヘッダー ── */}
      <header style={{ flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 20px 8px', backgroundColor: 'white' }}>
        <button
          aria-label="メニュー"
          onClick={() => setMenuOpen(true)}
          style={{ width: '34px', height: '34px', borderRadius: '50%', backgroundColor: 'var(--pink-soft)', border: 'none', cursor: 'pointer', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', gap: '3px', padding: 0 }}
        >
          {[0, 1, 2].map((i) => (
            <span key={i} style={{ display: 'block', width: '14px', height: '2px', backgroundColor: 'var(--text-mid)', borderRadius: '2px' }} />
          ))}
        </button>

        <span style={{ fontFamily: 'var(--font-playfair)', fontStyle: 'italic', fontSize: '1.25rem', color: 'var(--pink-vivid)', letterSpacing: '-0.01em' }}>
          oshilog
        </span>

        <button
          aria-label="通知"
          style={{ width: '34px', height: '34px', borderRadius: '50%', backgroundColor: 'var(--pink-soft)', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1rem', padding: 0, position: 'relative' }}
        >
          🔔
          <span style={{ position: 'absolute', top: '-1px', right: '-1px', width: '9px', height: '9px', backgroundColor: 'var(--pink-vivid)', borderRadius: '50%', border: '2px solid var(--cream)' }} />
        </button>
      </header>

      {/* ── コンテンツ ── */}
      <main style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', padding: '10px 18px 14px', gap: 0, minHeight: 0 }}>

        {/* 月合計バナー */}
        <div
          style={{
            flex: '2.2 1 0',
            borderRadius: '20px',
            background: 'linear-gradient(135deg, var(--pink-vivid) 0%, #FF8FB8 55%, #FFB6D0 100%)',
            padding: '0 22px',
            color: 'white',
            position: 'relative',
            overflow: 'hidden',
            boxShadow: 'none',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            minHeight: 0,
            marginBottom: '12px',
          }}
        >
          <p style={{ fontSize: '0.64rem', letterSpacing: '0.08em', opacity: 0.85, margin: 0, marginBottom: '4px' }}>
            {currentYear}年{currentMonth}月の推し活合計
          </p>
          <p style={{ fontSize: '2rem', fontWeight: 700, letterSpacing: '-0.02em', lineHeight: 1.1, margin: 0 }}>
            ¥{monthTotal.toLocaleString('ja-JP')}
          </p>
          <p style={{ fontSize: '0.62rem', opacity: 0.75, marginTop: '4px', marginBottom: 0 }}>
            {lastMonthDiff >= 0
              ? `先月より ¥${lastMonthDiff.toLocaleString('ja-JP')} 少ないよ ✨`
              : `先月より ¥${Math.abs(lastMonthDiff).toLocaleString('ja-JP')} 多いよ 💸`}
          </p>
          <span style={{ position: 'absolute', right: '16px', top: '50%', transform: 'translateY(-50%)', fontSize: '2.8rem', opacity: 0.18, lineHeight: 1, userSelect: 'none', pointerEvents: 'none' }}>
            🌸
          </span>
        </div>

        {/* セクション：推しごとの今月 */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '5px', flexShrink: 0, marginBottom: '8px' }}>
          <span style={{ fontSize: '0.67rem', fontWeight: 700, color: 'var(--text-mid)', letterSpacing: '0.1em' }}>💝 推しごとの今月</span>
        </div>

        <div style={{ flex: '3 1 0', display: 'flex', flexDirection: 'column', gap: '7px', minHeight: 0, marginBottom: '12px' }}>
          {/* 推し一覧リンク（4人以上のとき3枠目） */}
          {hasMoreOshis
            ? (
              <>
                {displayOshis.map((oshi) => {
                  const spend = expenses.filter((e) => e.oshi_id === oshi.id).reduce((s, e) => s + e.amount, 0)
                  const budget = budgets.find((b) => b.oshi_id === oshi.id)?.amount ?? 0
                  const percentage = budget > 0 ? Math.min((spend / budget) * 100, 100) : 0
                  const isOver = percentage >= 90
                  const oshiColor = oshi.color || 'var(--pink-vivid)'
                  return (
                    <Link
                      key={oshi.id}
                      href={`/oshi/${oshi.id}`}
                      style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '12px', backgroundColor: 'white', borderRadius: '16px', padding: '0 14px', boxShadow: 'var(--card-shadow)', textDecoration: 'none', minHeight: 0, position: 'relative' }}
                    >
                      <div style={{ width: '38px', height: '38px', borderRadius: '50%', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.15rem', background: `linear-gradient(135deg, ${oshiColor}55, ${oshiColor})`, boxShadow: '0 2px 8px rgba(0,0,0,0.10)' }}>
                        {oshi.icon_emoji}
                      </div>
                      <div style={{ flex: 1, minWidth: 0, paddingRight: '14px' }}>
                        <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-dark)', marginBottom: '5px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                          {oshi.name}
                        </div>
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <div style={{ flex: 1, height: '4px', borderRadius: '99px', backgroundColor: 'var(--pink-soft)', overflow: 'hidden' }}>
                            <div style={{ height: '100%', borderRadius: '99px', width: `${percentage}%`, background: isOver ? '#ef4444' : `linear-gradient(90deg, ${oshiColor}, ${oshiColor}88)`, transition: 'width 0.4s ease' }} />
                          </div>
                          <span style={{ fontSize: '0.55rem', color: 'var(--text-light)', whiteSpace: 'nowrap' }}>
                            {spend.toLocaleString('ja-JP')} / {budget > 0 ? `${budget.toLocaleString('ja-JP')}円` : '予算未設定'}
                          </span>
                        </div>
                      </div>
                      <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-dark)', flexShrink: 0, marginRight: '10px' }}>
                        ¥{spend.toLocaleString('ja-JP')}
                      </span>
                      <span style={{ position: 'absolute', right: '12px', fontSize: '1.1rem', color: 'var(--text-light)', fontWeight: 300, lineHeight: 1 }}>›</span>
                    </Link>
                  )
                })}
                <Link
                  href="/oshi"
                  style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '8px', backgroundColor: 'var(--pink-soft)', borderRadius: '16px', textDecoration: 'none', minHeight: 0 }}
                >
                  <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--pink-vivid)' }}>
                    他 {oshis.length - 2} 人の推しを見る
                  </span>
                  <span style={{ fontSize: '0.85rem', color: 'var(--pink-vivid)', fontWeight: 700 }}>›</span>
                </Link>
              </>
            )
            : Array.from({ length: 3 }).map((_, i) => {
            const oshi = displayOshis[i]
            if (!oshi) {
              // 最初の空スロットのみ追加ボタン、残りはプレースホルダー
              if (i === displayOshis.length) {
                return (
                  <Link
                    key={`oshi-empty-${i}`}
                    href="/oshi/new"
                    style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '12px', backgroundColor: 'white', borderRadius: '16px', padding: '0 14px', boxShadow: 'var(--card-shadow)', textDecoration: 'none', minHeight: 0, border: '1.5px dashed var(--pink-soft)' }}
                  >
                    <div style={{ width: '38px', height: '38px', borderRadius: '50%', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.2rem', backgroundColor: 'var(--pink-soft)' }}>
                      ＋
                    </div>
                    <span style={{ fontSize: '0.75rem', fontWeight: 700, color: 'var(--text-light)' }}>推しを追加する</span>
                  </Link>
                )
              }
              return (
                <div key={`oshi-empty-${i}`} style={{ flex: 1, borderRadius: '16px', backgroundColor: 'var(--pink-soft)', opacity: 0.35, minHeight: 0 }} />
              )
            }
            const spend = expenses.filter((e) => e.oshi_id === oshi.id).reduce((s, e) => s + e.amount, 0)
            const budget = budgets.find((b) => b.oshi_id === oshi.id)?.amount ?? 0
            const percentage = budget > 0 ? Math.min((spend / budget) * 100, 100) : 0
            const isOver = percentage >= 90
            const oshiColor = oshi.color || 'var(--pink-vivid)'
            return (
              <Link
                key={oshi.id}
                href={`/oshi/${oshi.id}`}
                style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '12px', backgroundColor: 'white', borderRadius: '16px', padding: '0 14px', boxShadow: 'var(--card-shadow)', textDecoration: 'none', minHeight: 0, position: 'relative' }}
              >
                <div style={{ width: '38px', height: '38px', borderRadius: '50%', flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.15rem', background: `linear-gradient(135deg, ${oshiColor}55, ${oshiColor})`, boxShadow: '0 2px 8px rgba(0,0,0,0.10)' }}>
                  {oshi.icon_emoji}
                </div>
                <div style={{ flex: 1, minWidth: 0, paddingRight: '14px' }}>
                  <div style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-dark)', marginBottom: '5px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {oshi.name}
                  </div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                    <div style={{ flex: 1, height: '4px', borderRadius: '99px', backgroundColor: 'var(--pink-soft)', overflow: 'hidden' }}>
                      <div style={{ height: '100%', borderRadius: '99px', width: `${percentage}%`, background: isOver ? '#ef4444' : `linear-gradient(90deg, ${oshiColor}, ${oshiColor}88)`, transition: 'width 0.4s ease' }} />
                    </div>
                    <span style={{ fontSize: '0.55rem', color: 'var(--text-light)', whiteSpace: 'nowrap' }}>
                      {spend.toLocaleString('ja-JP')} / {budget > 0 ? `${budget.toLocaleString('ja-JP')}円` : '予算未設定'}
                    </span>
                  </div>
                </div>
                <span style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-dark)', flexShrink: 0, marginRight: '10px' }}>
                  ¥{spend.toLocaleString('ja-JP')}
                </span>
                <span style={{ position: 'absolute', right: '12px', fontSize: '1.1rem', color: 'var(--text-light)', fontWeight: 300, lineHeight: 1 }}>›</span>
              </Link>
            )
          })}
        </div>


        {/* セクション：最近の記録 */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '5px', flexShrink: 0, marginBottom: '8px' }}>
          <span style={{ fontSize: '0.67rem', fontWeight: 700, color: 'var(--text-mid)', letterSpacing: '0.1em' }}>🕐 最近の記録</span>
        </div>

        <div style={{ flex: '2.2 1 0', display: 'flex', flexDirection: 'column', gap: '6px', minHeight: 0 }}>
          {Array.from({ length: 3 }).map((_, i) => {
            const expense = recentExpenses[i]
            if (!expense) {
              // 空スロット
              return (
                <div key={`expense-empty-${i}`} style={{ flex: 1, borderRadius: '12px', backgroundColor: 'var(--pink-soft)', opacity: 0.25, minHeight: 0 }} />
              )
            }
            const oshi = oshis.find((o) => o.id === expense.oshi_id)
            const d = new Date(expense.spent_at)
            const dateStr = `${d.getMonth() + 1}/${d.getDate()}`
            return (
              <div key={expense.id} style={{ flex: 1, display: 'flex', alignItems: 'center', gap: '9px', backgroundColor: 'white', borderRadius: '12px', padding: '0 13px', boxShadow: '0 1px 6px rgba(255,61,135,0.06)', minHeight: 0 }}>
                <div style={{ width: '8px', height: '8px', borderRadius: '50%', flexShrink: 0, backgroundColor: oshi?.color || 'var(--pink-vivid)' }} />
                <div style={{ flex: 1, minWidth: 0, display: 'flex', alignItems: 'baseline', gap: '6px' }}>
                  <span style={{ fontSize: '0.74rem', fontWeight: 700, color: 'var(--text-dark)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {expense.title}
                  </span>
                  <span style={{ fontSize: '0.58rem', color: 'var(--text-light)', whiteSpace: 'nowrap', flexShrink: 0 }}>
                    {oshi?.name ?? '—'} · {dateStr}
                  </span>
                </div>
                <span style={{ fontSize: '0.78rem', fontWeight: 700, color: 'var(--text-dark)', flexShrink: 0 }}>
                  ¥{expense.amount.toLocaleString('ja-JP')}
                </span>
              </div>
            )
          })}
        </div>
      </main>

      {/* ── フッター ── */}
      <footer style={{ flexShrink: 0, height: '68px', display: 'flex', alignItems: 'center', padding: '0 40px 10px', backgroundColor: 'white', borderTop: '1px solid var(--pink-soft)', boxShadow: '0 -6px 24px rgba(255,61,135,0.07)' }}>
        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '3px', flex: 1 }}>
          <span style={{ fontSize: '1.2rem' }}>🏠</span>
          <span style={{ fontSize: '0.55rem', fontWeight: 700, color: 'var(--pink-vivid)' }}>ホーム</span>
        </div>

        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Link
            href="/add"
            aria-label="記録を追加"
            style={{ width: '50px', height: '50px', borderRadius: '50%', background: 'linear-gradient(135deg, var(--pink-vivid), #FF8FB8)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.45rem', color: 'white', textDecoration: 'none', boxShadow: '0 5px 18px rgba(255,61,135,0.45)', marginTop: '-22px', border: '3px solid var(--cream)', flexShrink: 0 }}
          >
            ＋
          </Link>
        </div>

        <Link href="/oshi" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '3px', textDecoration: 'none', flex: 1 }}>
          <span style={{ fontSize: '1.2rem' }}>💝</span>
          <span style={{ fontSize: '0.55rem', fontWeight: 700, color: 'var(--text-light)' }}>推し</span>
        </Link>
      </footer>

      {/* ── ハンバーガーメニュー ── */}
      {menuOpen && (
        <>
          <div onClick={() => setMenuOpen(false)} style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(45,27,37,0.4)', zIndex: 40 }} />
          <div style={{ position: 'fixed', bottom: 0, left: 0, right: 0, backgroundColor: 'white', borderRadius: '24px 24px 0 0', padding: '16px 0 32px', zIndex: 50, boxShadow: '0 -4px 24px rgba(255,61,135,0.12)' }}>
            <div style={{ width: '36px', height: '4px', borderRadius: '999px', backgroundColor: 'var(--pink-soft)', margin: '0 auto 20px' }} />
            <div style={{ padding: '0 24px' }}>
              <p style={{ fontSize: '0.62rem', fontWeight: 700, color: 'var(--text-light)', letterSpacing: '0.1em', margin: '0 0 12px' }}>メニュー</p>
              <Link href="/oshi/new" onClick={() => setMenuOpen(false)} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '14px 0', borderBottom: '1px solid var(--pink-soft)', textDecoration: 'none', color: 'var(--text-dark)', fontSize: '15px', fontWeight: 500 }}>
                <span style={{ fontSize: '20px' }}>💝</span>推しを追加する
              </Link>
              <Link href="/upgrade" onClick={() => setMenuOpen(false)} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '14px 0', borderBottom: '1px solid var(--pink-soft)', textDecoration: 'none', color: 'var(--text-dark)', fontSize: '15px', fontWeight: 500 }}>
                <span style={{ fontSize: '20px' }}>✨</span>プレミアムにアップグレード
              </Link>
              <button onClick={handleLogout} style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '14px 0', width: '100%', background: 'none', border: 'none', cursor: 'pointer', color: 'var(--text-mid)', fontSize: '15px', fontWeight: 500, fontFamily: font, textAlign: 'left' }}>
                <span style={{ fontSize: '20px' }}>🚪</span>ログアウト
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  )
}
