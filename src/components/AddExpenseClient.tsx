'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import type { Oshi } from '@/types'
import {
  sanitizeText,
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

const NUMPAD: string[] = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0', 'ok']

function getLocalDateString(): string {
  return new Date().toLocaleDateString('sv')
}

const WEEK_DAYS = ['日', '月', '火', '水', '木', '金', '土']

type Props = { userId: string; oshis: Oshi[] }

const font = 'var(--font-zen-maru), "Hiragino Maru Gothic ProN", sans-serif'

export default function AddExpenseClient({ userId, oshis }: Props) {
  const router = useRouter()

  const [amountStr, setAmountStr] = useState('0')
  const [numpadOpen, setNumpadOpen] = useState(false)
  const [selectedOshiId, setSelectedOshiId] = useState<string | null>(oshis[0]?.id ?? null)
  const [category, setCategory] = useState<Category>('goods')
  const [title, setTitle] = useState('')
  const [memo, setMemo] = useState('')
  const [date, setDate] = useState(getLocalDateString)
  const [submitting, setSubmitting] = useState(false)
  const [toast, setToast] = useState<{ msg: string; err: boolean } | null>(null)
  const [errors, setErrors] = useState<Record<string, string>>({})

  const amount = parseInt(amountStr) || 0

  function showToast(msg: string, err = false) {
    setToast({ msg, err })
    setTimeout(() => setToast(null), 2500)
  }

  function setFieldError(field: string, msg: string | null) {
    setErrors((prev) => {
      const next = { ...prev }
      if (msg) next[field] = msg
      else delete next[field]
      return next
    })
  }

  function handleNumpad(key: string) {
    if (key === 'del') {
      setAmountStr((s) => (s.length <= 1 ? '0' : s.slice(0, -1)))
    } else if (key === 'ok') {
      const err = validateAmount(amount)
      setFieldError('amount', err)
      if (!err) setNumpadOpen(false)
    } else {
      setAmountStr((s) => {
        const next = s === '0' ? key : s + key
        // 上限超えは入力を弾く
        if (parseInt(next) > 9_999_999) return s
        return next
      })
    }
  }

  function handleTitleChange(value: string) {
    const sanitized = sanitizeText(value)
    setTitle(sanitized)
    setFieldError('title', validateExpenseTitle(sanitized))
  }

  function handleMemoChange(value: string) {
    const sanitized = sanitizeText(value)
    setMemo(sanitized)
    setFieldError('memo', validateMemo(sanitized))
  }

  function handleDateChange(value: string) {
    setDate(value)
    setFieldError('date', validateDate(value))
  }

  async function handleSubmit() {
    const amountErr = validateAmount(amount)
    const titleErr  = validateExpenseTitle(title)
    const memoErr   = validateMemo(memo)
    const dateErr   = validateDate(date)
    const oshiErr   = selectedOshiId ? null : '推しを選んでね'

    const newErrors: Record<string, string> = {}
    if (amountErr) newErrors.amount = amountErr
    if (titleErr)  newErrors.title  = titleErr
    if (memoErr)   newErrors.memo   = memoErr
    if (dateErr)   newErrors.date   = dateErr
    if (oshiErr)   newErrors.oshi   = oshiErr
    setErrors(newErrors)
    if (Object.keys(newErrors).length > 0) return

    setSubmitting(true)
    try {
      const supabase = createClient()
      const { error } = await supabase.from('expenses').insert({
        user_id: userId,
        oshi_id: selectedOshiId,
        amount,
        category,
        title: sanitizeText(title),
        memo: sanitizeText(memo) || null,
        spent_at: date,
      })
      if (error) throw error
      showToast('記録したよ🌸')
      setTimeout(() => router.push('/'), 800)
    } catch (err) {
      console.error('[expense insert error]', err)
      showToast('保存できなかったよ… もう一度試してね', true)
      setSubmitting(false)
    }
  }

  function formatDate(d: string) {
    const [y, m, day] = d.split('-')
    const dateObj = new Date(parseInt(y), parseInt(m) - 1, parseInt(day))
    const week = WEEK_DAYS[dateObj.getDay()]
    return `${y}年${parseInt(m)}月${parseInt(day)}日（${week}）`
  }

  if (oshis.length === 0) {
    return (
      <div style={{ height: '100svh', display: 'flex', flexDirection: 'column', backgroundColor: 'var(--cream)', fontFamily: font }}>
        <PageHeader onCancel={() => router.push('/')} />
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '32px' }}>
          <div style={{ backgroundColor: 'white', borderRadius: '24px', padding: '40px 32px', textAlign: 'center', boxShadow: 'var(--card-shadow)', width: '100%', maxWidth: '320px' }}>
            <p style={{ fontSize: '52px', margin: '0 0 16px', lineHeight: 1 }}>🌸</p>
            <p style={{ fontSize: '14px', color: 'var(--text-mid)', margin: '0 0 28px', lineHeight: 1.7 }}>
              まだ推しが登録されていないよ🌸<br />追加してみよう！
            </p>
            <Link href="/oshi/new" style={{ display: 'inline-block', padding: '13px 32px', borderRadius: '999px', background: 'var(--gradient-main)', color: 'white', fontSize: '14px', fontWeight: 700, textDecoration: 'none', boxShadow: '0 4px 16px rgba(255,61,135,0.35)' }}>
              推しを追加する
            </Link>
          </div>
        </div>
      </div>
    )
  }

  return (
    <div style={{ height: '100svh', display: 'flex', flexDirection: 'column', backgroundColor: 'var(--cream)', fontFamily: font }}>
      <PageHeader onCancel={() => router.push('/')} />

      {/* ── フォームエリア ── */}
      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', overflow: 'hidden', padding: '4px 20px 20px' }}>
        {/* 画面タイトル */}
        <p style={{ margin: 0, marginBottom: '12px', fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-dark)', flexShrink: 0 }}>
          支出を記録する
        </p>

        {/* 金額ブロック：flex: 2 */}
        <div style={{ flex: 2, display: 'flex', flexDirection: 'column', marginBottom: '16px', minHeight: 0 }}>
          <button
            onClick={() => setNumpadOpen(true)}
            style={{ flex: 1, borderRadius: '18px', background: errors.amount ? 'linear-gradient(135deg, #ef4444, #ff8888)' : 'linear-gradient(135deg, var(--pink-vivid), #FF8FB8)', border: 'none', cursor: 'pointer', padding: '0 22px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', boxShadow: '0 5px 20px rgba(255,61,135,0.28)', minHeight: 0 }}
          >
            <div>
              <p style={{ margin: 0, marginBottom: '4px', fontSize: '0.6rem', color: 'rgba(255,255,255,0.8)', letterSpacing: '0.08em' }}>金額</p>
              <p style={{ margin: 0, fontSize: '2.2rem', fontWeight: 700, color: 'white', letterSpacing: '-0.02em', lineHeight: 1.1 }}>
                <span style={{ fontSize: '1rem', fontWeight: 400, opacity: 0.7, marginRight: '2px' }}>¥</span>
                {amount.toLocaleString('ja-JP')}
              </p>
            </div>
            <span style={{ fontSize: '0.6rem', color: 'rgba(255,255,255,0.7)' }}>タップして入力 ›</span>
          </button>
          {errors.amount && (
            <span style={{ fontSize: '0.58rem', color: '#ef4444', padding: '2px 4px 0', flexShrink: 0 }}>{errors.amount}</span>
          )}
        </div>

        {/* 推し選択：flex: 1.4 */}
        <div style={{ flex: 1.4, display: 'flex', flexDirection: 'column', justifyContent: 'center', marginBottom: '14px', minHeight: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '7px', flexShrink: 0 }}>
            <p style={{ margin: 0, fontSize: '0.62rem', fontWeight: 700, color: 'var(--text-mid)', letterSpacing: '0.1em' }}>推しを選ぶ</p>
            {errors.oshi && <span style={{ fontSize: '0.62rem', color: '#ef4444' }}>{errors.oshi}</span>}
          </div>
          <div style={{ display: 'flex', gap: '12px' }}>
            {oshis.map((oshi) => {
              const selected = selectedOshiId === oshi.id
              return (
                <button key={oshi.id} onClick={() => setSelectedOshiId(oshi.id)} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '4px', background: 'none', border: 'none', cursor: 'pointer', padding: 0, fontFamily: font }}>
                  <div
                    style={{
                      width: '44px', height: '44px', borderRadius: '50%',
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      fontSize: '1.25rem',
                      background: `radial-gradient(circle, ${oshi.color || 'var(--pink-vivid)'}55, ${oshi.color || 'var(--pink-vivid)'})`,
                      border: selected ? '3px solid var(--pink-vivid)' : '3px solid transparent',
                      boxShadow: selected ? '0 0 0 3px var(--pink-soft)' : 'none',
                      transition: 'all 0.15s ease',
                    }}
                  >
                    {oshi.icon_emoji}
                  </div>
                  <span style={{ fontSize: '0.58rem', fontWeight: 700, color: selected ? 'var(--pink-vivid)' : 'var(--text-mid)' }}>
                    {oshi.name}
                  </span>
                </button>
              )
            })}
          </div>
        </div>

        {/* カテゴリ：flex: 1.4 */}
        <div style={{ flex: 1.4, display: 'flex', flexDirection: 'column', justifyContent: 'center', marginBottom: '14px', minHeight: 0 }}>
          <p style={{ margin: 0, marginBottom: '7px', fontSize: '0.62rem', fontWeight: 700, color: 'var(--text-mid)', letterSpacing: '0.1em', flexShrink: 0 }}>カテゴリ</p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
            {CATEGORIES.map((cat) => {
              const active = category === cat.value
              return (
                <button
                  key={cat.value}
                  onClick={() => setCategory(cat.value)}
                  style={{ padding: '7px 13px', borderRadius: '99px', fontSize: '0.68rem', fontWeight: 700, fontFamily: font, backgroundColor: active ? 'var(--pink-vivid)' : 'white', color: active ? 'white' : 'var(--text-mid)', border: `2px solid ${active ? 'var(--pink-vivid)' : 'var(--pink-soft)'}`, cursor: 'pointer', boxShadow: active ? '0 3px 10px rgba(255,61,135,0.3)' : 'none', transition: 'all 0.15s ease' }}
                >
                  {cat.emoji} {cat.label}
                </button>
              )
            })}
          </div>
        </div>

        {/* タイトル・メモ：flex: 2 */}
        <div style={{ flex: 2, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: '7px', marginBottom: '14px', minHeight: 0 }}>
          <p style={{ margin: 0, fontSize: '0.62rem', fontWeight: 700, color: 'var(--text-mid)', letterSpacing: '0.1em', flexShrink: 0 }}>タイトル・メモ</p>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
            <input
              placeholder="何を買った？（必須）"
              value={title}
              onChange={(e) => handleTitleChange(e.target.value)}
              maxLength={51}
              style={{ flex: 1, width: '100%', minHeight: '44px', borderRadius: '12px', border: errors.title ? '2px solid #ef4444' : '2px solid var(--pink-soft)', backgroundColor: 'white', padding: '0 14px', fontSize: '0.77rem', fontWeight: title ? 700 : 400, color: 'var(--text-dark)', fontFamily: font, outline: 'none', boxSizing: 'border-box' }}
            />
            <div style={{ display: 'flex', justifyContent: 'space-between', padding: '2px 4px 0' }}>
              {errors.title
                ? <span style={{ fontSize: '0.58rem', color: '#ef4444' }}>{errors.title}</span>
                : <span />}
              <span style={{ fontSize: '0.58rem', color: title.length >= 45 ? '#ef4444' : 'var(--text-light)' }}>{title.length}/50</span>
            </div>
          </div>
          <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minHeight: 0 }}>
            <input
              placeholder="ひとことメモ（任意）"
              value={memo}
              onChange={(e) => handleMemoChange(e.target.value)}
              maxLength={201}
              style={{ flex: 1, width: '100%', minHeight: '44px', borderRadius: '12px', border: errors.memo ? '2px solid #ef4444' : '2px solid var(--pink-soft)', backgroundColor: 'white', padding: '0 14px', fontSize: '0.77rem', color: 'var(--text-dark)', fontFamily: font, outline: 'none', boxSizing: 'border-box' }}
            />
            {errors.memo && (
              <span style={{ fontSize: '0.58rem', color: '#ef4444', padding: '2px 4px 0' }}>{errors.memo}</span>
            )}
          </div>
        </div>

        {/* 日付：flex: 1.2 */}
        <div style={{ flex: 1.2, display: 'flex', flexDirection: 'column', justifyContent: 'center', marginBottom: '14px', minHeight: 0 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '8px', marginBottom: '7px', flexShrink: 0 }}>
            <p style={{ margin: 0, fontSize: '0.62rem', fontWeight: 700, color: 'var(--text-mid)', letterSpacing: '0.1em' }}>日付</p>
            {errors.date && <span style={{ fontSize: '0.62rem', color: '#ef4444' }}>{errors.date}</span>}
          </div>
          <div style={{ flex: 1, borderRadius: '12px', border: errors.date ? '2px solid #ef4444' : '2px solid var(--pink-soft)', backgroundColor: 'white', padding: '0 14px', display: 'flex', alignItems: 'center', justifyContent: 'space-between', position: 'relative', overflow: 'hidden', cursor: 'pointer', minHeight: '44px' }}>
            <span style={{ fontSize: '0.77rem', fontWeight: 700, color: 'var(--text-dark)' }}>{formatDate(date)}</span>
            <span style={{ fontSize: '0.65rem', color: 'var(--text-light)' }}>変更 ›</span>
            <input type="date" value={date} onChange={(e) => handleDateChange(e.target.value)} style={{ position: 'absolute', inset: 0, opacity: 0, width: '100%', height: '100%', cursor: 'pointer', border: 'none' }} />
          </div>
        </div>

        {/* 記録するボタン：flex: 1.6 */}
        <button
          onClick={handleSubmit}
          disabled={submitting}
          style={{ flex: 1.6, borderRadius: '14px', border: 'none', cursor: submitting ? 'not-allowed' : 'pointer', background: submitting ? 'linear-gradient(135deg, #ffb6d0, #ffd6e7)' : 'linear-gradient(135deg, var(--pink-vivid), #FF8FB8)', color: 'white', fontSize: '0.9rem', fontWeight: 700, fontFamily: font, letterSpacing: '0.04em', boxShadow: submitting ? 'none' : '0 5px 18px rgba(255,61,135,0.38)', transition: 'all 0.2s ease', minHeight: '48px' }}
        >
          {submitting ? '保存中…' : '記録する 🌸'}
        </button>
      </div>

      {/* ── 数値入力モーダル ── */}
      {numpadOpen && (
        <div onClick={() => setNumpadOpen(false)} style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.45)', display: 'flex', alignItems: 'flex-end', zIndex: 50 }}>
          <div onClick={(e) => e.stopPropagation()} style={{ backgroundColor: 'white', borderRadius: '24px 24px 0 0', padding: '20px 20px 36px', width: '100%', fontFamily: font }}>
            <div style={{ textAlign: 'center', marginBottom: '16px' }}>
              <p style={{ fontSize: '11px', color: 'var(--text-light)', margin: '0 0 4px' }}>金額を入力</p>
              <p style={{ fontSize: '40px', fontWeight: 700, color: 'var(--text-dark)', margin: 0, letterSpacing: '-1px' }}>
                ¥{amount.toLocaleString('ja-JP')}
              </p>
              {errors.amount && (
                <p style={{ fontSize: '0.62rem', color: '#ef4444', margin: '4px 0 0' }}>{errors.amount}</p>
              )}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
              {NUMPAD.map((key) => {
                const isOk = key === 'ok'
                const isDel = key === 'del'
                return (
                  <button
                    key={key}
                    onClick={() => handleNumpad(key)}
                    style={{ height: '58px', borderRadius: '14px', border: 'none', cursor: 'pointer', fontSize: isOk ? '20px' : isDel ? '18px' : '22px', fontWeight: 700, fontFamily: font, backgroundColor: isOk ? 'var(--pink-vivid)' : isDel ? 'var(--pink-soft)' : '#F8F8F8', color: isOk ? 'white' : isDel ? 'var(--pink-vivid)' : 'var(--text-dark)', boxShadow: isOk ? '0 4px 14px rgba(255,61,135,0.30)' : 'none' }}
                  >
                    {isOk ? '✓' : isDel ? '⌫' : key}
                  </button>
                )
              })}
            </div>
          </div>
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

function PageHeader({ onCancel }: { onCancel: () => void }) {
  return (
    <header style={{ flexShrink: 0, display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '6px 20px 8px', backgroundColor: 'white' }}>
      <button
        onClick={onCancel}
        style={{ height: '34px', padding: '0 12px', borderRadius: '99px', backgroundColor: 'var(--pink-soft)', border: 'none', cursor: 'pointer', fontSize: '0.73rem', fontWeight: 700, color: 'var(--text-mid)', fontFamily: 'var(--font-zen-maru), "Hiragino Maru Gothic ProN", sans-serif', display: 'flex', alignItems: 'center', gap: '4px' }}
      >
        ✕ キャンセル
      </button>
      <span style={{ fontFamily: 'var(--font-playfair)', fontStyle: 'italic', fontSize: '1.25rem', color: 'var(--pink-vivid)', letterSpacing: '-0.01em' }}>
        oshilog
      </span>
      <div style={{ width: '88px' }} />
    </header>
  )
}
