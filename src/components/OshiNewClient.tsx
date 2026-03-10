'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { createClient } from '@/lib/supabase/client'
import { sanitizeText, validateOshiName, validateBudget } from '@/lib/validate'

const EMOJIS = ['🐰', '⭐', '🌿', '🌸', '💎', '🎀', '🦋', '🌙', '🔥', '💫', '🎭', '🎪']

const COLORS = [
  '#FF3D87', '#FF8FB8', '#FFB6D0', '#FF6B6B',
  '#FFA500', '#FFD700', '#98FB98', '#4CC47A',
  '#87CEEB', '#5BB8FF', '#DDA0DD', '#9B59B6',
]

const font = 'var(--font-zen-maru), "Hiragino Maru Gothic ProN", sans-serif'

type Props = {
  userId: string
  oshiCount: number
  isPremium: boolean
  yearMonth: string
}

export default function OshiNewClient({ userId, oshiCount, isPremium, yearMonth }: Props) {
  const router = useRouter()

  const [selectedEmoji, setSelectedEmoji] = useState('🌸')
  const [name, setName] = useState('')
  const [selectedColor, setSelectedColor] = useState('#FF3D87')
  const [budgetStr, setBudgetStr] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [toast, setToast] = useState<{ msg: string; err: boolean } | null>(null)
  const [showPremiumModal, setShowPremiumModal] = useState(false)
  const [nameError, setNameError] = useState<string | null>(null)
  const [budgetError, setBudgetError] = useState<string | null>(null)

  function showToast(msg: string, err = false) {
    setToast({ msg, err })
    setTimeout(() => setToast(null), 2500)
  }

  function handleNameChange(value: string) {
    const sanitized = sanitizeText(value)
    setName(sanitized)
    setNameError(sanitized ? validateOshiName(sanitized) : null)
  }

  function handleBudgetChange(value: string) {
    // 数字以外は入力拒否
    const digits = value.replace(/[^\d]/g, '')
    setBudgetStr(digits)
    setBudgetError(digits ? validateBudget(digits) : null)
  }

  async function handleSubmit() {
    const nameErr = validateOshiName(name)
    const budgetErr = validateBudget(budgetStr)
    setNameError(nameErr)
    setBudgetError(budgetErr)
    if (nameErr || budgetErr) return

    if (!isPremium && oshiCount >= 3) {
      setShowPremiumModal(true)
      return
    }

    setSubmitting(true)
    try {
      const supabase = createClient()

      const { data: newOshi, error: oshiError } = await supabase
        .from('oshi')
        .insert({
          user_id: userId,
          name: sanitizeText(name),
          color: selectedColor,
          icon_emoji: selectedEmoji,
          icon_url: null,
          sort_order: oshiCount,
        })
        .select()
        .single()

      if (oshiError) {
        console.error('[oshi insert error]', oshiError)
        throw oshiError
      }
      if (!newOshi) throw new Error('推しデータの取得に失敗しました')

      if (budgetStr && parseInt(budgetStr) > 0) {
        const { error: budgetError } = await supabase.from('budgets').insert({
          user_id: userId,
          oshi_id: newOshi.id,
          amount: parseInt(budgetStr),
          year_month: yearMonth,
        })
        if (budgetError) console.error('[budget insert error]', budgetError)
      }

      showToast('推しを登録したよ🌸')
      setTimeout(() => router.push('/'), 800)
    } catch (err) {
      console.error('[handleSubmit error]', err)
      showToast('保存できなかったよ… もう一度試してね', true)
      setSubmitting(false)
    }
  }

  const inputStyle: React.CSSProperties = {
    width: '100%',
    height: '44px',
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

        <div style={{ width: '90px' }} />
      </header>

      {/* ── フォーム ── */}
      <main
        style={{
          flex: 1,
          overflow: 'hidden',
          display: 'flex',
          flexDirection: 'column',
          padding: '14px 16px 16px',
          gap: '10px',
        }}
      >
        {/* 画面タイトル */}
        <h2 style={{ margin: 0, fontSize: '17px', fontWeight: 700, color: '#333', flexShrink: 0 }}>
          推しを登録する 🌸
        </h2>

        {/* 絵文字選択 */}
        <div style={{ flexShrink: 0, display: 'flex', flexDirection: 'column', gap: '8px' }}>
          {/* 選択中の絵文字プレビュー */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
            <div
              style={{
                width: '52px',
                height: '52px',
                borderRadius: '50%',
                background: `radial-gradient(circle, ${selectedColor}55, ${selectedColor}22)`,
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'center',
                fontSize: '28px',
                flexShrink: 0,
                border: `2px solid ${selectedColor}66`,
                transition: 'background 0.2s ease',
              }}
            >
              {selectedEmoji}
            </div>
            <span style={{ fontSize: '12px', color: '#aaa' }}>絵文字を選んでね</span>
          </div>

          {/* 絵文字グリッド（2行 × 6列） */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(6, 1fr)',
              gap: '6px',
            }}
          >
            {EMOJIS.map((emoji) => {
              const active = selectedEmoji === emoji
              return (
                <button
                  key={emoji}
                  onClick={() => setSelectedEmoji(emoji)}
                  style={{
                    aspectRatio: '1',
                    borderRadius: '10px',
                    border: active ? `2px solid ${selectedColor}` : '2px solid transparent',
                    backgroundColor: active ? `${selectedColor}18` : '#FFF0F5',
                    fontSize: '22px',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    transition: 'all 0.15s ease',
                    padding: 0,
                  }}
                >
                  {emoji}
                </button>
              )
            })}
          </div>
        </div>

        {/* 推し名入力 */}
        <div style={{ flexShrink: 0 }}>
          <input
            style={{ ...inputStyle, border: nameError ? '1.5px solid #ef4444' : inputStyle.border }}
            placeholder="推しの名前（必須）"
            value={name}
            onChange={(e) => handleNameChange(e.target.value)}
            maxLength={31}
          />
          <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: '3px', padding: '0 4px' }}>
            {nameError
              ? <span style={{ fontSize: '0.62rem', color: '#ef4444' }}>{nameError}</span>
              : <span />}
            <span style={{ fontSize: '0.62rem', color: name.length >= 28 ? '#ef4444' : 'var(--text-light)' }}>
              {name.length}/30
            </span>
          </div>
        </div>

        {/* カラーパレット */}
        <div style={{ flexShrink: 0, display: 'flex', flexDirection: 'column', gap: '6px' }}>
          <span style={{ fontSize: '12px', color: '#888', fontWeight: 600 }}>推し色を選んでね</span>
          {/* カラーグリッド（2行 × 6列） */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: 'repeat(6, 1fr)',
              gap: '8px',
            }}
          >
            {COLORS.map((color) => {
              const active = selectedColor === color
              return (
                <button
                  key={color}
                  onClick={() => setSelectedColor(color)}
                  style={{
                    aspectRatio: '1',
                    borderRadius: '50%',
                    backgroundColor: color,
                    border: active ? '3px solid white' : '2px solid transparent',
                    boxShadow: active
                      ? `0 0 0 2.5px ${color}, 0 2px 8px ${color}66`
                      : '0 1px 4px rgba(0,0,0,0.15)',
                    cursor: 'pointer',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    padding: 0,
                    transition: 'all 0.15s ease',
                    fontSize: '14px',
                    fontWeight: 700,
                    color: 'white',
                  }}
                >
                  {active ? '✓' : ''}
                </button>
              )
            })}
          </div>
        </div>

        {/* 月の予算入力 */}
        <div style={{ flexShrink: 0 }}>
          <span style={{ fontSize: '12px', color: '#888', fontWeight: 600, display: 'block', marginBottom: '6px' }}>
            月の予算（任意）
          </span>
          <div style={{ position: 'relative' }}>
            <span
              style={{
                position: 'absolute',
                left: '14px',
                top: '50%',
                transform: 'translateY(-50%)',
                fontSize: '14px',
                color: '#999',
                pointerEvents: 'none',
              }}
            >
              ¥
            </span>
            <input
              style={{ ...inputStyle, paddingLeft: '28px', border: budgetError ? '1.5px solid #ef4444' : inputStyle.border }}
              inputMode="numeric"
              placeholder="20000"
              value={budgetStr}
              onChange={(e) => handleBudgetChange(e.target.value)}
            />
          </div>
          {budgetError && (
            <span style={{ fontSize: '0.62rem', color: '#ef4444', marginTop: '3px', paddingLeft: '4px', display: 'block' }}>
              {budgetError}
            </span>
          )}
        </div>

        {/* スペーサー */}
        <div style={{ flex: 1, minHeight: 0 }} />

        {/* 登録するボタン */}
        <button
          onClick={handleSubmit}
          disabled={submitting}
          style={{
            flexShrink: 0,
            height: '52px',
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
          }}
        >
          {submitting ? '保存中…' : '登録する 🌸'}
        </button>
      </main>

      {/* ── プレミアム誘導モーダル ── */}
      {showPremiumModal && (
        <div
          onClick={() => setShowPremiumModal(false)}
          style={{
            position: 'fixed',
            inset: 0,
            backgroundColor: 'rgba(0,0,0,0.50)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            zIndex: 50,
            padding: '24px',
          }}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            style={{
              backgroundColor: 'white',
              borderRadius: '24px',
              padding: '32px 28px',
              width: '100%',
              maxWidth: '340px',
              textAlign: 'center',
              fontFamily: font,
            }}
          >
            <p style={{ fontSize: '44px', margin: '0 0 12px', lineHeight: 1 }}>💎</p>
            <h3
              style={{
                fontSize: '17px',
                fontWeight: 700,
                color: '#333',
                margin: '0 0 10px',
                lineHeight: 1.4,
              }}
            >
              プレミアムプランへ
              <br />
              アップグレードしよう！
            </h3>
            <p style={{ fontSize: '13px', color: '#999', margin: '0 0 24px', lineHeight: 1.7 }}>
              無料プランでは推しは
              <strong style={{ color: '#FF3D87' }}>3人まで</strong>
              登録できます。
              <br />
              プレミアムプランなら
              <strong style={{ color: '#FF3D87' }}>無制限</strong>
              に登録できます！
            </p>

            {/* プランの比較 */}
            <div
              style={{
                display: 'flex',
                gap: '8px',
                marginBottom: '24px',
              }}
            >
              <div
                style={{
                  flex: 1,
                  backgroundColor: '#FFF8F9',
                  borderRadius: '12px',
                  padding: '12px 8px',
                  border: '1.5px solid #FFE4EF',
                }}
              >
                <p style={{ margin: '0 0 4px', fontSize: '11px', color: '#aaa' }}>無料</p>
                <p style={{ margin: 0, fontSize: '13px', fontWeight: 700, color: '#555' }}>
                  推し 3人まで
                </p>
              </div>
              <div
                style={{
                  flex: 1,
                  background: 'linear-gradient(135deg, #FF3D87, #FF8FB8)',
                  borderRadius: '12px',
                  padding: '12px 8px',
                }}
              >
                <p style={{ margin: '0 0 4px', fontSize: '11px', color: 'rgba(255,255,255,0.8)' }}>
                  💎 プレミアム
                </p>
                <p style={{ margin: 0, fontSize: '13px', fontWeight: 700, color: 'white' }}>
                  推し 無制限
                </p>
              </div>
            </div>

            <Link
              href="/upgrade"
              style={{
                display: 'block',
                height: '48px',
                lineHeight: '48px',
                borderRadius: '12px',
                background: 'linear-gradient(135deg, #FF3D87, #FF8FB8)',
                color: 'white',
                fontSize: '15px',
                fontWeight: 700,
                textDecoration: 'none',
                boxShadow: '0 4px 16px rgba(255,61,135,0.35)',
                marginBottom: '10px',
              }}
            >
              プレミアムプランを見る →
            </Link>

            <button
              onClick={() => setShowPremiumModal(false)}
              style={{
                background: 'none',
                border: 'none',
                cursor: 'pointer',
                fontSize: '14px',
                color: '#aaa',
                fontFamily: font,
                padding: '4px 16px',
              }}
            >
              キャンセル
            </button>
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
