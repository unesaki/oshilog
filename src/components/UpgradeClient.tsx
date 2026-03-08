'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'

const font = 'var(--font-zen-maru), "Hiragino Maru Gothic ProN", sans-serif'

const FREE_FEATURES = [
  { label: '推し登録', value: '最大3人' },
  { label: '支出記録', value: '無制限', ok: true },
  { label: '月別サマリー', value: '✅' },
  { label: 'CSVエクスポート', value: '—' },
  { label: '年間レポート', value: '—' },
]

const PREMIUM_FEATURES = [
  { label: '推し登録', value: '無制限 🎉' },
  { label: '支出記録', value: '無制限', ok: true },
  { label: '月別サマリー', value: '✅' },
  { label: 'CSVエクスポート', value: '✅ (v2)' },
  { label: '年間レポート', value: '✅ (v2)' },
]

export default function UpgradeClient() {
  const router = useRouter()
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState<string | null>(null)

  async function handleUpgrade() {
    setLoading(true)
    setError(null)
    try {
      const res = await fetch('/api/stripe/checkout', { method: 'POST' })
      if (!res.ok) throw new Error('セッション作成に失敗しました')
      const { url } = await res.json()
      if (!url) throw new Error('URLが取得できませんでした')
      window.location.href = url
    } catch (e) {
      setError(e instanceof Error ? e.message : 'エラーが発生しました')
      setLoading(false)
    }
  }

  return (
    <div
      style={{
        height: '100svh',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: '#FFF8F9',
        fontFamily: font,
        overflowY: 'auto',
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
          onClick={() => router.back()}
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

        <div style={{ width: '72px' }} />
      </header>

      {/* ── コンテンツ ── */}
      <main
        style={{
          flex: 1,
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          padding: '28px 20px 40px',
          gap: '20px',
        }}
      >
        {/* ヒーロー */}
        <div style={{ textAlign: 'center' }}>
          <div
            style={{
              width: '72px',
              height: '72px',
              borderRadius: '50%',
              background: 'linear-gradient(135deg, #FF3D87, #FF8FB8)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: '36px',
              margin: '0 auto 16px',
              boxShadow: '0 6px 24px rgba(255,61,135,0.35)',
            }}
          >
            💎
          </div>
          <h2
            style={{
              fontSize: '22px',
              fontWeight: 700,
              color: '#333',
              margin: '0 0 8px',
              lineHeight: 1.3,
            }}
          >
            プレミアムプランで
            <br />
            推し活をもっと楽しく！
          </h2>
          <p style={{ fontSize: '14px', color: '#aaa', margin: 0 }}>
            月額 <strong style={{ fontSize: '20px', color: '#FF3D87' }}>¥480</strong> で推し無制限
          </p>
        </div>

        {/* 比較表 */}
        <div style={{ width: '100%', maxWidth: '400px' }}>
          {/* テーブルヘッダー */}
          <div
            style={{
              display: 'grid',
              gridTemplateColumns: '1fr 1fr 1fr',
              gap: '0',
              marginBottom: '8px',
              padding: '0 0 0 120px',
            }}
          >
            <div
              style={{
                textAlign: 'center',
                fontSize: '11px',
                fontWeight: 600,
                color: '#aaa',
              }}
            >
              無料
            </div>
            <div
              style={{
                textAlign: 'center',
                fontSize: '11px',
                fontWeight: 700,
                color: '#FF3D87',
              }}
            >
              💎 プレミアム
            </div>
          </div>

          {/* テーブル本体 */}
          <div
            style={{
              backgroundColor: 'white',
              borderRadius: '16px',
              overflow: 'hidden',
              boxShadow: '0 2px 16px rgba(0,0,0,0.06)',
            }}
          >
            {FREE_FEATURES.map((feat, i) => {
              const premium = PREMIUM_FEATURES[i]
              const isLast = i === FREE_FEATURES.length - 1
              return (
                <div
                  key={feat.label}
                  style={{
                    display: 'grid',
                    gridTemplateColumns: '1fr 1fr 1fr',
                    alignItems: 'center',
                    padding: '13px 16px',
                    borderBottom: isLast ? 'none' : '1px solid #FFF5F8',
                    backgroundColor: i % 2 === 0 ? 'white' : '#FFFAFC',
                  }}
                >
                  <span style={{ fontSize: '13px', fontWeight: 600, color: '#555' }}>
                    {feat.label}
                  </span>
                  <span
                    style={{
                      fontSize: '12px',
                      color: feat.value === '—' ? '#ddd' : '#888',
                      textAlign: 'center',
                    }}
                  >
                    {feat.value}
                  </span>
                  <span
                    style={{
                      fontSize: '12px',
                      fontWeight: 700,
                      color: premium.value === '—' ? '#ddd' : '#FF3D87',
                      textAlign: 'center',
                    }}
                  >
                    {premium.value}
                  </span>
                </div>
              )
            })}
          </div>
        </div>

        {/* 特徴ハイライト */}
        <div
          style={{
            width: '100%',
            maxWidth: '400px',
            display: 'flex',
            flexDirection: 'column',
            gap: '8px',
          }}
        >
          {[
            { emoji: '🌸', text: '推しを無制限に登録できる' },
            { emoji: '📊', text: 'CSVエクスポートで家計簿アプリと連携（v2）' },
            { emoji: '🎉', text: '年間推し活レポートで振り返り（v2）' },
          ].map((item) => (
            <div
              key={item.text}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: '10px',
                backgroundColor: 'white',
                borderRadius: '12px',
                padding: '12px 14px',
                boxShadow: '0 1px 8px rgba(0,0,0,0.05)',
              }}
            >
              <span style={{ fontSize: '20px', flexShrink: 0 }}>{item.emoji}</span>
              <span style={{ fontSize: '13px', color: '#555' }}>{item.text}</span>
            </div>
          ))}
        </div>

        {/* エラー表示 */}
        {error && (
          <p
            style={{
              fontSize: '13px',
              color: '#ff4d4d',
              backgroundColor: '#fff5f5',
              borderRadius: '8px',
              padding: '10px 16px',
              margin: 0,
              width: '100%',
              maxWidth: '400px',
              textAlign: 'center',
              boxSizing: 'border-box',
            }}
          >
            {error}
          </p>
        )}

        {/* CTA ボタン */}
        <div style={{ width: '100%', maxWidth: '400px', display: 'flex', flexDirection: 'column', gap: '10px' }}>
          <button
            onClick={handleUpgrade}
            disabled={loading}
            style={{
              width: '100%',
              height: '56px',
              borderRadius: '14px',
              border: 'none',
              cursor: loading ? 'not-allowed' : 'pointer',
              background: loading
                ? 'linear-gradient(135deg, #ffb6d0, #ffd6e7)'
                : 'linear-gradient(135deg, #FF3D87, #FF8FB8)',
              color: 'white',
              fontSize: '16px',
              fontWeight: 700,
              fontFamily: font,
              boxShadow: loading ? 'none' : '0 6px 22px rgba(255,61,135,0.40)',
              transition: 'all 0.2s ease',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              gap: '6px',
            }}
          >
            {loading ? (
              '処理中…'
            ) : (
              <>
                <span>💎</span>
                <span>プレミアムにする</span>
                <span style={{ fontSize: '13px', opacity: 0.85 }}>月額¥480</span>
              </>
            )}
          </button>

          <p
            style={{
              fontSize: '11px',
              color: '#ccc',
              textAlign: 'center',
              margin: 0,
              lineHeight: 1.6,
            }}
          >
            いつでもキャンセル可能 · Stripe による安全な決済
          </p>
        </div>
      </main>
    </div>
  )
}
