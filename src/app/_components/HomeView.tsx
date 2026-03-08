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

export default function HomeView({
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

  return (
    <div className="h-dvh flex flex-col" style={{ backgroundColor: '#FFF8F9' }}>
      {/* ── Header ── */}
      <header className="flex items-center justify-between px-5 h-14 shrink-0 bg-white/90 backdrop-blur-sm border-b border-pink-50">
        <button
          className="w-9 h-9 flex flex-col gap-[5px] items-center justify-center"
          aria-label="メニュー"
        >
          <span className="w-5 h-[2px] bg-gray-500 rounded-full block" />
          <span className="w-5 h-[2px] bg-gray-500 rounded-full block" />
          <span className="w-5 h-[2px] bg-gray-500 rounded-full block" />
        </button>

        <h1
          className="text-2xl tracking-wide"
          style={{
            fontFamily: 'var(--font-playfair)',
            fontStyle: 'italic',
            color: '#FF3D87',
          }}
        >
          oshilog
        </h1>

        <button
          className="w-9 h-9 flex items-center justify-center text-lg"
          aria-label="通知"
        >
          🔔
        </button>
      </header>

      {/* ── Main ── */}
      <main className="flex-1 min-h-0 flex flex-col px-4 py-3 gap-4 overflow-y-auto">
        {/* 月合計バナー */}
        <div
          className="shrink-0 rounded-[20px] px-6 py-5 text-white shadow-sm"
          style={{
            background: 'linear-gradient(135deg, #FF3D87 0%, #FF8FB8 60%, #FFB6D0 100%)',
          }}
        >
          <p className="text-xs font-medium opacity-80">
            {currentYear}年{currentMonth}月の推し活合計
          </p>
          <p className="text-4xl font-bold mt-1 tracking-tight">
            ¥{monthTotal.toLocaleString('ja-JP')}
          </p>
          <p className="text-xs mt-2 opacity-90">
            {lastMonthDiff >= 0
              ? `先月より¥${lastMonthDiff.toLocaleString('ja-JP')}少ないよ ✨`
              : `先月より¥${Math.abs(lastMonthDiff).toLocaleString('ja-JP')}多いよ 💸`}
          </p>
        </div>

        {/* 推しごとの今月 */}
        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-bold text-gray-700 px-1">💝 推しごとの今月</h2>

          {displayOshis.length === 0 ? (
            <div className="rounded-2xl bg-white shadow-sm border border-pink-50 px-5 py-6 text-center">
              <p className="text-3xl mb-2">🌟</p>
              <p className="text-sm text-gray-400 mb-3">推しを追加してみよう！</p>
              <Link
                href="/oshi/new"
                className="inline-block text-xs font-semibold px-5 py-2 rounded-full text-white"
                style={{ backgroundColor: '#FF3D87' }}
              >
                ＋ 推しを追加
              </Link>
            </div>
          ) : (
            displayOshis.map((oshi) => {
              const spend = expenses
                .filter((e) => e.oshi_id === oshi.id)
                .reduce((s, e) => s + e.amount, 0)
              const budget = budgets.find((b) => b.oshi_id === oshi.id)?.amount ?? 0
              const percentage = budget > 0 ? Math.min((spend / budget) * 100, 100) : 0
              const barColor = percentage >= 90 ? '#ef4444' : oshi.color || '#FF3D87'

              return (
                <Link key={oshi.id} href={`/oshi/${oshi.id}`}>
                  <div className="rounded-2xl bg-white shadow-sm border border-pink-50 px-4 py-3 flex items-center gap-3 active:opacity-70 transition-opacity">
                    {/* アバター */}
                    <div
                      className="w-11 h-11 rounded-full flex items-center justify-center text-2xl shrink-0"
                      style={{ backgroundColor: (oshi.color || '#FF3D87') + '22' }}
                    >
                      {oshi.icon_emoji}
                    </div>

                    {/* 名前・バー・金額 */}
                    <div className="flex-1 min-w-0">
                      <div className="flex justify-between items-baseline mb-1.5">
                        <span className="text-sm font-bold text-gray-800 truncate">
                          {oshi.name}
                        </span>
                        <span className="text-xs text-gray-500 shrink-0 ml-2">
                          ¥{spend.toLocaleString('ja-JP')}
                          {budget > 0 && (
                            <span className="text-gray-300">
                              {' '}/ ¥{budget.toLocaleString('ja-JP')}
                            </span>
                          )}
                        </span>
                      </div>
                      <div className="h-1.5 rounded-full bg-gray-100 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-300"
                          style={{
                            width: `${budget > 0 ? percentage : 0}%`,
                            backgroundColor: barColor,
                          }}
                        />
                      </div>
                      {budget === 0 && (
                        <p className="text-[10px] text-gray-300 mt-0.5">予算未設定</p>
                      )}
                    </div>

                    <span className="text-gray-300 shrink-0 text-lg leading-none">›</span>
                  </div>
                </Link>
              )
            })
          )}
        </section>

        {/* 最近の記録 */}
        <section className="flex flex-col gap-2">
          <h2 className="text-sm font-bold text-gray-700 px-1">🕐 最近の記録</h2>

          {recentExpenses.length === 0 ? (
            <div className="rounded-2xl bg-white shadow-sm border border-pink-50 px-5 py-6 text-center">
              <p className="text-3xl mb-2">📝</p>
              <p className="text-sm text-gray-400">まだ記録がないよ！</p>
            </div>
          ) : (
            recentExpenses.map((expense) => {
              const oshi = oshis.find((o) => o.id === expense.oshi_id)
              const d = new Date(expense.spent_at)
              const dateStr = `${d.getMonth() + 1}/${d.getDate()}`

              return (
                <div
                  key={expense.id}
                  className="rounded-2xl bg-white shadow-sm border border-pink-50 px-4 py-3 flex items-center gap-3"
                >
                  <div
                    className="w-2.5 h-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: oshi?.color || '#FF3D87' }}
                  />
                  <div className="flex-1 min-w-0">
                    <p className="text-sm font-medium text-gray-800 truncate">{expense.title}</p>
                    <p className="text-xs text-gray-400 mt-0.5">
                      {oshi?.name ?? '—'} · {dateStr}
                    </p>
                  </div>
                  <span className="text-sm font-bold shrink-0" style={{ color: '#FF3D87' }}>
                    ¥{expense.amount.toLocaleString('ja-JP')}
                  </span>
                </div>
              )
            })
          )}
        </section>
      </main>

      {/* ── Footer ── */}
      <footer className="h-20 shrink-0 flex items-center justify-around px-8 bg-white border-t border-pink-50">
        {/* ホーム（アクティブ） */}
        <button className="flex flex-col items-center gap-1">
          <span className="text-xl">🏠</span>
          <span className="text-[10px] font-bold" style={{ color: '#FF3D87' }}>
            ホーム
          </span>
        </button>

        {/* FAB */}
        <Link
          href="/expense/new"
          className="w-14 h-14 rounded-full flex items-center justify-center text-white text-3xl font-light shadow-lg -mt-6 active:opacity-80 transition-opacity"
          style={{ backgroundColor: '#FF3D87' }}
          aria-label="記録を追加"
        >
          ＋
        </Link>

        {/* レポート */}
        <Link href="/report" className="flex flex-col items-center gap-1">
          <span className="text-xl">📊</span>
          <span className="text-[10px] font-medium text-gray-400">レポート</span>
        </Link>
      </footer>
    </div>
  )
}
