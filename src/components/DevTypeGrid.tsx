import { Tag, Text } from 'daleui'
import { DEV_TYPES } from '@/lib/devType'

// 여섯 유형을 나란히 보여 준다. 다른 유형과 견줘 볼 수 있어야 "너는 어떤 유형?" 하고 물을 거리가 생긴다.
// current 를 주면 그 유형에 currentLabel 을 붙여 강조한다. 여섯이 고르게 나뉘도록 세 열을 넘기지 않는다.
// 유형 공유 페이지로 잇지 않는다 — 그 페이지는 들어온 사람에게 "친구의 유형"으로 보여 준다.
export function DevTypeGrid({ current, currentLabel }: { current?: string; currentLabel?: string }) {
  return (
    <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(max(140px, calc((100% - 2 * var(--spacing-16)) / 3)), 1fr))', gap: 'var(--spacing-16)' }}>
      {DEV_TYPES.map((t) => {
        const mine = t.slug === current
        return (
          <li
            key={t.slug}
            style={{
              overflow: 'hidden',
              borderRadius: 'var(--radii-lg)',
              background: 'var(--colors-app-bg)',
              border: mine ? '2px solid var(--colors-border-brand-active)' : '1px solid var(--colors-bg-brand-active)',
            }}
          >
            <img src={`/types/${t.slug}.jpg`} alt="" width={1200} height={630} loading="lazy" style={{ display: 'block', width: '100%', height: 'auto' }} />
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--spacing-8)', alignItems: 'center', padding: mine ? '15px 19px' : 'var(--spacing-16) var(--spacing-20)' }}>
              <Text size="lg" weight="bold">
                {t.name}
              </Text>
              {mine && currentLabel && <Tag tone="brand">{currentLabel}</Tag>}
            </div>
          </li>
        )
      })}
    </ul>
  )
}

// 유형 공유 페이지의 여섯 유형. 작은 그림과 이름, 유형을 정한 두 답을 한 줄씩 보여 준다.
export function DevTypeList({ current }: { current: string }) {
  return (
    <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(min(100%, 320px), 1fr))', gap: 'var(--spacing-16)' }}>
      {DEV_TYPES.map((t) => {
        const mine = t.slug === current
        return (
          <li
            key={t.slug}
            aria-current={mine ? 'true' : undefined}
            style={{
              display: 'flex',
              gap: 14,
              alignItems: 'center',
              padding: mine ? 11 : 12,
              borderRadius: 'var(--radii-lg)',
              border: mine ? '2px solid var(--colors-border-brand-active)' : '1px solid var(--colors-bg-neutral-hover)',
              background: mine ? 'var(--colors-bg-brand)' : undefined,
            }}
          >
            <img src={`/types/${t.slug}.jpg`} alt="" width={96} height={64} loading="lazy" style={{ flex: 'none', width: 96, height: 64, objectFit: 'cover', borderRadius: 10 }} />
            <span style={{ display: 'flex', flexDirection: 'column', gap: 2, minWidth: 0 }}>
              <Text weight="bold" style={{ color: 'var(--colors-fg-neutral-active)' }}>
                {t.name}
              </Text>
              <Text size="sm">{t.basis}</Text>
            </span>
          </li>
        )
      })}
    </ul>
  )
}
