'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import type { Oshi, Expense, Budget } from '@/types'

type Category = 'goods' | 'ticket' | 'streaming' | 'photobook' | 'other'

const CATEGORIES: { value: Category; label: string; emoji: string }[] = [
  { value: 'goods', label: 'グッズ', emoji: '🧸' },
  { value: 'ticket', label: 'チケット', emoji: '🎫' },
  { value: 'streaming', label: '配信', emoji: '📺' },
  { value: 'photobook', label: '写真集', emoji: '📸' },
  { value: 'other', label: 'その他', emoji: '✨' },
]

const CAT_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.value, c]))

type Props = {
  oshi: Oshi
  expenses: Expense[]
  budget: Budget | null
  currentYear: number
  currentMonth: number
}

function lightenHex(hex: string, amount: number): string {
  const h = hex.replace('#', '')
  if (h.length !== 6) return hex
  const r = parseInt(h.slice(0, 2), 16)
  const g = parseInt(h.slice(2, 4), 16)
  const b = parseInt(h.slice(4, 6), 16)
  return [r, g, b]
    .map((c) => Math.round(c + (255 - c) * amount).toString(16).padStart(2, '0'))
    .join('')
    .replace(/^/, '#')
}

const font = 'var(--font-zen-maru), "Hiragino Maru Gothic ProN", sans-serif'

