import { Link } from '@tanstack/react-router'
import { Icon, Tag } from 'daleui'
import { EDITIONS, isClosed, nextEditionYear } from '@/editions'
import { koDate } from '@/lib/date'
import { publishedResult } from '@/results'

// 결과 화면 머리의 회차 카드 줄. 지금 보는 회차, 결과를 공개한 다른 회차, 응답을 받는 회차를 오래된 것부터 놓고,
// 응답을 받는 회차가 없으면 끝에 다음 회차 자리를 둔다(홈의 EditionTimeline 과 같은 규칙).
// 다음 회차 자리는 아직 내용이 없다는 뜻이라 점선으로만 비워 두고, 불러오는 중처럼 보이는 움직임은 넣지 않는다.
export function EditionStrip({ current }: { current: string }) {
  const editions = [...EDITIONS].reverse().filter((e) => e.id === current || publishedResult(e.id) || (e.survey && !isClosed(e)))
  const anyOpen = EDITIONS.some((e) => e.survey && !isClosed(e))
  return (
    <nav aria-label="회차">
      <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexWrap: 'wrap', gap: 'var(--spacing-12)' }}>
        {editions.map((e) => {
          const result = publishedResult(e.id)
          const here = e.id === current
          const open = e.survey && !isClosed(e)
          const period = e.opensAt && e.closesAt ? `${koDate(e.opensAt)} – ${koDate(e.closesAt)}` : undefined
          const detail = [period, result ? `${result.total.toLocaleString()}명` : undefined].filter(Boolean).join(' · ')
          const body = (
            <>
              <span style={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
                <span style={yearStyle}>{e.id}</span>
                {detail && <span style={detailStyle}>{detail}</span>}
              </span>
              <span style={{ marginLeft: 'auto' }}>
                {here ? <Tag tone="brand">지금 보는 중</Tag> : open ? <Tag tone="success">응답 받는 중</Tag> : e.sample ? <Tag tone="warning">예시</Tag> : null}
              </span>
            </>
          )
          return (
            <li key={e.id} style={{ display: 'flex' }}>
              {here ? (
                <span aria-current="page" style={{ ...card, borderColor: 'var(--colors-fg-brand)' }}>
                  {body}
                </span>
              ) : (
                <Link to={result ? '/$edition/results' : '/$edition'} params={{ edition: e.id }} style={{ ...card, color: 'inherit', textDecoration: 'none' }}>
                  {body}
                </Link>
              )}
            </li>
          )
        })}
        {!anyOpen && (
          <li style={{ display: 'flex' }}>
            <span style={{ ...card, borderStyle: 'dashed', flexDirection: 'column', alignItems: 'flex-start', gap: 2 }}>
              <span style={{ display: 'flex', width: '100%', alignItems: 'center', gap: 'var(--spacing-12)' }}>
                <span style={{ ...yearStyle, color: 'var(--colors-fg-neutral-placeholder)' }}>{nextEditionYear()}</span>
                <span style={{ marginLeft: 'auto' }}>
                  <Tag tone="neutral">준비 중</Tag>
                </span>
              </span>
              <span style={detailStyle}>다음 설문을 준비하고 있어요</span>
              <a
                href="https://dales.link/discord"
                target="_blank"
                rel="noopener noreferrer"
                style={{ display: 'inline-flex', gap: 6, alignItems: 'center', minHeight: 32, fontSize: '0.875rem', color: 'var(--colors-fg-brand)', fontWeight: 600, textDecoration: 'none' }}
              >
                <Icon name="Discord" size="sm" /> Discord에서 소식 받기
              </a>
            </span>
          </li>
        )}
      </ul>
    </nav>
  )
}

const card: React.CSSProperties = {
  display: 'flex',
  alignItems: 'center',
  gap: 'var(--spacing-12)',
  minWidth: 230,
  padding: '12px 16px',
  borderRadius: 'var(--radii-md)',
  border: '1px solid var(--colors-border-neutral)',
  background: 'var(--colors-app-bg)',
}
const yearStyle: React.CSSProperties = { fontSize: '1.125rem', fontWeight: 700, color: 'var(--colors-fg-neutral-active)' }
const detailStyle: React.CSSProperties = { fontSize: '0.8125rem', color: 'var(--colors-fg-neutral-placeholder)' }
