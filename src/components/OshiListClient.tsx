'use client'

import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Oshi, Budget } from '@/types'
import { sanitizeText, validateOshiName, validateBudget } from '@/lib/validate'

type ExpenseSummary = { id: string; oshi_id: string; amount: number }

type Props = {
  oshis: Oshi[]
  expenses: ExpenseSummary[]
  budgets: Budget[]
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

export default function OshiListClient({
  oshis: initialOshis,
  expenses,
  budgets: initialBudgets,
  currentYear,
  currentMonth,
}: Props) {
  const router = useRouter()
  const supabase = createClient()

  const [oshis, setOshis] = useState(initialOshis)
  const [budgets, setBudgets] = useState(initialBudgets)

  // 推し編集 state
  const [editingOshi, setEditingOshi] = useState<Oshi | null>(null)
  const [editName, setEditName] = useState('')
  const [editBudgetStr, setEditBudgetStr] = useState('')
  const [nameError, setNameError] = useState<string | null>(null)
  const [budgetError, setBudgetError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)
  const [deleteConfirm, setDeleteConfirm] = useState(false)

  const [toast, setToast] = useState<{ msg: string; err: boolean } | null>(null)

  function showToast(msg: string, err = false) {
    setToast({ msg, err })
    setTimeout(() => setToast(null), 2500)
  }

  function openEdit(oshi: Oshi) {
    const budget = budgets.find((b) => b.oshi_id === oshi.id)
    setEditingOshi(oshi)
    setEditName(oshi.name)
    setEditBudgetStr(String(budget?.amount ?? ''))
    setNameError(null)
    setBudgetError(null)
    setDeleteConfirm(false)
  }

  async function handleSave() {
    const nErr = validateOshiName(editName)
    const bErr = editBudgetStr ? validateBudget(editBudgetStr) : null
    setNameError(nErr)
    setBudgetError(bErr)
    if (nErr || bErr || !editingOshi) return

    setSaving(true)
    try {
      const newName = sanitizeText(editName)
      const { error: oshiError } = await supabase
        .from('oshi')
        .update({ name: newName })
        .eq('id', editingOshi.id)
      if (oshiError) throw oshiError

      const yearMonth = `${currentYear}-${String(currentMonth).padStart(2, '0')}`
      const existingBudget = budgets.find((b) => b.oshi_id === editingOshi.id)
      const newAmount = editBudgetStr ? parseInt(editBudgetStr) : 0

      if (newAmount > 0) {
        if (existingBudget) {
          await supabase.from('budgets').update({ amount: newAmount }).eq('id', existingBudget.id)
          setBudgets((prev) => prev.map((b) => b.id === existingBudget.id ? { ...b, amount: newAmount } : b))
        } else {
          const { data: newBudget } = await supabase.from('budgets').insert({
            user_id: editingOshi.user_id,
            oshi_id: editingOshi.id,
            amount: newAmount,
            year_month: yearMonth,
          }).select().single()
          if (newBudget) setBudgets((prev) => [...prev, newBudget])
        }
      } else if (existingBudget) {
        await supabase.from('budgets').delete().eq('id', existingBudget.id)
        setBudgets((prev) => prev.filter((b) => b.id !== existingBudget.id))
      }

      setOshis((prev) => prev.map((o) => o.id === editingOshi.id ? { ...o, name: newName } : o))
      showToast('保存したよ🌸')
      setEditingOshi(null)
    } catch (err) {
      console.error('[oshi update error]', err)
      showToast('保存できなかったよ… もう一度試してね', true)
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete() {
    if (!editingOshi) return
    try {
      const { error } = await supabase.from('oshi').delete().eq('id', editingOshi.id)
      if (error) throw error
      setOshis((prev) => prev.filter((o) => o.id !== editingOshi.id))
      setBudgets((prev) => prev.filter((b) => b.oshi_id !== editingOshi.id))
      setEditingOshi(null)
      showToast('削除したよ')
    } catch (err) {
      console.error('[oshi delete error]', err)
      showToast('削除できなかったよ… もう一度試してね', true)
    }
  }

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
        <Link
          href="/oshi/new"
          style={{ height: '34px', padding: '0 14px', borderRadius: '99px', background: 'linear-gradient(135deg, var(--pink-vivid), #FF8FB8)', border: 'none', cursor: 'pointer', fontSize: '0.73rem', fontWeight: 700, color: 'white', textDecoration: 'none', display: 'flex', alignItems: 'center', boxShadow: '0 3px 10px rgba(255,61,135,0.30)' }}
        >
          ＋ 追加
        </Link>
      </header>

      {/* ── タイトル ── */}
      <div style={{ flexShrink: 0, padding: '12px 20px 6px', display: 'flex', alignItems: 'baseline', gap: '6px' }}>
        <span style={{ fontSize: '0.67rem', fontWeight: 700, color: 'var(--text-mid)', letterSpacing: '0.1em' }}>💝 推し一覧</span>
        <span style={{ fontSize: '0.6rem', color: 'var(--text-light)' }}>{oshis.length}人</span>
        <span style={{ fontSize: '0.6rem', color: 'var(--text-light)', marginLeft: 'auto' }}>
          {currentYear}年{currentMonth}月の推し活
        </span>
      </div>

      {/* ── リスト ── */}
      <div style={{ flex: 1, overflowY: 'auto', WebkitOverflowScrolling: 'touch', padding: '4px 16px 16px' } as React.CSSProperties}>
        {oshis.length === 0 ? (
          <div style={{ backgroundColor: 'white', borderRadius: '16px', padding: '40px 24px', textAlign: 'center', boxShadow: 'var(--card-shadow)', marginTop: '8px' }}>
            <p style={{ fontSize: '36px', margin: '0 0 10px' }}>🌸</p>
            <p style={{ fontSize: '13px', color: 'var(--text-light)', margin: '0 0 20px', lineHeight: 1.7 }}>
              まだ推しが登録されていないよ🌸
            </p>
            <Link href="/oshi/new" style={{ display: 'inline-block', padding: '11px 28px', borderRadius: '999px', background: 'linear-gradient(135deg, var(--pink-vivid), #FF8FB8)', color: 'white', fontSize: '14px', fontWeight: 700, textDecoration: 'none', boxShadow: '0 4px 14px rgba(255,61,135,0.35)' }}>
              推しを追加する
            </Link>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
            {oshis.map((oshi) => {
              const spend = expenses
                .filter((e) => e.oshi_id === oshi.id)
                .reduce((s, e) => s + e.amount, 0)
              const budget = budgets.find((b) => b.oshi_id === oshi.id)?.amount ?? 0
              const percentage = budget > 0 ? Math.min((spend / budget) * 100, 100) : 0
              const isOver = percentage >= 90
              const oshiColor = oshi.color || 'var(--pink-vivid)'
              const lightColor = oshi.color ? lightenHex(oshi.color, 0.35) : '#FF8FB8'

              return (
                <div key={oshi.id} style={{ backgroundColor: 'white', borderRadius: '16px', boxShadow: 'var(--card-shadow)', overflow: 'hidden' }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: '12px', padding: '12px 14px' }}>
                    {/* アバター */}
                    <Link href={`/oshi/${oshi.id}`} style={{ textDecoration: 'none', flexShrink: 0 }}>
                      <div style={{ width: '44px', height: '44px', borderRadius: '50%', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '1.3rem', background: `linear-gradient(135deg, ${oshiColor}55, ${oshiColor})`, boxShadow: '0 2px 8px rgba(0,0,0,0.10)' }}>
                        {oshi.icon_emoji}
                      </div>
                    </Link>

                    {/* 情報 */}
                    <Link href={`/oshi/${oshi.id}`} style={{ flex: 1, minWidth: 0, textDecoration: 'none' }}>
                      <div style={{ fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-dark)', marginBottom: '5px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {oshi.name}
                      </div>
                      {budget > 0 ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '6px' }}>
                          <div style={{ flex: 1, height: '4px', borderRadius: '99px', backgroundColor: 'var(--pink-soft)', overflow: 'hidden' }}>
                            <div style={{ height: '100%', borderRadius: '99px', width: `${percentage}%`, background: isOver ? '#ef4444' : `linear-gradient(90deg, ${oshiColor}, ${lightColor})`, transition: 'width 0.4s ease' }} />
                          </div>
                          <span style={{ fontSize: '0.55rem', color: 'var(--text-light)', whiteSpace: 'nowrap', flexShrink: 0 }}>
                            {spend.toLocaleString('ja-JP')} / {budget.toLocaleString('ja-JP')}円
                          </span>
                        </div>
                      ) : (
                        <span style={{ fontSize: '0.6rem', color: 'var(--text-light)' }}>予算未設定</span>
                      )}
                    </Link>

                    {/* 金額 */}
                    <Link href={`/oshi/${oshi.id}`} style={{ textDecoration: 'none', flexShrink: 0, textAlign: 'right', marginRight: '8px' }}>
                      <div style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-dark)' }}>
                        ¥{spend.toLocaleString('ja-JP')}
                      </div>
                    </Link>

                    {/* 編集ボタン */}
                    <button
                      onClick={() => openEdit(oshi)}
                      style={{ height: '30px', padding: '0 12px', borderRadius: '99px', backgroundColor: 'var(--pink-soft)', border: 'none', cursor: 'pointer', fontSize: '0.68rem', fontWeight: 700, color: 'var(--text-mid)', fontFamily: font, flexShrink: 0 }}
                    >
                      編集
                    </button>
                  </div>
                </div>
              )
            })}
          </div>
        )}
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

        <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '3px', flex: 1 }}>
          <span style={{ fontSize: '1.2rem' }}>💝</span>
          <span style={{ fontSize: '0.55rem', fontWeight: 700, color: 'var(--pink-vivid)' }}>推し</span>
        </div>
      </footer>

      {/* ══════════════════════════════════════
          推し編集シート
      ══════════════════════════════════════ */}
      {editingOshi && (
        <>
          <div onClick={() => setEditingOshi(null)} style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(45,27,37,0.45)', zIndex: 40 }} />
          <div style={{ position: 'fixed', bottom: 0, left: 0, right: 0, backgroundColor: 'white', borderRadius: '24px 24px 0 0', padding: '16px 24px 40px', zIndex: 50, boxShadow: '0 -4px 32px rgba(255,61,135,0.14)' }}>
            <div style={{ width: '36px', height: '4px', borderRadius: '999px', backgroundColor: 'var(--pink-soft)', margin: '0 auto 20px' }} />

            {deleteConfirm ? (
              <div style={{ textAlign: 'center' }}>
                <p style={{ fontSize: '2rem', margin: '0 0 8px' }}>🗑️</p>
                <p style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-dark)', margin: '0 0 6px' }}>
                  {editingOshi.name} を削除する
                </p>
                <p style={{ fontSize: '0.72rem', color: 'var(--text-light)', margin: '0 0 24px', lineHeight: 1.6 }}>
                  この推しの支出データもすべて削除されます。<br />この操作は取り消せません。
                </p>
                <button
                  onClick={handleDelete}
                  style={{ width: '100%', height: '48px', borderRadius: '12px', border: 'none', cursor: 'pointer', backgroundColor: '#ef4444', color: 'white', fontSize: '0.9rem', fontWeight: 700, fontFamily: font, marginBottom: '10px' }}
                >
                  削除する
                </button>
                <button
                  onClick={() => setDeleteConfirm(false)}
                  style={{ background: 'none', border: 'none', cursor: 'pointer', fontSize: '0.85rem', color: 'var(--text-light)', fontFamily: font, padding: '8px 16px' }}
                >
                  キャンセル
                </button>
              </div>
            ) : (
              <>
                <p style={{ margin: '0 0 20px', fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-dark)' }}>
                  {editingOshi.icon_emoji} {editingOshi.name} の設定
                </p>

                {/* 名前 */}
                <div style={{ marginBottom: '14px' }}>
                  <p style={{ margin: '0 0 6px', fontSize: '0.62rem', fontWeight: 700, color: 'var(--text-mid)', letterSpacing: '0.08em' }}>推しの名前</p>
                  <input
                    value={editName}
                    onChange={(e) => {
                      const s = sanitizeText(e.target.value)
                      setEditName(s)
                      setNameError(s ? validateOshiName(s) : null)
                    }}
                    maxLength={31}
                    style={{ width: '100%', height: '44px', borderRadius: '12px', border: nameError ? '2px solid #ef4444' : '2px solid var(--pink-soft)', backgroundColor: 'white', padding: '0 14px', fontSize: '0.85rem', fontWeight: 700, color: 'var(--text-dark)', fontFamily: font, outline: 'none', boxSizing: 'border-box' }}
                  />
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '2px 4px 0' }}>
                    {nameError ? <span style={{ fontSize: '0.58rem', color: '#ef4444' }}>{nameError}</span> : <span />}
                    <span style={{ fontSize: '0.58rem', color: editName.length >= 28 ? '#ef4444' : 'var(--text-light)' }}>{editName.length}/30</span>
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
                        setBudgetError(digits ? validateBudget(digits) : null)
                      }}
                      inputMode="numeric"
                      placeholder="20000"
                      style={{ width: '100%', height: '44px', borderRadius: '12px', border: budgetError ? '2px solid #ef4444' : '2px solid var(--pink-soft)', backgroundColor: 'white', paddingLeft: '30px', paddingRight: '14px', fontSize: '0.85rem', color: 'var(--text-dark)', fontFamily: font, outline: 'none', boxSizing: 'border-box' }}
                    />
                  </div>
                  {budgetError && (
                    <span style={{ fontSize: '0.58rem', color: '#ef4444', padding: '2px 4px 0', display: 'block' }}>{budgetError}</span>
                  )}
                </div>

                <button
                  onClick={handleSave}
                  disabled={saving}
                  style={{ width: '100%', height: '48px', borderRadius: '12px', border: 'none', cursor: saving ? 'not-allowed' : 'pointer', background: saving ? 'linear-gradient(135deg, #ffb6d0, #ffd6e7)' : 'linear-gradient(135deg, var(--pink-vivid), #FF8FB8)', color: 'white', fontSize: '0.9rem', fontWeight: 700, fontFamily: font, boxShadow: saving ? 'none' : '0 4px 16px rgba(255,61,135,0.35)', marginBottom: '12px' }}
                >
                  {saving ? '保存中…' : '保存する'}
                </button>

                <div style={{ height: '1px', backgroundColor: 'var(--pink-soft)', margin: '4px 0 12px' }} />

                <button
                  onClick={() => setDeleteConfirm(true)}
                  style={{ width: '100%', height: '44px', borderRadius: '12px', border: '1.5px solid #ef4444', cursor: 'pointer', backgroundColor: 'transparent', color: '#ef4444', fontSize: '0.85rem', fontWeight: 700, fontFamily: font }}
                >
                  この推しを削除する
                </button>
              </>
            )}
          </div>
        </>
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
