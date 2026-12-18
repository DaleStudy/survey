import { createFileRoute, getRouteApi } from '@tanstack/react-router'
import { Heading, Text } from 'daleui'
import { AdminDaily } from '@/components/Admin'
import { findEdition, isClosed } from '@/editions'
import { koDate } from '@/lib/date'
import { publishedResult } from '@/results'

const admin = getRouteApi('/admin')

// 회차가 어떻게 흘러가는지 한눈에: 숫자 카드, 날짜별 응답, 많이 건너뛴 문항. 데이터는 부모(/admin)가 받는다.
export const Route = createFileRoute('/admin/')({
  component: Status,
})

const DAY = 86_400_000
// 한국 날짜(YYYY-MM-DD) 또는 ISO 시각
const time = (iso: string) => new Date(iso.length === 10 ? `${iso}T00:00:00+09:00` : iso).getTime()
// 건너뛴 문항 표에 올리는 개수
const SKIPPED_ROWS = 5

function Status() {
  const { edition: editionId, summary } = admin.useLoaderData()
  const edition = findEdition(editionId)
  const today = new Date().toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' })
  const todayCount = summary.daily.find((d) => d.date === today)?.count ?? 0
  const closed = edition ? isClosed(edition) : false

  // 응답 기간 중 지난 날수. 시작일이 없으면 첫 응답일부터 센다.
  const start = edition?.opensAt ?? summary.daily[0]?.date
  const end = closed && edition?.closesAt ? time(edition.closesAt) : Date.now()
  const elapsed = start ? Math.max(1, Math.ceil((end - time(start)) / DAY)) : 0
  const firstDays = start ? summary.daily.filter((d) => time(d.date) < time(start) + 3 * DAY).reduce((n, d) => n + d.count, 0) : 0

  const skipped = summary.stats
    .filter((q) => q.type !== 'long' && q.shown > 0 && q.answered < q.shown)
    .map((q) => ({ ...q, rate: q.answered / q.shown }))
    .sort((a, b) => a.rate - b.rate)
    .slice(0, SKIPPED_ROWS)

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-20)' }}>
      <section aria-label="요약" className="admin-stats">
        <Stat label="총 응답" value={summary.total.toLocaleString()} unit="건" note={closed ? undefined : `오늘 ${todayCount.toLocaleString()}건`} />
        <Stat
          label="첫 3일에 모인 응답"
          value={firstDays.toLocaleString()}
          unit={summary.total ? `건 · ${Math.round((firstDays / summary.total) * 100)}%` : '건'}
        />
        <Stat label="하루 평균" value={elapsed ? (summary.total / elapsed).toFixed(1) : '0'} unit="건" note={elapsed ? `${elapsed}일 동안` : undefined} />
        <Schedule editionId={editionId} />
      </section>

      <AdminDaily daily={summary.daily} closesAt={edition?.closesAt} />

      <section aria-labelledby="skipped-title" className="admin-panel" style={{ padding: 'var(--spacing-20) var(--spacing-24)', gap: 'var(--spacing-12)' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-4)' }}>
          <Heading level={2} size={5} id="skipped-title">
            많이 건너뛴 문항
          </Heading>
          <Text size="sm" muted>
            문항을 본 사람 가운데 답한 비율이에요. 다음 회차 문항을 고칠 때 참고하세요.
          </Text>
        </div>
        {skipped.length === 0 ? (
          <Text muted>건너뛴 문항이 없어요.</Text>
        ) : (
          <table className="admin-table" aria-labelledby="skipped-title">
            <thead>
              <tr>
                <th>문항</th>
                <th style={{ width: '8em' }}>주제</th>
                <th style={{ width: '6em', textAlign: 'right' }}>본 사람</th>
                <th style={{ width: '6em', textAlign: 'right' }}>답한 비율</th>
              </tr>
            </thead>
            <tbody>
              {skipped.map((q) => (
                <tr key={q.id}>
                  <td data-label="문항" style={{ color: 'var(--colors-fg-neutral-active)' }}>
                    {q.label}
                  </td>
                  <td data-label="주제">{q.section}</td>
                  <td data-label="본 사람" style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                    {q.shown.toLocaleString()}명
                  </td>
                  <td data-label="답한 비율" style={{ textAlign: 'right', fontVariantNumeric: 'tabular-nums', fontWeight: 700 }}>
                    {Math.round(q.rate * 100)}%
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
    </div>
  )
}

// 넷째 카드: 응답을 받는 동안은 마감까지, 마감 뒤에는 결과 공개까지 남은 날
function Schedule({ editionId }: { editionId: string }) {
  const edition = findEdition(editionId)
  if (!edition) return null
  const left = (iso: string) => Math.max(0, Math.ceil((time(iso) - Date.now()) / DAY))
  if (!isClosed(edition) && edition.closesAt) return <Stat label="마감까지" value={String(left(edition.closesAt))} unit="일" note={`${koDate(edition.closesAt)} 마감`} />
  if (!edition.resultsAt) return null
  if (publishedResult(edition.id)) return <Stat label="결과 공개" value="공개함" note={koDate(edition.resultsAt)} />
  return <Stat label="결과 공개까지" value={String(left(edition.resultsAt))} unit="일" note={`${koDate(edition.resultsAt)} 0시 자동 공개`} brand />
}

function Stat({ label, value, unit, brand, note }: { label: string; value: string; unit?: string; brand?: boolean; note?: string }) {
  return (
    <div className="admin-panel admin-stat" style={brand ? { background: 'var(--colors-bg-solid-brand)', color: 'var(--colors-fg-solid-brand)' } : undefined}>
      <span className="admin-stat-label" style={brand ? { color: 'inherit' } : undefined}>
        {label}
      </span>
      <span className="admin-stat-value" style={brand ? { color: 'inherit' } : undefined}>
        {value}
        {unit && <span style={{ fontSize: '1rem', fontWeight: 600 }}> {unit}</span>}
      </span>
      {note && (
        <span className="admin-stat-label" style={brand ? { color: 'inherit' } : undefined}>
          {note}
        </span>
      )}
    </div>
  )
}
