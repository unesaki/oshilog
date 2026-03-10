'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Oshi, Expense, Budget } from '@/types'
import {
  sanitizeText,
  validateOshiName,
  validateBudget,
  validateAmount,
  validateExpenseTitle,
  validateMemo,
  validateDate,
} from '@/lib/validate'

type Category = 'goods' | 'ticket' | 'streaming' | 'photobook' | 'other'

const CATEGORIES: { value: Category; label: string; emoji: string }[] = [
  { value: 'goods', label: 'グッズ', emoji: '🧸' },
  { value: 'ticket', label: 'チケット', emoji: '🎫' },
  { value: 'streaming', label: '配信', emoji: '📺' },
  { value: 'photobook', label: '写真集', emoji: '📸' },
  { value: 'other', label: 'その他', emoji: '✨' },
]

const CAT_MAP = Object.fromEntries(CATEGORIES.map((c) => [c.value, c]))
const NUMPAD: string[] = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0', 'ok']
const WEEK_DAYS = ['日', '月', '火', '水', '木', '金', '土']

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

function formatDate(d: string) {
  const [y, m, day] = d.split('-')
  const dateObj = new Date(parseInt(y), parseInt(m) - 1, parseInt(day))
  return `${parseInt(y)}年${parseInt(m)}月${parseInt(day)}日（${WEEK_DAYS[dateObj.getDay()]}）`
}

const font = 'var(--font-zen-maru), "Hiragino Maru Gothic ProN", sans-serif'

type Props = {
  oshi: Oshi
  expenses: Expense[]
  budget: Budget | null
  currentYear: number
  currentMonth: number
}