export default function OshiDetailClient({ oshi, expenses, budget, currentYear, currentMonth }: Props) {
  const router = useRouter()
  const color = oshi.color || '#FF3D87'
  const lightColor = lightenHex(color, 0.35)

  const monthTotal = expenses.reduce((s, e) => s + e.amount, 0)
  const budgetAmount = budget?.amount ?? 0
  const percentage = budgetAmount > 0 ? Math.min((monthTotal / budgetAmount) * 100, 100) : 0
  const remaining = budgetAmount > 0 ? budgetAmount - monthTotal : null

  const categoryStats = CATEGORIES.map((cat) => ({
    ...cat,
    amount: expenses.filter((e) => e.category === cat.value).reduce((s, e) => s + e.amount, 0),
  }))
  const maxCatAmount = Math.max(...categoryStats.map((c) => c.amount), 1)

  return (
    <div style={{ height: '100svh', display: 'flex', flexDirection: 'column', backgroundColor: 'var(--cream)', fontFamily: font }}>

      {/* ── ヘッダー ── */}
      <header style={{ flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 20px 8px', backgroundColor: 'white' }}>
        <button
          onClick={() => router.push('/')}
          style={{ width: '34px', height: '34px', borderRadius: '50%', backgroundColor: 'var(--pink-soft)', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-mid)', fontFamily: font }}
        >
          ←
        </button>
        <span style={{ fontFamily: 'var(--font-playfair)', fontStyle: 'italic', fontSize: '1.25rem', color: 'var(--pink-vivid)', letterSpacing: '-0.01em' }}>
          oshilog
        </span>
        <button aria-label="通知" style={{ width: '34px', height: '34px', borderRadius: '50%', backgroundColor: 'var(--pink-soft)', border: 'none', cursor: 'pointer', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1rem', padding: 0 }}>
          🔔
        </button>
      </header>

      {/* ── ヒーローエリア（固定） ── */}
      <div
        style={{
          flexShrink: 0,
          margin: '0 16px 14px',
          borderRadius: '22px',
          background: `linear-gradient(135deg, ${color}, ${lightColor})`,
          padding: '20px',
          color: 'white',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* 背景装飾 */}
        <span style={{ position: 'absolute', right: '-16px', top: '-16px', width: '100px', height: '100px', background: 'rgba(255,255,255,0.10)', borderRadius: '50%', display: 'block' }} />

        <span style={{ fontSize: '2.2rem', display: 'block', marginBottom: '6px' }}>{oshi.icon_emoji}</span>
        <div style={{ fontSize: '1.2rem', fontWeight: 700, marginBottom: '2px' }}>{oshi.name}</div>
        <div style={{ fontSize: '0.62rem', opacity: 0.8, letterSpacing: '0.05em', marginBottom: '3px' }}>
          {currentYear}年{currentMonth}月の合計
        </div>
        <div style={{ fontSize: '1.8rem', fontWeight: 700, marginBottom: '8px', letterSpacing: '-0.02em' }}>
          ¥{monthTotal.toLocaleString('ja-JP')}
        </div>

        {budgetAmount > 0 ? (
          <>
            <div style={{ height: '6px', backgroundColor: 'rgba(255,255,255,0.25)', borderRadius: '99px', overflow: 'hidden', marginBottom: '4px' }}>
              <div style={{ height: '100%', borderRadius: '99px', width: `${percentage}%`, backgroundColor: 'white', transition: 'width 0.4s ease' }} />
            </div>
            <div style={{ fontSize: '0.6rem', opacity: 0.78 }}>
              予算 ¥{budgetAmount.toLocaleString('ja-JP')} まで
              {remaining !== null && remaining >= 0
                ? ` 残り ¥${remaining.toLocaleString('ja-JP')}`
                : ' オーバー 💸'}
            </div>
          </>
        ) : (
          <div style={{ fontSize: '0.6rem', opacity: 0.65 }}>予算未設定</div>
        )}
      </div>

      {/* ── スクロールエリア ── */}
      <div style={{ flex: 1, overflowY: 'auto', WebkitOverflowScrolling: 'touch' } as React.CSSProperties}>

        {/* カテゴリ内訳 */}
        <div style={{ padding: '0 16px', marginBottom: '8px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
            <span style={{ fontSize: '0.67rem', fontWeight: 700, color: 'var(--text-mid)', letterSpacing: '0.1em' }}>📊 カテゴリ内訳</span>
          </div>
        </div>
        <div style={{ margin: '0 16px 12px', backgroundColor: 'white', borderRadius: '16px', padding: '14px 16px', boxShadow: 'var(--card-shadow)' }}>
          {categoryStats.filter((c) => c.amount > 0).length === 0 ? (
            <p style={{ fontSize: '0.74rem', color: 'var(--text-light)', margin: 0, textAlign: 'center', padding: '8px 0' }}>まだ記録がないよ</p>
          ) : (
            categoryStats.filter((c) => c.amount > 0).map((cat) => (
              <div key={cat.value} style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '10px' }}>
                <span style={{ fontSize: '0.9rem', width: '16px', textAlign: 'center', flexShrink: 0 }}>{cat.emoji}</span>
                <span style={{ fontSize: '0.7rem', color: 'var(--text-mid)', fontWeight: 700, flex: 1 }}>{cat.label}</span>
                <div style={{ width: '68px', height: '4px', backgroundColor: 'var(--pink-soft)', borderRadius: '99px', overflow: 'hidden', flexShrink: 0 }}>
                  <div style={{ height: '100%', borderRadius: '99px', width: `${(cat.amount / maxCatAmount) * 100}%`, background: `linear-gradient(90deg, ${color}, ${lightColor})`, transition: 'width 0.4s ease' }} />
                </div>
                <span style={{ fontSize: '0.7rem', fontWeight: 700, color: 'var(--text-dark)', width: '50px', textAlign: 'right', flexShrink: 0 }}>
                  ¥{cat.amount.toLocaleString('ja-JP')}
                </span>
              </div>
            ))
          )}
        </div>

        {/* 支出履歴 */}
        <div style={{ padding: '0 16px', marginBottom: '8px', marginTop: '12px' }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '5px' }}>
            <span style={{ fontSize: '0.67rem', fontWeight: 700, color: 'var(--text-mid)', letterSpacing: '0.1em' }}>📝 支出履歴</span>
          </div>
        </div>

        {expenses.length === 0 ? (
          <div style={{ margin: '0 16px 6px', backgroundColor: 'white', borderRadius: '12px', padding: '36px 24px', textAlign: 'center', boxShadow: '0 2px 8px rgba(255,61,135,0.06)' }}>
            <p style={{ fontSize: '36px', margin: '0 0 10px' }}>🌸</p>
            <p style={{ fontSize: '13px', color: 'var(--text-light)', margin: 0, lineHeight: 1.7 }}>
              まだ記録がないよ🌸<br />支出を記録してみよう！
            </p>
          </div>
        ) : (
          expenses.map((expense) => {
            const d = new Date(expense.spent_at)
            const dateStr = `${d.getMonth() + 1}/${d.getDate()}`
            const cat = CAT_MAP[expense.category]

            return (
              <div key={expense.id} style={{ margin: '0 16px 6px', backgroundColor: 'white', borderRadius: '12px', padding: '11px 13px', display: 'flex', alignItems: 'center', gap: '9px', boxShadow: '0 2px 8px rgba(255,61,135,0.06)' }}>
                <div style={{ fontSize: '0.58rem', color: 'var(--text-light)', fontWeight: 700, width: '26px', textAlign: 'center', flexShrink: 0 }}>
                  {dateStr}
                </div>
                <div style={{ width: '28px', height: '28px', borderRadius: '8px', backgroundColor: 'var(--pink-soft)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '0.8rem', flexShrink: 0 }}>
                  {cat?.emoji ?? '✨'}
                </div>
                <div style={{ flex: 1, minWidth: 0 }}>
                  <div style={{ fontSize: '0.73rem', fontWeight: 700, color: 'var(--text-dark)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {expense.title}
                  </div>
                  {expense.memo && (
                    <div style={{ fontSize: '0.58rem', color: 'var(--text-light)', marginTop: '1px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                      {expense.memo}
                    </div>
                  )}
                </div>
                <div style={{ fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-dark)', flexShrink: 0 }}>
                  ¥{expense.amount.toLocaleString('ja-JP')}
                </div>
              </div>
            )
          })
        )}

        <div style={{ height: '12px' }} />
      </div>

      {/* ── フッター ── */}
      <footer style={{ flexShrink: 0, height: '68px', display: 'flex', alignItems: 'center', justifyContent: 'space-around', padding: '0 40px 10px', backgroundColor: 'white', borderTop: '1px solid var(--pink-soft)', boxShadow: '0 -6px 24px rgba(255,61,135,0.07)' }}>
        <Link href="/" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '3px', textDecoration: 'none', flex: 1 }}>
          <span style={{ fontSize: '1.2rem' }}>🏠</span>
          <span style={{ fontSize: '0.55rem', fontWeight: 700, color: 'var(--pink-vivid)' }}>ホーム</span>
        </Link>

        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Link href="/add" aria-label="記録を追加" style={{ width: '50px', height: '50px', borderRadius: '50%', background: 'linear-gradient(135deg, var(--pink-vivid), #FF8FB8)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.45rem', color: 'white', textDecoration: 'none', boxShadow: '0 5px 18px rgba(255,61,135,0.45)', marginTop: '-22px', border: '3px solid var(--cream)', flexShrink: 0 }}>
            ＋
          </Link>
        </div>

        <Link href="/report" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '3px', textDecoration: 'none', flex: 1 }}>
          <span style={{ fontSize: '1.2rem' }}>📊</span>
          <span style={{ fontSize: '0.55rem', fontWeight: 700, color: 'var(--text-light)' }}>レポート</span>
        </Link>
      </footer>
    </div>
  )
}
