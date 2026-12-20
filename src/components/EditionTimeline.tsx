import { Link } from '@tanstack/react-router'
import { Icon, Tag } from 'daleui'
import { EDITIONS, isClosed } from '@/editions'
import { koDate } from '@/lib/date'
import { publishedResult } from '@/results'

// 홈의 "해마다 기록해요". 오래된 회차부터 한 줄로 잇고, 응답을 받는 회차가 없으면 끝에 다음 회차 자리를 둔다.
// 회차마다 지금 할 수 있는 일(참여, 결과 보기)은 결과 아카이브(EditionList)가 맡는다.
export function EditionTimeline() {
  const editions = [...EDITIONS].reverse()
  const anyOpen = editions.some((e) => e.survey && !isClosed(e))
  return (
    <ol
      style={{
        listStyle: 'none',
        margin: 0,
        padding: 0,
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 300px), 1fr))',
      }}
    >
      {editions.map((e) => {
        const result = publishedResult(e.id)
        const open = e.survey && !isClosed(e)
        const period = e.opensAt && e.closesAt ? `${koDate(e.opensAt)} – ${koDate(e.closesAt)}` : undefined
        const status = result ? `${result.total.toLocaleString()}명 참여 · 결과 공개` : open ? '응답을 받고 있어요' : e.resultsAt ? `${koDate(e.resultsAt)}에 결과 공개` : '결과를 준비하고 있어요'
        return (
          <li key={e.id} style={item}>
            <span aria-hidden="true" style={{ ...dot, background: 'var(--colors-bg-solid-brand)' }} />
            <span style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--spacing-8)', alignItems: 'center', minHeight: 28 }}>
              <span style={{ fontSize: '0.875rem', fontWeight: 700, color: 'var(--colors-fg-brand)' }}>{e.id}</span>
              {open && <Tag tone="success">응답 받는 중</Tag>}
              {e.sample && <Tag tone="warning">예시</Tag>}
            </span>
            <Link
              to={result ? '/$edition/results' : '/$edition'}
              params={{ edition: e.id }}
              style={{ fontSize: '1.25rem', lineHeight: 1.4, fontWeight: 700, color: 'var(--colors-fg-neutral-active)', textDecoration: 'none' }}
            >
              {/* 누가 하는지는 홈에 이미 있어서 짧게 쓴다 */}
              {e.title.replace('달레 스터디 ', '')}
            </Link>
            <span style={{ fontSize: '0.9375rem' }}>{[period, status].filter(Boolean).join(' · ')}</span>
          </li>
        )
      })}
      {!anyOpen && (
        <li style={item}>
          <span aria-hidden="true" style={{ ...dot, border: '2px solid var(--colors-bg-neutral-active)', background: 'var(--colors-app-bg)' }} />
          <span style={{ display: 'flex', alignItems: 'center', minHeight: 28, fontSize: '0.875rem', fontWeight: 700 }}>다음 회차</span>
          <span style={{ fontSize: '1.25rem', lineHeight: 1.4, fontWeight: 700, color: 'var(--colors-fg-neutral-active)' }}>다음 설문을 준비하고 있어요</span>
          <a
            href="https://dales.link/discord"
            target="_blank"
            rel="noopener noreferrer"
            style={{ display: 'inline-flex', gap: 6, alignItems: 'center', alignSelf: 'flex-start', minHeight: 44, color: 'var(--colors-fg-brand)', fontWeight: 600, textDecoration: 'none' }}
          >
            <Icon name="Discord" size="sm" /> Discord에서 소식 받기
          </a>
        </li>
      )}
    </ol>
  )
}

// 줄은 칸마다 긋는다. 넓은 화면에서는 이어져 한 줄이 되고, 좁아서 쌓이면 회차마다 줄이 생긴다.
const item: React.CSSProperties = {
  position: 'relative',
  display: 'flex',
  flexDirection: 'column',
  gap: 'var(--spacing-8)',
  padding: '28px 24px 24px 0',
  borderTop: '2px solid var(--colors-bg-neutral-hover)',
}
// 위쪽 선 위에 얹는 점. 공개했거나 진행 중인 회차는 채우고, 다음 회차는 비운다.
const dot: React.CSSProperties = { position: 'absolute', top: -9, left: 0, width: 16, height: 16, boxSizing: 'border-box', borderRadius: 'var(--radii-full)' }