export default function OshiDetailClient({ oshi, expenses: initialExpenses, budget, currentYear, currentMonth }: Props) {
  const router = useRouter()
  const supabase = createClient()
  const color = oshi.color || '#FF3D87'
  const lightColor = lightenHex(color, 0.35)

  // ── ローカル支出state ──
  const [expenses, setExpenses] = useState(initialExpenses)

  // ── 推し編集state ──
  const [oshiEditOpen, setOshiEditOpen] = useState(false)
  const [editOshiName, setEditOshiName] = useState(oshi.name)
  const [editBudgetStr, setEditBudgetStr] = useState(String(budget?.amount ?? ''))
  const [oshiNameError, setOshiNameError] = useState<string | null>(null)
  const [oshiBudgetError, setOshiBudgetError] = useState<string | null>(null)
  const [oshiSaving, setOshiSaving] = useState(false)
  const [deleteOshiConfirm, setDeleteOshiConfirm] = useState(false)

  // ── 支出アクションstate ──
  const [expenseMenuId, setExpenseMenuId] = useState<string | null>(null)
  const [deleteExpenseId, setDeleteExpenseId] = useState<string | null>(null)
  const [editingExpense, setEditingExpense] = useState<Expense | null>(null)

  // ── 支出編集フォームstate ──
  const [editAmountStr, setEditAmountStr] = useState('0')
  const [editNumpadOpen, setEditNumpadOpen] = useState(false)
  const [editCategory, setEditCategory] = useState<Category>('goods')
  const [editTitle, setEditTitle] = useState('')
  const [editMemo, setEditMemo] = useState('')
  const [editDate, setEditDate] = useState('')
  const [editErrors, setEditErrors] = useState<Record<string, string>>({})
  const [expenseSaving, setExpenseSaving] = useState(false)

  // ── トースト ──
  const [toast, setToast] = useState<{ msg: string; err: boolean } | null>(null)

  function showToast(msg: string, err = false) {
    setToast({ msg, err })
    setTimeout(() => setToast(null), 2500)
  }

  // ── computed ──
  const monthTotal = expenses.reduce((s, e) => s + e.amount, 0)
  const budgetAmount = budget?.amount ?? 0
  const percentage = budgetAmount > 0 ? Math.min((monthTotal / budgetAmount) * 100, 100) : 0
  const remaining = budgetAmount > 0 ? budgetAmount - monthTotal : null

  const categoryStats = CATEGORIES.map((cat) => ({
    ...cat,
    amount: expenses.filter((e) => e.category === cat.value).reduce((s, e) => s + e.amount, 0),
  }))
  const maxCatAmount = Math.max(...categoryStats.map((c) => c.amount), 1)

  const editAmount = parseInt(editAmountStr) || 0

  // ────────────────────────────────────────
  // 推し編集ハンドラ
  // ────────────────────────────────────────
  function openOshiEdit() {
    setEditOshiName(oshi.name)
    setEditBudgetStr(String(budget?.amount ?? ''))
    setOshiNameError(null)
    setOshiBudgetError(null)
    setDeleteOshiConfirm(false)
    setOshiEditOpen(true)
  }

  async function handleSaveOshi() {
    const nErr = validateOshiName(editOshiName)
    const bErr = editBudgetStr ? validateBudget(editBudgetStr) : null
    setOshiNameError(nErr)
    setOshiBudgetError(bErr)
    if (nErr || bErr) return

    setOshiSaving(true)
    try {
      const { error: oshiError } = await supabase
        .from('oshi')
        .update({ name: sanitizeText(editOshiName) })
        .eq('id', oshi.id)
      if (oshiError) throw oshiError

      const yearMonth = `${currentYear}-${String(currentMonth).padStart(2, '0')}`
      const newBudgetAmount = editBudgetStr ? parseInt(editBudgetStr) : 0

      if (newBudgetAmount > 0) {
        if (budget) {
          await supabase.from('budgets').update({ amount: newBudgetAmount }).eq('id', budget.id)
        } else {
          await supabase.from('budgets').insert({
            user_id: oshi.user_id,
            oshi_id: oshi.id,
            amount: newBudgetAmount,
            year_month: yearMonth,
          })
        }
      } else if (budget) {
        await supabase.from('budgets').delete().eq('id', budget.id)
      }

      showToast('保存したよ🌸')
      setOshiEditOpen(false)
      router.refresh()
    } catch (err) {
      console.error('[oshi update error]', err)
      showToast('保存できなかったよ… もう一度試してね', true)
    } finally {
      setOshiSaving(false)
    }
  }

  async function handleDeleteOshi() {
    try {
      const { error } = await supabase.from('oshi').delete().eq('id', oshi.id)
      if (error) throw error
      router.push('/')
    } catch (err) {
      console.error('[oshi delete error]', err)
      showToast('削除できなかったよ… もう一度試してね', true)
    }
  }

  // ────────────────────────────────────────
  // 支出編集ハンドラ
  // ────────────────────────────────────────
  function openEditExpense(expense: Expense) {
    setEditingExpense(expense)
    setEditAmountStr(String(expense.amount))
    setEditCategory(expense.category)
    setEditTitle(expense.title)
    setEditMemo(expense.memo ?? '')
    setEditDate(expense.spent_at)
    setEditErrors({})
    setExpenseMenuId(null)
  }

  function setEditFieldError(field: string, msg: string | null) {
    setEditErrors((prev) => {
      const next = { ...prev }
      if (msg) next[field] = msg
      else delete next[field]
      return next
    })
  }

  function handleEditNumpad(key: string) {
    if (key === 'del') {
      setEditAmountStr((s) => (s.length <= 1 ? '0' : s.slice(0, -1)))
    } else if (key === 'ok') {
      const err = validateAmount(editAmount)
      setEditFieldError('amount', err)
      if (!err) setEditNumpadOpen(false)
    } else {
      setEditAmountStr((s) => {
        const next = s === '0' ? key : s + key
        if (parseInt(next) > 9_999_999) return s
        return next
      })
    }
  }

  async function handleSaveExpense() {
    const amountErr = validateAmount(editAmount)
    const titleErr = validateExpenseTitle(editTitle)
    const memoErr = validateMemo(editMemo)
    const dateErr = validateDate(editDate)
    const newErrors: Record<string, string> = {}
    if (amountErr) newErrors.amount = amountErr
    if (titleErr) newErrors.title = titleErr
    if (memoErr) newErrors.memo = memoErr
    if (dateErr) newErrors.date = dateErr
    setEditErrors(newErrors)
    if (Object.keys(newErrors).length > 0) return
    if (!editingExpense) return

    setExpenseSaving(true)
    try {
      const updates = {
        amount: editAmount,
        category: editCategory,
        title: sanitizeText(editTitle),
        memo: sanitizeText(editMemo) || null,
        spent_at: editDate,
      }
      const { error } = await supabase.from('expenses').update(updates).eq('id', editingExpense.id)
      if (error) throw error

      setExpenses((prev) =>
        prev.map((e) => e.id === editingExpense.id ? { ...e, ...updates } : e)
      )
      showToast('更新したよ🌸')
      setEditingExpense(null)
    } catch (err) {
      console.error('[expense update error]', err)
      showToast('保存できなかったよ… もう一度試してね', true)
    } finally {
      setExpenseSaving(false)
    }
  }

  async function handleDeleteExpense(id: string) {
    try {
      const { error } = await supabase.from('expenses').delete().eq('id', id)
      if (error) throw error
      setExpenses((prev) => prev.filter((e) => e.id !== id))
      setDeleteExpenseId(null)
      setExpenseMenuId(null)
      showToast('削除したよ')
    } catch (err) {
      console.error('[expense delete error]', err)
      showToast('削除できなかったよ… もう一度試してね', true)
    }
  }

  // ────────────────────────────────────────
  // render
  // ────────────────────────────────────────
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
        <button
          onClick={openOshiEdit}
          style={{ height: '34px', padding: '0 14px', borderRadius: '99px', backgroundColor: 'var(--pink-soft)', border: 'none', cursor: 'pointer', fontSize: '0.73rem', fontWeight: 700, color: 'var(--text-mid)', fontFamily: font }}
        >
          編集
        </button>
      </header>

      {/* ── ヒーローエリア ── */}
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
          <span style={{ fontSize: '0.67rem', fontWeight: 700, color: 'var(--text-mid)', letterSpacing: '0.1em' }}>📊 カテゴリ内訳</span>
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
          <span style={{ fontSize: '0.67rem', fontWeight: 700, color: 'var(--text-mid)', letterSpacing: '0.1em' }}>📝 支出履歴</span>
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
              <div
                key={expense.id}
                onClick={() => setExpenseMenuId(expense.id)}
                style={{ margin: '0 16px 6px', backgroundColor: 'white', borderRadius: '12px', padding: '11px 13px', display: 'flex', alignItems: 'center', gap: '9px', boxShadow: '0 2px 8px rgba(255,61,135,0.06)', cursor: 'pointer' }}
              >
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
                <div style={{ fontSize: '1rem', color: 'var(--text-light)', flexShrink: 0, lineHeight: 1 }}>›</div>
              </div>
            )
          })
        )}

        <div style={{ height: '12px' }} />
      </div>

      {/* ── フッター ── */}
      <footer style={{ flexShrink: 0, height: '68px', display: 'flex', alignItems: 'center', padding: '0 40px 10px', backgroundColor: 'white', borderTop: '1px solid var(--pink-soft)', boxShadow: '0 -6px 24px rgba(255,61,135,0.07)' }}>
        <Link href="/" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '3px', textDecoration: 'none', flex: 1 }}>
          <span style={{ fontSize: '1.2rem' }}>🏠</span>
          <span style={{ fontSize: '0.55rem', fontWeight: 700, color: 'var(--text-light)' }}>ホーム</span>
        </Link>

        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
          <Link href="/add" aria-label="記録を追加" style={{ width: '50px', height: '50px', borderRadius: '50%', background: 'linear-gradient(135deg, var(--pink-vivid), #FF8FB8)', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.45rem', color: 'white', textDecoration: 'none', boxShadow: '0 5px 18px rgba(255,61,135,0.45)', marginTop: '-22px', border: '3px solid var(--cream)', flexShrink: 0 }}>
            ＋
          </Link>
        </div>

        <Link href="/oshi" style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '3px', textDecoration: 'none', flex: 1 }}>
          <span style={{ fontSize: '1.2rem' }}>💝</span>
          <span style={{ fontSize: '0.55rem', fontWeight: 700, color: 'var(--text-light)' }}>推し</span>
        </Link>
      </footer>

      {/* ══════════════════════════════════════
          推し編集シート
      ══════════════════════════════════════ */}
      {oshiEditOpen && (
        <>
          <div onClick={() => setOshiEditOpen(false)} style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(45,27,37,0.45)', zIndex: 40 }} />
          <div style={{ position: 'fixed', bottom: 0, left: 0, right: 0, backgroundColor: 'white', borderRadius: '24px 24px 0 0', padding: '16px 24px 40px', zIndex: 50, boxShadow: '0 -4px 32px rgba(255,61,135,0.14)' }}>
            <div style={{ width: '36px', height: '4px', borderRadius: '999px', backgroundColor: 'var(--pink-soft)', margin: '0 auto 20px' }} />

            {deleteOshiConfirm ? (
              /* ─ 削除確認 ─ */
              <div style={{ textAlign: 'center' }}>
                <p style={{ fontSize: '2rem', margin: '0 0 8px' }}>🗑️</p>
                <p style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-dark)', margin: '0 0 6px' }}>
                  {oshi.name} を削除する
                </p>
                <p style={{ fontSize: '0.72rem', color: 'var(--text-light)', margin: '0 0 24px', lineHeight: 1.6 }}>
                  この推しの支出データもすべて削除されます。<br />この操作は取り消せません。
                </p>
                <button
                  onClick={handleDeleteOshi}
                  style={{ width: '100%', height: '48px', borderRadius: '12px', border: 'none', cursor: 'pointer', backgroundColor: '#ef4444', color: 'white', fontSize: '0.9rem', fontWeight: 700, fontFamily: font, marginBottom: '10px' }}
                >
                  削除する
                </button>
                <button
                  onClick={() => setDeleteOshiConfirm(false)}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.85rem', color: 'var(--text-light)', fontFamily: font, padding: '8px 16px' }}
                >
                  キャンセル
                </button>
              </div>
            ) : (
              /* ─ 編集フォーム ─ */
              <>
                <p style={{ margin: '0 0 20px', fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-dark)' }}>推しの設定</p>

                {/* 名前 */}
                <div style={{ marginBottom: '14px' }}>
                  <p style={{ margin: '0 0 6px', fontSize: '0.62rem', fontWeight: 700, color: 'var(--text-mid)', letterSpacing: '0.08em' }}>推しの名前</p>
                  <input
                    value={editOshiName}
                    onChange={(e) => {
                      const s = sanitizeText(e.target.value)
                      setEditOshiName(s)
                      setOshiNameError(s ? validateOshiName(s) : null)
                    }}
                    maxLength={31}
                    style={{ width: '100%', height: '44px', borderRadius: '12px', border: oshiNameError ? '2px solid #ef4444' : '2px solid var(--pink-soft)', backgroundColor: 'white', padding: '0 14px', fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-dark)', fontFamily: font, outline: 'none', boxSizing: 'border-box' }}
                  />
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '2px 4px 0' }}>
                    {oshiNameError
                      ? <span style={{ fontSize: '0.58rem', color: '#ef4444' }}>{oshiNameError}</span>
                      : <span />}
                    <span style={{ fontSize: '0.58rem', color: editOshiName.length >= 28 ? '#ef4444' : 'var(--text-light)' }}>
                      {editOshiName.length}/30
                    </span>
                  </div>
                </div>

                {/* 予算 */}
                <div style={{ marginBottom: '24px' }}>
                  <p style={{ margin: '0 0 6px', fontSize: '0.62rem', fontWeight: 700, color: 'var(--text-mid)', letterSpacing: '0.08em' }}>今月の予算（任意）</p>
                  <div style={{ position: 'relative' }}>
                    <span style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)', fontSize: '0.85rem', color: '#999', pointerEvents: 'none' }}>¥</span>
                    <input
                      value={editBudgetStr}
                      onChange={(e) => {
                        const digits = e.target.value.replace(/[^\d]/g, '')
                        setEditBudgetStr(digits)
                        setOshiBudgetError(digits ? validateBudget(digits) : null)
                      }}
                      inputMode="numeric"
                      placeholder="20000"
                      style={{ width: '100%', height: '44px', borderRadius: '12px', border: oshiBudgetError ? '2px solid #ef4444' : '2px solid var(--pink-soft)', backgroundColor: 'white', paddingLeft: '30px', paddingRight: '14px', fontSize: '0.85rem', color: 'var(--text-dark)', fontFamily: font, outline: 'none', boxSizing: 'border-box' }}
                    />
                  </div>
                  {oshiBudgetError && (
                    <span style={{ fontSize: '0.58rem', color: '#ef4444', padding: '2px 4px 0', display: 'block' }}>{oshiBudgetError}</span>
                  )}
                </div>

                {/* 保存ボタン */}
                <button
                  onClick={handleSaveOshi}
                  disabled={oshiSaving}
                  style={{ width: '100%', height: '48px', borderRadius: '12px', border: 'none', cursor: oshiSaving ? 'not-allowed' : 'pointer', background: oshiSaving ? 'linear-gradient(135deg, #ffb6d0, #ffd6e7)' : 'linear-gradient(135deg, var(--pink-vivid), #FF8FB8)', color: 'white', fontSize: '0.9rem', fontWeight: 700, fontFamily: font, boxShadow: oshiSaving ? 'none' : '0 4px 16px rgba(255,61,135,0.35)', marginBottom: '12px' }}
                >
                  {oshiSaving ? '保存中…' : '保存する'}
                </button>

                {/* 区切り */}
                <div style={{ height: '1px', backgroundColor: 'var(--pink-soft)', margin: '4px 0 12px' }} />

                {/* 削除ボタン */}
                <button
                  onClick={() => setDeleteOshiConfirm(true)}
                  style={{ width: '100%', height: '44px', borderRadius: '12px', border: '1.5px solid #ef4444', cursor: 'pointer', backgroundColor: 'transparent', color: '#ef4444', fontSize: '0.85rem', fontWeight: 700, fontFamily: font }}
                >
                  この推しを削除する
                </button>
              </>
            )}
          </div>
        </>
      )}

      {/* ══════════════════════════════════════
          支出アクションシート
      ══════════════════════════════════════ */}
      {expenseMenuId && (() => {
        const target = expenses.find((e) => e.id === expenseMenuId)
        if (!target) return null
        return (
          <>
            <div onClick={() => { setExpenseMenuId(null); setDeleteExpenseId(null) }} style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(45,27,37,0.45)', zIndex: 40 }} />
            <div style={{ position: 'fixed', bottom: 0, left: 0, right: 0, backgroundColor: 'white', borderRadius: '24px 24px 0 0', padding: '16px 24px 40px', zIndex: 50, boxShadow: '0 -4px 32px rgba(255,61,135,0.14)' }}>
              <div style={{ width: '36px', height: '4px', borderRadius: '999px', backgroundColor: 'var(--pink-soft)', margin: '0 auto 16px' }} />

              {/* 支出タイトル */}
              <p style={{ margin: '0 0 16px', fontSize: '0.8rem', fontWeight: 700, color: 'var(--text-dark)', textAlign: 'center', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                {target.title}
              </p>

              {deleteExpenseId === expenseMenuId ? (
                /* ─ 削除確認 ─ */
                <>
                  <p style={{ fontSize: '0.75rem', color: 'var(--text-light)', textAlign: 'center', margin: '0 0 16px', lineHeight: 1.6 }}>
                    この支出を削除します。<br />この操作は取り消せません。
                  </p>
                  <button
                    onClick={() => handleDeleteExpense(expenseMenuId)}
                    style={{ width: '100%', height: '48px', borderRadius: '12px', border: 'none', cursor: 'pointer', backgroundColor: '#ef4444', color: 'white', fontSize: '0.9rem', fontWeight: 700, fontFamily: font, marginBottom: '10px' }}
                  >
                    削除する
                  </button>
                  <button
                    onClick={() => setDeleteExpenseId(null)}
                    style={{ width: '100%', height: '44px', borderRadius: '12px', border: 'none', cursor: 'pointer', backgroundColor: 'var(--pink-soft)', color: 'var(--text-mid)', fontSize: '0.85rem', fontWeight: 700, fontFamily: font }}
                  >
                    キャンセル
                  </button>
                </>
              ) : (
                /* ─ 操作選択 ─ */
                <>
                  <button
                    onClick={() => openEditExpense(target)}
                    style={{ width: '100%', height: '52px', borderRadius: '12px', border: 'none', cursor: 'pointer', background: 'linear-gradient(135deg, var(--pink-vivid), #FF8FB8)', color: 'white', fontSize: '0.9rem', fontWeight: 700, fontFamily: font, marginBottom: '10px', boxShadow: '0 4px 16px rgba(255,61,135,0.3)' }}
                  >
                    ✏️ 編集する
                  </button>
                  <button
                    onClick={() => setDeleteExpenseId(expenseMenuId)}
                    style={{ width: '100%', height: '48px', borderRadius: '12px', border: '1.5px solid #ef4444', cursor: 'pointer', backgroundColor: 'transparent', color: '#ef4444', fontSize: '0.9rem', fontWeight: 700, fontFamily: font }}
                  >
                    🗑️ 削除する
                  </button>
                </>
              )}
            </div>
          </>
        )
      })()}

      {/* ══════════════════════════════════════
          支出編集オーバーレイ
      ══════════════════════════════════════ */}
      {editingExpense && (
        <div style={{ position: 'fixed', inset: 0, backgroundColor: 'var(--cream)', zIndex: 60, display: 'flex', flexDirection: 'column', fontFamily: font }}>
          {/* ヘッダー */}
          <header style={{ flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 16px 8px', backgroundColor: 'white' }}>
            <button
              onClick={() => setEditingExpense(null)}
              style={{ height: '34px', padding: '0 12px', borderRadius: '99px', backgroundColor: 'var(--pink-soft)', border: 'none', cursor: 'pointer', fontSize: '0.73rem', fontWeight: 700, color: 'var(--text-mid)', fontFamily: font }}
            >
              ✕ キャンセル
            </button>
            <span style={{ fontFamily: 'var(--font-playfair)', fontStyle: 'italic', fontSize: '1.25rem', color: 'var(--pink-vivid)' }}>oshilog</span>
            <button
              onClick={handleSaveExpense}
              disabled={expenseSaving}
              style={{ height: '34px', padding: '0 14px', borderRadius: '99px', border: 'none', cursor: expenseSaving ? 'not-allowed' : 'pointer', background: expenseSaving ? '#ffb6d0' : 'linear-gradient(135deg, var(--pink-vivid), #FF8FB8)', color: 'white', fontSize: '0.73rem', fontWeight: 700, fontFamily: font }}
            >
              {expenseSaving ? '保存中…' : '保存する'}
            </button>
          </header>

          {/* フォーム */}
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', padding: '4px 20px 20px' }}>
            <p style={{ margin: '0 0 12px', fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-dark)', flexShrink: 0 }}>支出を編集する</p>

            {/* 金額ブロック */}
            <div style={{ flex: 2, display: 'flex', flexDirection: 'column', marginBottom: '16px', minHeight: 0 }}>
              <button
                onClick={() => setEditNumpadOpen(true)}
                style={{ flex: 1, borderRadius: '18px', background: editErrors.amount ? 'linear-gradient(135deg, #ef4444, #ff8888)' : 'linear-gradient(135deg, var(--pink-vivid), #FF8FB8)', border: 'none', cursor: 'pointer', padding: '0 22px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', boxShadow: '0 5px 20px rgba(255,61,135,0.28)', minHeight: 0 }}
              >
                <div>
                  <p style={{ margin: 0, marginBottom: '4px', fontSize: '0.6rem', color: 'rgba(255,255,255,0.8)', letterSpacing: '0.08em' }}>金額</p>
                  <p style={{ margin: 0, fontSize: '2.2rem', fontWeight: 700, color: 'white', letterSpacing: '-0.02em', lineHeight: 1.1 }}>
                    <span style={{ fontSize: '1rem', fontWeight: 400, opacity: 0.7, marginRight: '2px' }}>¥</span>
                    {editAmount.toLocaleString('ja-JP')}
                  </p>
                </div>
                <span style={{ fontSize: '0.6rem', color: 'rgba(255,255,255,0.7)' }}>タップして変更 ›</span>
              </button>
              {editErrors.amount && (
                <span style={{ fontSize: '0.58rem', color: '#ef4444', padding: '2px 4px 0', flexShrink: 0 }}>{editErrors.amount}</span>
              )}
            </div>

            {/* カテゴリ */}
            <div style={{ flex: 1.4, display: 'flex', flexDirection: 'column', justifyContent: 'center', marginBottom: '14px', minHeight: 0 }}>
              <p style={{ margin: '0 0 7px', fontSize: '0.62rem', fontWeight: 700, color: 'var(--text-mid)', letterSpacing: '0.1em', flexShrink: 0 }}>カテゴリ</p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
                {CATEGORIES.map((cat) => {
                  const active = editCategory === cat.value
                  return (
                    <button key={cat.value} onClick={() => setEditCategory(cat.value)} style={{ padding: '7px 13px', borderRadius: '99px', fontSize: '0.68rem', fontWeight: 700, fontFamily: font, backgroundColor: active ? 'var(--pink-vivid)' : 'white', color: active ? 'white' : 'var(--text-mid)', border: `2px solid ${active ? 'var(--pink-vivid)' : 'var(--pink-soft)'}`, cursor: 'pointer', boxShadow: active ? '0 3px 10px rgba(255,61,135,0.3)' : 'none', transition: 'all 0.15s ease' }}>
                      {cat.emoji} {cat.label}
                    </button>
                  )
                })}
              </div>
            </div>

            {/* タイトル・メモ */}
            <div style={{ flex: 2, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '7px', marginBottom: '14px', minHeight: 0 }}>
              <p style={{ margin: 0, fontSize: '0.62rem', fontWeight: 700, color: 'var(--text-mid)', letterSpacing: '0.1em', flexShrink: 0 }}>タイトル・メモ</p>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
                <input
                  placeholder="何を買った？（必須）"
                  value={editTitle}
                  onChange={(e) => {
                    const s = sanitizeText(e.target.value)
                    setEditTitle(s)
                    setEditFieldError('title', validateExpenseTitle(s))
                  }}
                  maxLength={51}
                  style={{ flex: 1, width: '100%', minHeight: '44px', borderRadius: '12px', border: editErrors.title ? '2px solid #ef4444' : '2px solid var(--pink-soft)', backgroundColor: 'white', padding: '0 14px', fontSize: '0.77rem', fontWeight: editTitle ? 700 : 400, color: 'var(--text-dark)', fontFamily: font, outline: 'none', boxSizing: 'border-box' }}
                />
                <div style={{ display: 'flex', justifyContent: 'space-between', padding: '2px 4px 0' }}>
                  {editErrors.title ? <span style={{ fontSize: '0.58rem', color: '#ef4444' }}>{editErrors.title}</span> : <span />}
                  <span style={{ fontSize: '0.58rem', color: editTitle.length >= 45 ? '#ef4444' : 'var(--text-light)' }}>{editTitle.length}/50</span>
                </div>
              </div>
              <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
                <input
                  placeholder="ひとことメモ（任意）"
                  value={editMemo}
                  onChange={(e) => {
                    const s = sanitizeText(e.target.value)
                    setEditMemo(s)
                    setEditFieldError('memo', validateMemo(s))
                  }}
                  maxLength={201}
                  style={{ flex: 1, width: '100%', minHeight: '44px', borderRadius: '12px', border: editErrors.memo ? '2px solid #ef4444' : '2px solid var(--pink-soft)', backgroundColor: 'white', padding: '0 14px', fontSize: '0.77rem', color: 'var(--text-dark)', fontFamily: font, outline: 'none', boxSizing: 'border-box' }}
                />
                {editErrors.memo && <span style={{ fontSize: '0.58rem', color: '#ef4444', padding: '2px 4px 0' }}>{editErrors.memo}</span>}
              </div>
            </div>

            {/* 日付 */}
            <div style={{ flex: 1.2, display: 'flex', flexDirection: 'column', justifyContent: 'center', marginBottom: '14px', minHeight: 0 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '7px', flexShrink: 0 }}>
                <p style={{ margin: 0, fontSize: '0.62rem', fontWeight: 700, color: 'var(--text-mid)', letterSpacing: '0.1em' }}>日付</p>
                {editErrors.date && <span style={{ fontSize: '0.62rem', color: '#ef4444' }}>{editErrors.date}</span>}
              </div>
              <div style={{ flex: 1, borderRadius: '12px', border: editErrors.date ? '2px solid #ef4444' : '2px solid var(--pink-soft)', backgroundColor: 'white', padding: '0 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'relative', overflow: 'hidden', cursor: 'pointer', minHeight: '44px' }}>
                <span style={{ fontSize: '0.77rem', fontWeight: 700, color: 'var(--text-dark)' }}>{formatDate(editDate)}</span>
                <span style={{ fontSize: '0.65rem', color: 'var(--text-light)' }}>変更 ›</span>
                <input type="date" value={editDate} onChange={(e) => { setEditDate(e.target.value); setEditFieldError('date', validateDate(e.target.value)) }} style={{ position: 'absolute', inset: 0, opacity: 0, width: '100%', height: '100%', cursor: 'pointer', border: 'none' }} />
              </div>
            </div>
          </div>

          {/* 数値入力モーダル */}
          {editNumpadOpen && (
            <div onClick={() => setEditNumpadOpen(false)} style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.45)', display: 'flex', alignItems: 'flex-end', zIndex: 70 }}>
              <div onClick={(e) => e.stopPropagation()} style={{ backgroundColor: 'white', borderRadius: '24px 24px 0 0', padding: '20px 20px 36px', width: '100%', fontFamily: font }}>
                <div style={{ textAlign: 'center', marginBottom: '16px' }}>
                  <p style={{ fontSize: '11px', color: 'var(--text-light)', margin: '0 0 4px' }}>金額を入力</p>
                  <p style={{ fontSize: '40px', fontWeight: 700, color: 'var(--text-dark)', margin: 0, letterSpacing: '-1px' }}>
                    ¥{editAmount.toLocaleString('ja-JP')}
                  </p>
                  {editErrors.amount && <p style={{ fontSize: '0.62rem', color: '#ef4444', margin: '4px 0 0' }}>{editErrors.amount}</p>}
                </div>
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
                  {NUMPAD.map((key) => {
                    const isOk = key === 'ok'
                    const isDel = key === 'del'
                    return (
                      <button key={key} onClick={() => handleEditNumpad(key)} style={{ height: '58px', borderRadius: '14px', border: 'none', cursor: 'pointer', fontSize: isOk ? '20px' : isDel ? '18px' : '22px', fontWeight: 700, fontFamily: font, backgroundColor: isOk ? 'var(--pink-vivid)' : isDel ? 'var(--pink-soft)' : '#F8F8F8', color: isOk ? 'white' : isDel ? 'var(--pink-vivid)' : 'var(--text-dark)', boxShadow: isOk ? '0 4px 14px rgba(255,61,135,0.30)' : 'none' }}>
                        {isOk ? '✓' : isDel ? '⌫' : key}
                      </button>
                    )
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* ── トースト ── */}
      {toast && (
        <div style={{ position: 'fixed', top: '72px', left: '50%', transform: 'translateX(-50%)', backgroundColor: toast.err ? '#ff4d4d' : 'var(--pink-vivid)', color: 'white', padding: '10px 22px', borderRadius: '999px', fontSize: '13px', fontWeight: 600, fontFamily: font, boxShadow: '0 4px 20px rgba(0,0,0,0.18)', whiteSpace: 'nowrap', zIndex: 100, pointerEvents: 'none' }}>
          {toast.msg}
        </div>
      )}
    </div>
  )
}
