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

export default function OshiDetailClient({
  oshi,
  expenses,
  budget,
  currentYear,
  currentMonth,
}: Props) {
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
    <div
      style={{
        height: '100svh',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: '#FFF8F9',
        fontFamily: font,
      }}
    >
      {/* ── ヘッダー ── */}
      <header
        style={{
          flexShrink: 0,
          height: '60px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 20px',
          backgroundColor: 'white',
          borderBottom: '1px solid #FFF0F5',
        }}
      >
        <button
          onClick={() => router.push('/')}
          style={{
            height: '34px',
            padding: '0 14px',
            borderRadius: '999px',
            backgroundColor: '#FFE4EF',
            border: 'none',
            cursor: 'pointer',
            fontSize: '13px',
            fontWeight: 600,
            color: '#FF3D87',
            fontFamily: font,
            display: 'flex',
            alignItems: 'center',
            gap: '4px',
          }}
        >
          ← 戻る
        </button>

        <h1
          style={{
            fontFamily: 'var(--font-playfair)',
            fontStyle: 'italic',
            fontSize: '24px',
            color: '#FF3D87',
            margin: 0,
            lineHeight: 1,
          }}
        >
          oshilog
        </h1>

        <button
          aria-label="通知"
          style={{
            width: '40px',
            height: '40px',
            borderRadius: '50%',
            backgroundColor: '#FFE4EF',
            border: 'none',
            cursor: 'pointer',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '18px',
            padding: 0,
          }}
        >
          🔔
        </button>
      </header>

      {/* ── ヒーローエリア（固定） ── */}
      <div
        style={{
          flexShrink: 0,
          background: `linear-gradient(160deg, ${color} 0%, ${lightColor} 100%)`,
          padding: '20px 24px 22px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: '4px',
          position: 'relative',
          overflow: 'hidden',
        }}
      >
        {/* 背景装飾 */}
        <span
          style={{
            position: 'absolute',
            right: '-20px',
            bottom: '-20px',
            fontSize: '120px',
            opacity: 0.1,
            pointerEvents: 'none',
            userSelect: 'none',
            lineHeight: 1,
          }}
        >
          {oshi.icon_emoji}
        </span>

        {/* 絵文字 + 推し名 */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', alignSelf: 'flex-start' }}>
          <div
            style={{
              width: '56px',
              height: '56px',
              borderRadius: '50%',
              backgroundColor: 'rgba(255,255,255,0.25)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '30px',
              flexShrink: 0,
            }}
          >
            {oshi.icon_emoji}
          </div>
          <div>
            <p
              style={{
                margin: 0,
                fontSize: '11px',
                color: 'rgba(255,255,255,0.80)',
                fontWeight: 500,
              }}
            >
              {currentYear}年{currentMonth}月の合計
            </p>
            <p
              style={{
                margin: 0,
                fontSize: '20px',
                fontWeight: 700,
                color: 'white',
                letterSpacing: '0.01em',
              }}
            >
              {oshi.name}
            </p>
          </div>
        </div>

        {/* 合計金額 */}
        <p
          style={{
            margin: '8px 0 0',
            fontSize: '40px',
            fontWeight: 700,
            color: 'white',
            letterSpacing: '-1.5px',
            lineHeight: 1,
            alignSelf: 'flex-start',
          }}
        >
          ¥{monthTotal.toLocaleString('ja-JP')}
        </p>

        {/* 予算進捗バー */}
        {budgetAmount > 0 ? (
          <div style={{ width: '100%', marginTop: '12px' }}>
            <div
              style={{
                height: '7px',
                borderRadius: '999px',
                backgroundColor: 'rgba(255,255,255,0.30)',
                overflow: 'hidden',
              }}
            >
              <div
                style={{
                  height: '100%',
                  borderRadius: '999px',
                  width: `${percentage}%`,
                  backgroundColor: 'white',
                  transition: 'width 0.4s ease',
                }}
              />
            </div>
            <p
              style={{
                margin: '5px 0 0',
                fontSize: '11px',
                color: 'rgba(255,255,255,0.85)',
              }}
            >
              予算 ¥{budgetAmount.toLocaleString('ja-JP')} まで
              {remaining !== null && remaining >= 0
                ? ` 残り ¥${remaining.toLocaleString('ja-JP')}`
                : ' オーバー 💸'}
            </p>
          </div>
        ) : (
          <p style={{ margin: '10px 0 0', fontSize: '11px', color: 'rgba(255,255,255,0.65)', alignSelf: 'flex-start' }}>
            予算未設定
          </p>
        )}
      </div>

      {/* ── スクロールエリア ── */}
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '16px',
          display: 'flex',
          flexDirection: 'column',
          gap: '12px',
          WebkitOverflowScrolling: 'touch',
        } as React.CSSProperties}
      >
        {/* カテゴリ内訳カード */}
        <div
          style={{
            backgroundColor: 'white',
            borderRadius: '16px',
            padding: '16px',
            boxShadow: '0 2px 12px rgba(0,0,0,0.06)',
          }}
        >
          <p style={{ margin: '0 0 12px', fontSize: '13px', fontWeight: 700, color: '#444' }}>
            カテゴリ内訳
          </p>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
            {categoryStats.map((cat) => (
              <div key={cat.value} style={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
                <span style={{ fontSize: '16px', width: '20px', flexShrink: 0 }}>{cat.emoji}</span>
                <span
                  style={{
                    fontSize: '12px',
                    color: '#666',
                    width: '52px',
                    flexShrink: 0,
                  }}
                >
                  {cat.label}
                </span>
                <div
                  style={{
                    flex: 1,
                    height: '6px',
                    borderRadius: '999px',
                    backgroundColor: '#f3f3f3',
                    overflow: 'hidden',
                  }}
                >
                  <div
                    style={{
                      height: '100%',
                      borderRadius: '999px',
                      width: cat.amount > 0 ? `${(cat.amount / maxCatAmount) * 100}%` : '0%',
                      backgroundColor: color,
                      transition: 'width 0.4s ease',
                    }}
                  />
                </div>
                <span
                  style={{
                    fontSize: '12px',
                    fontWeight: cat.amount > 0 ? 700 : 400,
                    color: cat.amount > 0 ? '#333' : '#ccc',
                    width: '62px',
                    textAlign: 'right',
                    flexShrink: 0,
                  }}
                >
                  ¥{cat.amount.toLocaleString('ja-JP')}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* 支出履歴 */}
        <div>
          <p style={{ margin: '0 4px 8px', fontSize: '13px', fontWeight: 700, color: '#444' }}>
            支出履歴
          </p>

          {expenses.length === 0 ? (
            <div
              style={{
                backgroundColor: 'white',
                borderRadius: '16px',
                padding: '36px 24px',
                textAlign: 'center',
                boxShadow: '0 2px 12px rgba(0,0,0,0.06)',
              }}
            >
              <p style={{ fontSize: '36px', margin: '0 0 10px' }}>🌸</p>
              <p style={{ fontSize: '13px', color: '#aaa', margin: 0, lineHeight: 1.7 }}>
                まだ記録がないよ🌸
                <br />
                支出を記録してみよう！
              </p>
            </div>
          ) : (
            <div
              style={{
                backgroundColor: 'white',
                borderRadius: '16px',
                boxShadow: '0 2px 12px rgba(0,0,0,0.06)',
                overflow: 'hidden',
              }}
            >
              {expenses.map((expense, idx) => {
                const d = new Date(expense.spent_at)
                const dateStr = `${d.getMonth() + 1}月${d.getDate()}日`
                const cat = CAT_MAP[expense.category]
                const isLast = idx === expenses.length - 1

                return (
                  <div
                    key={expense.id}
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      gap: '10px',
                      padding: '12px 14px',
                      borderBottom: isLast ? 'none' : '1px solid #FFF5F7',
                    }}
                  >
                    {/* 日付 */}
                    <div
                      style={{
                        flexShrink: 0,
                        width: '42px',
                        textAlign: 'center',
                      }}
                    >
                      <p style={{ margin: 0, fontSize: '10px', color: '#aaa', lineHeight: 1.3 }}>
                        {dateStr.replace('月', '/').replace('日', '')}
                      </p>
                    </div>

                    {/* カテゴリアイコン */}
                    <div
                      style={{
                        width: '34px',
                        height: '34px',
                        borderRadius: '50%',
                        backgroundColor: `${color}20`,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '16px',
                        flexShrink: 0,
                      }}
                    >
                      {cat?.emoji ?? '✨'}
                    </div>

                    {/* タイトル・メモ */}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <p
                        style={{
                          margin: 0,
                          fontSize: '13px',
                          fontWeight: 600,
                          color: '#333',
                          overflow: 'hidden',
                          textOverflow: 'ellipsis',
                          whiteSpace: 'nowrap',
                        }}
                      >
                        {expense.title}
                      </p>
                      {expense.memo && (
                        <p
                          style={{
                            margin: '1px 0 0',
                            fontSize: '11px',
                            color: '#aaa',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {expense.memo}
                        </p>
                      )}
                    </div>

                    {/* 金額 */}
                    <span
                      style={{
                        flexShrink: 0,
                        fontSize: '14px',
                        fontWeight: 700,
                        color: '#FF3D87',
                      }}
                    >
                      ¥{expense.amount.toLocaleString('ja-JP')}
                    </span>
                  </div>
                )
              })}
            </div>
          )}
        </div>

        {/* フッターとの間隔 */}
        <div style={{ height: '4px' }} />
      </div>

      {/* ── フッター ── */}
      <footer
        style={{
          flexShrink: 0,
          height: '72px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-around',
          padding: '0 32px',
          backgroundColor: 'white',
          borderTop: '1px solid #FFF0F5',
        }}
      >
        <Link
          href="/"
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '2px',
            textDecoration: 'none',
          }}
        >
          <span style={{ fontSize: '22px' }}>🏠</span>
          <span style={{ fontSize: '10px', fontWeight: 500, color: '#bbb' }}>ホーム</span>
        </Link>

        <Link
          href="/add"
          aria-label="記録を追加"
          style={{
            width: '56px',
            height: '56px',
            borderRadius: '50%',
            background: 'linear-gradient(135deg, #FF3D87, #FF8FB8)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '28px',
            color: 'white',
            textDecoration: 'none',
            boxShadow: '0 6px 20px rgba(255,61,135,0.45)',
            marginTop: '-22px',
            flexShrink: 0,
          }}
        >
          ＋
        </Link>

        <Link
          href="/report"
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '2px',
            textDecoration: 'none',
          }}
        >
          <span style={{ fontSize: '22px' }}>📊</span>
          <span style={{ fontSize: '10px', fontWeight: 500, color: '#bbb' }}>レポート</span>
        </Link>
      </footer>
    </div>
  )
}
