'use client'

import { useState, useRef } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import type { Oshi } from '@/types'

type Category = 'goods' | 'ticket' | 'streaming' | 'photobook' | 'other'

const CATEGORIES: { value: Category; label: string; emoji: string }[] = [
  { value: 'goods', label: 'グッズ', emoji: '🧸' },
  { value: 'ticket', label: 'チケット', emoji: '🎫' },
  { value: 'streaming', label: '配信', emoji: '📺' },
  { value: 'photobook', label: '写真集', emoji: '📸' },
  { value: 'other', label: 'その他', emoji: '✨' },
]

const NUMPAD: string[] = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'del', '0', 'ok']

type Props = { userId: string; oshis: Oshi[] }

const font = 'var(--font-zen-maru), "Hiragino Maru Gothic ProN", sans-serif'

export default function AddExpenseClient({ userId, oshis }: Props) {
  const router = useRouter()
  const today = new Date().toISOString().split('T')[0]

  const [amountStr, setAmountStr] = useState('0')
  const [numpadOpen, setNumpadOpen] = useState(false)
  const [selectedOshiId, setSelectedOshiId] = useState<string | null>(oshis[0]?.id ?? null)
  const [category, setCategory] = useState<Category>('goods')
  const [title, setTitle] = useState('')
  const [memo, setMemo] = useState('')
  const [date, setDate] = useState(today)
  const [submitting, setSubmitting] = useState(false)
  const [toast, setToast] = useState<{ msg: string; err: boolean } | null>(null)

  const amount = parseInt(amountStr) || 0

  function showToast(msg: string, err = false) {
    setToast({ msg, err })
    setTimeout(() => setToast(null), 2500)
  }

  function handleNumpad(key: string) {
    if (key === 'del') {
      setAmountStr((s) => (s.length <= 1 ? '0' : s.slice(0, -1)))
    } else if (key === 'ok') {
      setNumpadOpen(false)
    } else {
      setAmountStr((s) => {
        if (s === '0') return key
        if (s.length >= 8) return s
        return s + key
      })
    }
  }

  async function handleSubmit() {
    if (amount === 0) { showToast('金額を入力してね 💰', true); return }
    if (!title.trim()) { showToast('タイトルを入力してね ✏️', true); return }
    if (!selectedOshiId) { showToast('推しを選んでね 💝', true); return }

    setSubmitting(true)
    try {
      const supabase = createClient()
      const { error } = await supabase.from('expenses').insert({
        user_id: userId,
        oshi_id: selectedOshiId,
        amount,
        category,
        title: title.trim(),
        memo: memo.trim() || null,
        spent_at: date,
      })
      if (error) throw error
      showToast('記録したよ🌸')
      setTimeout(() => router.push('/'), 800)
    } catch {
      showToast('保存できなかったよ… もう一度試してね', true)
      setSubmitting(false)
    }
  }

  function formatDate(d: string) {
    const [y, m, day] = d.split('-')
    return `${y}年${parseInt(m)}月${parseInt(day)}日`
  }

  // ── 空状態 ──────────────────────────────────────────────────────
  if (oshis.length === 0) {
    return (
      <div style={{ height: '100svh', display: 'flex', flexDirection: 'column', backgroundColor: '#FFF8F9', fontFamily: font }}>
        <PageHeader onCancel={() => router.push('/')} />
        <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '32px' }}>
          <div style={{ backgroundColor: 'white', borderRadius: '24px', padding: '40px 32px', textAlign: 'center', boxShadow: '0 4px 24px rgba(255,61,135,0.10)', width: '100%', maxWidth: '320px' }}>
            <p style={{ fontSize: '52px', margin: '0 0 16px', lineHeight: 1 }}>🌸</p>
            <p style={{ fontSize: '14px', color: '#999', margin: '0 0 28px', lineHeight: 1.7 }}>
              まだ推しが登録されていないよ🌸<br />追加してみよう！
            </p>
            <Link
              href="/oshi/new"
              style={{ display: 'inline-block', padding: '13px 32px', borderRadius: '999px', background: 'linear-gradient(135deg, #FF3D87, #FF8FB8)', color: 'white', fontSize: '14px', fontWeight: 700, textDecoration: 'none', boxShadow: '0 4px 16px rgba(255,61,135,0.35)' }}
            >
              推しを追加する
            </Link>
          </div>
        </div>
      </div>
    )
  }

  const inputStyle: React.CSSProperties = {
    width: '100%',
    height: '46px',
    borderRadius: '12px',
    border: '1.5px solid #FFE4EF',
    backgroundColor: 'white',
    padding: '0 14px',
    fontSize: '14px',
    color: '#333',
    fontFamily: font,
    outline: 'none',
    boxSizing: 'border-box',
  }

  // ── メイン ──────────────────────────────────────────────────────
  return (
    <div style={{ height: '100svh', display: 'flex', flexDirection: 'column', backgroundColor: '#FFF8F9', fontFamily: font }}>
      <PageHeader onCancel={() => router.push('/')} />

      <main style={{ flex: 1, overflow: 'hidden', display: 'flex', flexDirection: 'column', padding: '14px 16px 20px', gap: '10px' }}>
        {/* 画面タイトル */}
        <h2 style={{ margin: 0, fontSize: '17px', fontWeight: 700, color: '#333', flexShrink: 0 }}>
          支出を記録する
        </h2>

        {/* 金額ブロック */}
        <button
          onClick={() => setNumpadOpen(true)}
          style={{
            flexShrink: 0,
            height: '84px',
            borderRadius: '18px',
            background: 'linear-gradient(135deg, #FF3D87 0%, #FF8FB8 100%)',
            border: 'none',
            cursor: 'pointer',
            padding: '0 24px',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'flex-start',
            justifyContent: 'center',
            gap: '2px',
            boxShadow: '0 4px 20px rgba(255,61,135,0.30)',
            position: 'relative',
            overflow: 'hidden',
          }}
        >
          <span style={{ fontSize: '11px', color: 'rgba(255,255,255,0.85)', fontWeight: 500 }}>金額</span>
          <span style={{ fontSize: '36px', fontWeight: 700, color: 'white', letterSpacing: '-1px', lineHeight: 1.1 }}>
            ¥{amount.toLocaleString('ja-JP')}
          </span>
          {/* 🌸 decoration */}
          <span style={{ position: 'absolute', right: '-6px', top: '50%', transform: 'translateY(-50%)', fontSize: '70px', opacity: 0.15, pointerEvents: 'none', userSelect: 'none', lineHeight: 1 }}>
            🌸
          </span>
        </button>

        {/* 推し選択 */}
        <div
          style={{ flexShrink: 0, display: 'flex', gap: '10px', overflowX: 'auto', scrollbarWidth: 'none', WebkitOverflowScrolling: 'touch' } as React.CSSProperties}
        >
          {oshis.map((oshi) => {
            const selected = selectedOshiId === oshi.id
            return (
              <button
                key={oshi.id}
                onClick={() => setSelectedOshiId(oshi.id)}
                style={{
                  flexShrink: 0,
                  display: 'flex',
                  flexDirection: 'column',
                  alignItems: 'center',
                  gap: '4px',
                  padding: '8px 10px',
                  borderRadius: '16px',
                  backgroundColor: 'white',
                  border: selected ? '2px solid #FF3D87' : '2px solid transparent',
                  boxShadow: selected
                    ? '0 0 0 3px rgba(255,61,135,0.15), 0 2px 10px rgba(0,0,0,0.06)'
                    : '0 2px 10px rgba(0,0,0,0.06)',
                  cursor: 'pointer',
                  transition: 'all 0.15s ease',
                  minWidth: '64px',
                }}
              >
                <div
                  style={{
                    width: '44px',
                    height: '44px',
                    borderRadius: '50%',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '22px',
                    background: `radial-gradient(circle, ${oshi.color || '#FF3D87'}55, ${oshi.color || '#FF3D87'}18)`,
                  }}
                >
                  {oshi.icon_emoji}
                </div>
                <span style={{ fontSize: '11px', fontWeight: selected ? 700 : 500, color: selected ? '#FF3D87' : '#666', maxWidth: '60px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                  {oshi.name}
                </span>
              </button>
            )
          })}
        </div>

        {/* カテゴリ */}
        <div
          style={{ flexShrink: 0, display: 'flex', gap: '6px', overflowX: 'auto', scrollbarWidth: 'none' } as React.CSSProperties}
        >
          {CATEGORIES.map((cat) => {
            const active = category === cat.value
            return (
              <button
                key={cat.value}
                onClick={() => setCategory(cat.value)}
                style={{
                  flexShrink: 0,
                  height: '34px',
                  padding: '0 12px',
                  borderRadius: '999px',
                  border: 'none',
                  cursor: 'pointer',
                  fontSize: '12px',
                  fontWeight: active ? 700 : 500,
                  fontFamily: font,
                  backgroundColor: active ? '#FF3D87' : '#FFF0F5',
                  color: active ? 'white' : '#FF3D87',
                  transition: 'all 0.15s ease',
                  whiteSpace: 'nowrap',
                }}
              >
                {cat.emoji} {cat.label}
              </button>
            )
          })}
        </div>

        {/* タイトル */}
        <input
          style={inputStyle}
          placeholder="何を買った？（必須）"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
        />

        {/* メモ */}
        <input
          style={inputStyle}
          placeholder="ひとことメモ（任意）"
          value={memo}
          onChange={(e) => setMemo(e.target.value)}
        />

        {/* 日付 */}
        <div
          style={{ flexShrink: 0, height: '46px', borderRadius: '12px', border: '1.5px solid #FFE4EF', backgroundColor: 'white', padding: '0 14px', display: 'flex', alignItems: 'center', gap: '8px', position: 'relative', cursor: 'pointer', overflow: 'hidden' }}
        >
          <span style={{ fontSize: '16px' }}>📅</span>
          <span style={{ fontSize: '14px', color: '#333', flex: 1 }}>{formatDate(date)}</span>
          <span style={{ fontSize: '12px', color: '#FF3D87' }}>変更</span>
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            style={{ position: 'absolute', inset: 0, opacity: 0, width: '100%', height: '100%', cursor: 'pointer', border: 'none' }}
          />
        </div>

        {/* スペーサー */}
        <div style={{ flex: 1, minHeight: 0 }} />

        {/* 記録するボタン */}
        <button
          onClick={handleSubmit}
          disabled={submitting}
          style={{
            flexShrink: 0,
            height: '54px',
            borderRadius: '14px',
            border: 'none',
            cursor: submitting ? 'not-allowed' : 'pointer',
            background: submitting
              ? 'linear-gradient(135deg, #ffb6d0, #ffd6e7)'
              : 'linear-gradient(135deg, #FF3D87, #FF8FB8)',
            color: 'white',
            fontSize: '16px',
            fontWeight: 700,
            fontFamily: font,
            boxShadow: submitting ? 'none' : '0 4px 18px rgba(255,61,135,0.38)',
            transition: 'all 0.2s ease',
            letterSpacing: '0.02em',
          }}
        >
          {submitting ? '保存中…' : '記録する 🌸'}
        </button>
      </main>

      {/* ── 数値入力モーダル ── */}
      {numpadOpen && (
        <div
          onClick={() => setNumpadOpen(false)}
          style={{ position: 'fixed', inset: 0, backgroundColor: 'rgba(0,0,0,0.45)', display: 'flex', alignItems: 'flex-end', zIndex: 50 }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{ backgroundColor: 'white', borderRadius: '24px 24px 0 0', padding: '20px 20px 36px', width: '100%', fontFamily: font }}
          >
            {/* 金額表示 */}
            <div style={{ textAlign: 'center', marginBottom: '16px' }}>
              <p style={{ fontSize: '11px', color: '#aaa', margin: '0 0 4px' }}>金額を入力</p>
              <p style={{ fontSize: '40px', fontWeight: 700, color: '#333', margin: 0, letterSpacing: '-1px' }}>
                ¥{amount.toLocaleString('ja-JP')}
              </p>
            </div>

            {/* ナンパッドグリッド */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: '8px' }}>
              {NUMPAD.map((key) => {
                const isOk = key === 'ok'
                const isDel = key === 'del'
                return (
                  <button
                    key={key}
                    onClick={() => handleNumpad(key)}
                    style={{
                      height: '58px',
                      borderRadius: '14px',
                      border: 'none',
                      cursor: 'pointer',
                      fontSize: isOk ? '20px' : isDel ? '18px' : '22px',
                      fontWeight: 700,
                      fontFamily: font,
                      backgroundColor: isOk ? '#FF3D87' : isDel ? '#FFF0F5' : '#F8F8F8',
                      color: isOk ? 'white' : isDel ? '#FF3D87' : '#333',
                      boxShadow: isOk ? '0 4px 14px rgba(255,61,135,0.30)' : 'none',
                      transition: 'opacity 0.1s',
                    }}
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
        <div
          style={{
            position: 'fixed',
            top: '72px',
            left: '50%',
            transform: 'translateX(-50%)',
            backgroundColor: toast.err ? '#ff4d4d' : '#FF3D87',
            color: 'white',
            padding: '10px 22px',
            borderRadius: '999px',
            fontSize: '13px',
            fontWeight: 600,
            fontFamily: font,
            boxShadow: '0 4px 20px rgba(0,0,0,0.18)',
            whiteSpace: 'nowrap',
            zIndex: 100,
            pointerEvents: 'none',
          }}
        >
          {toast.msg}
        </div>
      )}
    </div>
  )
}

function PageHeader({ onCancel }: { onCancel: () => void }) {
  return (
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
        onClick={onCancel}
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
          fontFamily: 'var(--font-zen-maru), "Hiragino Maru Gothic ProN", sans-serif',
          display: 'flex',
          alignItems: 'center',
          gap: '4px',
        }}
      >
        ✕ キャンセル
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

      {/* 右端の空白（中央揃え用） */}
      <div style={{ width: '90px' }} />
    </header>
  )
}
