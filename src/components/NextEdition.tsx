import { Icon, Tag, Text } from 'daleui'
import { nextEditionYear, openEditions } from '@/editions'

// 응답을 받는 회차가 없을 때 다음 회차를 알리는 자리(홈의 EditionTimeline 과 같은 규칙). 결과 아카이브 맨 위와 결과 화면 끝에 둔다.
// 아직 정하지 않은 회차 이름 대신 해만 적고, 내용이 없다는 뜻으로 점선으로만 비워 둔다.
export function NextEdition() {
  if (openEditions().length > 0) return null
  return (
    <div
      style={{
        display: 'flex',
        flexWrap: 'wrap',
        gap: 'var(--spacing-16) var(--spacing-24)',
        alignItems: 'center',
        padding: 'var(--spacing-24) 28px',
        borderRadius: 'var(--radii-lg)',
        border: '1px dashed var(--colors-border-neutral-active)',
      }}
    >
      <div style={{ flex: '1 1 320px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 6 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--spacing-8)', alignItems: 'center' }}>
          <Tag tone="neutral">준비 중</Tag>
          <Text size="sm" muted>
            다음 설문을 준비하고 있어요
          </Text>
        </div>
        <span style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--colors-fg-neutral-placeholder)' }}>{nextEditionYear()}년 설문</span>
      </div>
      <a
        href="https://dales.link/discord"
        target="_blank"
        rel="noopener noreferrer"
        style={{
          display: 'inline-flex',
          gap: 6,
          alignItems: 'center',
          minHeight: 44,
          padding: '0 var(--spacing-16)',
          borderRadius: 'var(--radii-md)',
          border: '1px solid var(--colors-border-neutral-active)',
          color: 'var(--colors-fg-neutral)',
          fontWeight: 600,
          textDecoration: 'none',
        }}
      >
        <Icon name="Discord" size="sm" /> Discord에서 소식 받기
      </a>
    </div>
  )
}
