'use client'

import Link from 'next/link'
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

export default function HomeClient({
  oshis,
  expenses,
  budgets,
  monthTotal,
  lastMonthDiff,
  currentYear,
  currentMonth,
}: Props) {
  const displayOshis = oshis.slice(0, 3)
  const recentExpenses = expenses.slice(0, 3)
  const hasOshi = oshis.length > 0

  return (
    <div
      style={{
        height: '100svh',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: '#FFF8F9',
        fontFamily: 'var(--font-zen-maru), "Hiragino Maru Gothic ProN", sans-serif',
      }}
    >
      {/* ── Header ── */}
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
          aria-label="メニュー"
          style={{
            width: '40px',
            height: '40px',
            borderRadius: '50%',
            backgroundColor: '#FFE4EF',
            border: 'none',
            cursor: 'pointer',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            gap: '4px',
            padding: 0,
          }}
        >
          {[0, 1, 2].map((i) => (
            <span
              key={i}
              style={{
                display: 'block',
                width: '16px',
                height: '2px',
                backgroundColor: '#FF3D87',
                borderRadius: '2px',
              }}
            />
          ))}
        </button>

        <h1
          style={{
            fontFamily: 'var(--font-playfair)',
            fontStyle: 'italic',
            fontSize: '26px',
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

      {/* ── Content ── */}
      <main
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          overflow: 'hidden',
          padding: '12px 16px 0',
          gap: '8px',
          minHeight: 0,
        }}
      >
        {/* 月合計バナー */}
        <div
          style={{
            flex: '2.2 1 0',
            borderRadius: '20px',
            background: 'linear-gradient(135deg, #FF3D87 0%, #FF8FB8 60%, #FFB6D0 100%)',
            padding: '0 24px',
            color: 'white',
            position: 'relative',
            overflow: 'hidden',
            boxShadow: '0 6px 24px rgba(255, 61, 135, 0.30)',
            display: 'flex',
            flexDirection: 'column',
            justifyContent: 'center',
            minHeight: 0,
          }}
        >
          <p style={{ fontSize: '11px', opacity: 0.85, margin: 0 }}>
            {currentYear}年{currentMonth}月の推し活合計
          </p>
          <p
            style={{
              fontSize: '38px',
              fontWeight: 700,
              margin: '4px 0 2px',
              letterSpacing: '-1px',
              lineHeight: 1.1,
            }}
          >
            ¥{monthTotal.toLocaleString('ja-JP')}
          </p>
          <p style={{ fontSize: '11px', opacity: 0.9, margin: 0 }}>
            {lastMonthDiff >= 0
              ? `先月より¥${lastMonthDiff.toLocaleString('ja-JP')}少ないよ ✨`
              : `先月より¥${Math.abs(lastMonthDiff).toLocaleString('ja-JP')}多いよ 💸`}
          </p>
          {/* 🌸 decoration */}
          <span
            style={{
              position: 'absolute',
              right: '-8px',
              top: '50%',
              transform: 'translateY(-50%)',
              fontSize: '90px',
              opacity: 0.15,
              lineHeight: 1,
              userSelect: 'none',
              pointerEvents: 'none',
            }}
          >
            🌸
          </span>
        </div>

        {hasOshi ? (
          <>
            {/* セクションタイトル：推し */}
            <h2
              style={{
                flexShrink: 0,
                fontSize: '13px',
                fontWeight: 700,
                color: '#444',
                margin: '2px 4px 0',
              }}
            >
              💝 推しごとの今月
            </h2>

            {/* 推しカードリスト */}
            <div
              style={{
                flex: '3 1 0',
                display: 'flex',
                flexDirection: 'column',
                gap: '8px',
                minHeight: 0,
              }}
            >
              {displayOshis.map((oshi) => {
                const spend = expenses
                  .filter((e) => e.oshi_id === oshi.id)
                  .reduce((s, e) => s + e.amount, 0)
                const budget = budgets.find((b) => b.oshi_id === oshi.id)?.amount ?? 0
                const percentage = budget > 0 ? Math.min((spend / budget) * 100, 100) : 0
                const barColor = percentage >= 90 ? '#ef4444' : oshi.color || '#FF3D87'

                return (
                  <Link
                    key={oshi.id}
                    href={`/oshi/${oshi.id}`}
                    style={{
                      flex: 1,
                      display: 'flex',
                      alignItems: 'center',
                      gap: '12px',
                      backgroundColor: 'white',
                      borderRadius: '16px',
                      padding: '0 14px',
                      boxShadow: '0 2px 12px rgba(0,0,0,0.06)',
                      textDecoration: 'none',
                      minHeight: 0,
                    }}
                  >
                    {/* 絵文字アバター */}
                    <div
                      style={{
                        width: '44px',
                        height: '44px',
                        borderRadius: '50%',
                        flexShrink: 0,
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                        fontSize: '22px',
                        background: `radial-gradient(circle, ${oshi.color || '#FF3D87'}55, ${oshi.color || '#FF3D87'}18)`,
                      }}
                    >
                      {oshi.icon_emoji}
                    </div>

                    {/* 中央：名前・バー */}
                    <div style={{ flex: 1, minWidth: 0 }}>
                      <div
                        style={{
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'baseline',
                          marginBottom: '6px',
                        }}
                      >
                        <span
                          style={{
                            fontSize: '14px',
                            fontWeight: 700,
                            color: '#333',
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {oshi.name}
                        </span>
                        <span
                          style={{ fontSize: '12px', color: '#666', flexShrink: 0, marginLeft: '8px' }}
                        >
                          ¥{spend.toLocaleString('ja-JP')}
                          {budget > 0 && (
                            <span style={{ color: '#bbb' }}>
                              {' '}/ ¥{budget.toLocaleString('ja-JP')}
                            </span>
                          )}
                        </span>
                      </div>
                      <div
                        style={{
                          height: '5px',
                          borderRadius: '999px',
                          backgroundColor: '#f0f0f0',
                          overflow: 'hidden',
                        }}
                      >
                        <div
                          style={{
                            height: '100%',
                            borderRadius: '999px',
                            width: `${percentage}%`,
                            backgroundColor: barColor,
                            transition: 'width 0.4s ease',
                          }}
                        />
                      </div>
                      {budget === 0 && (
                        <p style={{ fontSize: '10px', color: '#ccc', margin: '2px 0 0' }}>
                          予算未設定
                        </p>
                      )}
                    </div>

                    <span style={{ color: '#ddd', fontSize: '20px', flexShrink: 0, lineHeight: 1 }}>
                      ›
                    </span>
                  </Link>
                )
              })}
            </div>

            {/* セクションタイトル：最近の記録 */}
            <h2
              style={{
                flexShrink: 0,
                fontSize: '13px',
                fontWeight: 700,
                color: '#444',
                margin: '2px 4px 0',
              }}
            >
              🕐 最近の記録
            </h2>

            {/* 最近の支出3件 */}
            <div
              style={{
                flex: '2.2 1 0',
                display: 'flex',
                flexDirection: 'column',
                gap: '6px',
                minHeight: 0,
                paddingBottom: '12px',
              }}
            >
              {recentExpenses.length === 0 ? (
                <div
                  style={{
                    flex: 1,
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: 'white',
                    borderRadius: '16px',
                    boxShadow: '0 2px 12px rgba(0,0,0,0.06)',
                  }}
                >
                  <p style={{ fontSize: '13px', color: '#bbb' }}>まだ記録がないよ！</p>
                </div>
              ) : (
                recentExpenses.map((expense) => {
                  const oshi = oshis.find((o) => o.id === expense.oshi_id)
                  const d = new Date(expense.spent_at)
                  const dateStr = `${d.getMonth() + 1}/${d.getDate()}`

                  return (
                    <div
                      key={expense.id}
                      style={{
                        flex: 1,
                        display: 'flex',
                        alignItems: 'center',
                        gap: '12px',
                        backgroundColor: 'white',
                        borderRadius: '16px',
                        padding: '0 14px',
                        boxShadow: '0 2px 12px rgba(0,0,0,0.06)',
                        minHeight: 0,
                      }}
                    >
                      <div
                        style={{
                          width: '10px',
                          height: '10px',
                          borderRadius: '50%',
                          flexShrink: 0,
                          backgroundColor: oshi?.color || '#FF3D87',
                        }}
                      />
                      <div style={{ flex: 1, minWidth: 0 }}>
                        <p
                          style={{
                            fontSize: '13px',
                            fontWeight: 500,
                            color: '#333',
                            margin: 0,
                            overflow: 'hidden',
                            textOverflow: 'ellipsis',
                            whiteSpace: 'nowrap',
                          }}
                        >
                          {expense.title}
                        </p>
                        <p style={{ fontSize: '11px', color: '#aaa', margin: '1px 0 0' }}>
                          {oshi?.name ?? '—'} · {dateStr}
                        </p>
                      </div>
                      <span
                        style={{ fontSize: '13px', fontWeight: 700, color: '#FF3D87', flexShrink: 0 }}
                      >
                        ¥{expense.amount.toLocaleString('ja-JP')}
                      </span>
                    </div>
                  )
                })
              )}
            </div>
          </>
        ) : (
          /* ── 空状態 ── */
          <div
            style={{
              flex: 1,
              display: 'flex',
              flexDirection: 'column',
              alignItems: 'center',
              justifyContent: 'center',
              paddingBottom: '12px',
              minHeight: 0,
            }}
          >
            <div
              style={{
                backgroundColor: 'white',
                borderRadius: '24px',
                padding: '40px 32px',
                textAlign: 'center',
                boxShadow: '0 4px 24px rgba(255, 61, 135, 0.10)',
                width: '100%',
                maxWidth: '320px',
              }}
            >
              <p style={{ fontSize: '52px', margin: '0 0 16px', lineHeight: 1 }}>🌸</p>
              <p
                style={{
                  fontSize: '14px',
                  color: '#999',
                  margin: '0 0 28px',
                  lineHeight: 1.7,
                }}
              >
                まだ推しが登録されていないよ🌸
                <br />
                追加してみよう！
              </p>
              <Link
                href="/oshi/new"
                style={{
                  display: 'inline-block',
                  padding: '13px 32px',
                  borderRadius: '999px',
                  background: 'linear-gradient(135deg, #FF3D87, #FF8FB8)',
                  color: 'white',
                  fontSize: '14px',
                  fontWeight: 700,
                  textDecoration: 'none',
                  boxShadow: '0 4px 16px rgba(255, 61, 135, 0.35)',
                }}
              >
                推しを追加する
              </Link>
            </div>
          </div>
        )}
      </main>

      {/* ── Footer ── */}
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
        {/* ホーム（アクティブ） */}
        <button
          style={{
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            gap: '2px',
            background: 'none',
            border: 'none',
            cursor: 'pointer',
            padding: 0,
          }}
        >
          <span style={{ fontSize: '22px' }}>🏠</span>
          <span style={{ fontSize: '10px', fontWeight: 700, color: '#FF3D87' }}>ホーム</span>
        </button>

        {/* FAB */}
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
            boxShadow: '0 6px 20px rgba(255, 61, 135, 0.45)',
            marginTop: '-22px',
            flexShrink: 0,
          }}
        >
          ＋
        </Link>

        {/* レポート */}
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
