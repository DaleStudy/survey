import { Heading, Icon, Text } from 'daleui'
import { CopyStatus } from '@/components/CopyStatus'
import { CompareChart, ResultChart } from '@/components/ResultChart'
import { TotalChart } from '@/components/TotalChart'
import { SITE_URL } from '@/lib/og'
import { keepTogether } from '@/lib/text'
import { useShare } from '@/lib/useShare'
import { type Breakdown, FEW_ANSWERED, MIN_GROUP, type QuestionStat } from '@/results/aggregate'
import { type ComparisonView, groupedLines } from '@/results/comparisons'
import { displayOptions, isFolded, isResidual } from '@/results/order'
import { fillSlots, summarize } from '@/results/summaries'

// 결과 화면과 차트 공유 페이지가 함께 쓰는 카드. 집계(ResultSet)만 읽는다.

const percent = (share: number) => `${Math.round(share * 100)}%`

// 문항 카드. 요약의 첫 문장이 제목이고 질문은 그 위에 작게 둔다. 요약은 전체 응답 기준이라 집단별로 나눠 볼 때와 요약이 없는 문항은 질문이 제목이다.
// 카드는 한 줄에 하나씩 놓고, 넓은 화면에서는 글과 차트를 나란히 놓는다. figure 를 주면 주제의 대표 문항으로 보고 큰 숫자와 옅은 바탕을 더한다.
// 전체 응답의 차트는 선택지와 비율을 글자로 다 적으므로 표를 붙이지 않는다. 구간을 묶어 그린 문항만 원래 구간을 표로 보여 준다.
// total 을 주면 모두가 답한 문항은 인원을 적지 않는다. 전체 인원은 페이지 머리에 있고, 일부만 답한 문항만 기준이 달라 인원이 필요하다.
export function QuestionResult({ q, breakdown, edition, figure, total }: { q: QuestionStat; breakdown?: Breakdown; edition: string; figure?: string; total?: number }) {
  const groups = breakdown?.questions[q.id]
  const summary = groups ? undefined : summarize(edition, q.id, [q])
  const note = [
    q.answered !== total && `${q.answered.toLocaleString()}명이 답했어요.`,
    q.mean !== undefined && !groups && `평균은 5점 만점에 ${q.mean.toFixed(1)}점이에요.`,
    q.type === 'multi' && `여러 개 고를 수 있어서 합이 ${q.answered < FEW_ANSWERED ? '답한 사람 수' : '100%'}를 넘어요.`,
    q.answered < FEW_ANSWERED ? '응답자 수가 적어 비율 대신 인원으로 보여 줘요.' : q.answered < MIN_GROUP && '응답자 수가 적어 소수의 응답에 따라 비율이 크게 달라질 수 있어요.',
  ]
    .filter(Boolean)
    .join(' ')
  if (q.hidden) {
    return (
      <article style={{ ...card, flexDirection: 'row', gap: 14, alignItems: 'flex-start', padding: '20px 24px', border: 0, background: 'var(--colors-bg-neutral-hover)' }}>
        <Icon name="eyeOff" size="sm" />
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-4)' }}>
          <Heading level={3} size={5} wordBreak="cjk" style={{ fontSize: '1.0625rem', lineHeight: 1.5 }}>
            {q.label}
          </Heading>
          <Text>답한 사람이 없어요.</Text>
        </div>
      </article>
    )
  }
  return (
    <article id={q.id} style={{ ...card, ...(figure && summary && { background: 'var(--colors-bg-brand)', borderColor: 'var(--colors-bg-brand-active)' }) }}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-8)' }}>
        {summary && <Question text={q.label} />}
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--spacing-20) var(--spacing-40)' }}>
          <div style={{ flex: '1 1 240px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 'var(--spacing-8)' }}>
            <CardTitle title={summary?.title ?? q.label} figure={figure && summary && fillSlots(figure, [q])} />
            {summary?.detail && <Text style={{ lineHeight: 1.7, textWrap: 'pretty' }}>{keepTogether(summary.detail)}</Text>}
            {note && (
              <Text size="sm" muted style={{ textWrap: 'pretty' }}>
                {note}
              </Text>
            )}
          </div>
          <div style={{ flex: '2 1 380px', minWidth: 0, display: 'flex', flexDirection: 'column', justifyContent: 'center', gap: 'var(--spacing-12)' }}>
            {breakdown && groups ? <ResultChart q={q} breakdown={breakdown} groups={groups} /> : <TotalChart q={q} strong={summary?.strong ?? topOption(q)} />}
          </div>
        </div>
      </div>
      <CardFooter share={<ChartShareButton edition={edition} id={q.id} title={q.label} />}>
        {(groups || isFolded(q)) && (
          <table style={{ marginTop: 'var(--spacing-8)', borderCollapse: 'collapse', fontSize: 14 }}>
            <thead>
              <tr>
                <th scope="col" style={cell}>
                  선택지
                </th>
                {groups ? (
                  groups.map((g) => (
                    <th key={g.group} scope="col" style={cell}>
                      {breakdown?.groups.find((x) => x.code === g.group)?.label}
                    </th>
                  ))
                ) : (
                  <th scope="col" style={cell}>
                    비율
                  </th>
                )}
              </tr>
            </thead>
            <tbody>
              {/* 차트와 같은 순서 */}
              {displayOptions(q).map((o) => (
                <tr key={o.code}>
                  <th scope="row" style={{ ...cell, fontWeight: 400 }}>
                    {o.label}
                  </th>
                  {groups ? (
                    groups.map((g) => (
                      <td key={g.group} style={cell}>
                        {g.hidden ? '숨김' : percent(g.shares[o.code] ?? 0)}
                      </td>
                    ))
                  ) : (
                    <td style={cell}>
                      {percent(o.share)} ({o.count.toLocaleString()}명)
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </CardFooter>
    </article>
  )
}

// 요약이 없는 문항은 가장 많이 고른 선택지를 진하게 칠한다
function topOption(q: QuestionStat): Set<string> {
  const options = q.options.filter((o) => !isResidual(o.code))
  const top = Math.max(...options.map((o) => o.count))
  return new Set(options.filter((o) => o.count === top).map((o) => o.code))
}

// 질문과 결론. 결론이 있으면 그것이 제목이고 질문은 위에 작게 둔다. 대표 문항은 그 사이에 비율을 크게 적는다.
// 요약이 제목이 되면 질문은 카드 맨 위에 한 줄로 따로 둔다. 글과 차트를 나란히 놓아도 카드 폭을 다 써서 줄이 잘 바뀌지 않는다.
// 답처럼 굵은 제목과 헷갈리지 않게 질문은 Q 를 붙여 보라색으로 쓴다.
function Question({ text, asked = true }: { text: string; asked?: boolean }) {
  return (
    <p style={{ margin: 0, display: 'flex', gap: 8, fontSize: '0.9375rem', lineHeight: 1.5, fontWeight: 600, color: 'var(--colors-fg-brand)', textWrap: 'balance' }}>
      {asked && (
        <span aria-hidden="true" style={{ flex: 'none', fontWeight: 800 }}>
          Q.
        </span>
      )}
      <span>{text}</span>
    </p>
  )
}

function CardTitle({ title, figure }: { title: string; figure?: string }) {
  return (
    <>
      {figure && <BigPercent>{figure}</BigPercent>}
      <Heading level={3} size={5} wordBreak="cjk" style={{ fontSize: figure ? '1.375rem' : '1.1875rem', lineHeight: 1.45, fontWeight: 700, textWrap: 'balance' }}>
        {keepTogether(title)}
      </Heading>
    </>
  )
}

// 카드 아래 줄: 펼치면 나오는 표(있을 때만)와 공유 버튼
function CardFooter({ share, children }: { share: React.ReactNode; children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', gap: 'var(--spacing-12)', justifyContent: 'flex-end', alignItems: 'flex-start', paddingTop: 12, borderTop: '1px solid var(--colors-bg-neutral-hover)' }}>
      {children && (
        <details style={{ flex: 1, minWidth: 0 }}>
          <summary style={{ cursor: 'pointer', padding: '8px 0', fontSize: 14, fontWeight: 600 }}>표로 보기</summary>
          <div style={{ overflowX: 'auto' }}>{children}</div>
        </details>
      )}
      {share}
    </div>
  )
}

// 대표 문항과 핵심 인사이트의 큰 비율
export function BigPercent({ children }: { children: string }) {
  return (
    <span style={{ fontSize: 'clamp(2.75rem, 1.5vw + 2.25rem, 3.5rem)', lineHeight: 1.05, fontWeight: 800, letterSpacing: '-0.04em', color: 'var(--colors-fg-brand)', fontVariantNumeric: 'tabular-nums' }}>
      {children.replace('%', '')}
      <span style={{ fontSize: '0.5em' }}>%</span>
    </span>
  )
}

// 여러 문항을 한 차트로. 집단별 보기를 골라도 전체 응답으로 그린다.
export function ComparisonResult({ view, breakdown, edition }: { view: ComparisonView; breakdown?: Breakdown; edition: string }) {
  const { comparison, series } = view
  const summary = summarize(edition, `compare-${comparison.id}`, series.map((s) => s.q))
  // 표는 차트와 같은 줄. diverging 은 문항마다 선택지가 달라서 문항별로 이어 붙인다.
  const rows =
    comparison.layout === 'grouped'
      ? groupedLines(view).map((l) => ({ key: l.code, label: l.label, cells: l.shares.map((s) => (s === undefined ? '–' : percent(s))) }))
      : series.flatMap(({ q }, i) =>
          displayOptions(q).map((o) => ({ key: `${q.id}:${o.code}`, label: o.label, cells: series.map((_, j) => (i === j ? percent(o.share) : '')) })),
        )
  return (
    <article id={`compare-${comparison.id}`} style={card}>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-8)' }}>
        {summary && <Question text={comparison.title} asked={false} />}
        <CardTitle title={summary?.title ?? comparison.title} />
        {summary?.detail && <Text style={{ lineHeight: 1.7, textWrap: 'pretty' }}>{keepTogether(summary.detail)}</Text>}
        <Text size="sm" muted>
          {series.map((s) => `${s.name} ${s.q.answered.toLocaleString()}명`).join(' · ')}이 답했어요.
          {comparison.note && ` ${comparison.note}`}
          {breakdown && ' 집단별로 나누지 않은 전체 응답이에요.'}
        </Text>
      </div>
      <CompareChart view={view} />
      <CardFooter share={<ChartShareButton edition={edition} id={`compare-${comparison.id}`} title={comparison.title} />}>
        <table style={{ marginTop: 'var(--spacing-8)', borderCollapse: 'collapse', fontSize: 14 }}>
          <thead>
            <tr>
              <th scope="col" style={cell}>
                선택지
              </th>
              {series.map((s) => (
                <th key={s.q.id} scope="col" style={cell}>
                  {s.name}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((r) => (
              <tr key={r.key}>
                <th scope="row" style={{ ...cell, fontWeight: 400 }}>
                  {r.label}
                </th>
                {r.cells.map((c, i) => (
                  <td key={series[i].q.id} style={cell}>
                    {c}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </CardFooter>
    </article>
  )
}

const card: React.CSSProperties = {
  // 공유 페이지에서 #<id> 로 들어올 때 위에 붙는 나눠 보기 막대에 가리지 않게
  scrollMarginTop: 126,
  minWidth: 0,
  boxSizing: 'border-box',
  display: 'flex',
  flexDirection: 'column',
  gap: 'var(--spacing-20)',
  padding: 'clamp(16px, 4vw, 28px) clamp(16px, 4vw, 28px) 12px',
  borderRadius: 'var(--radii-lg)',
  border: '1px solid var(--colors-bg-neutral-hover)',
}

const cell: React.CSSProperties = {
  padding: 'var(--spacing-4) var(--spacing-12)',
  borderBottom: '1px solid var(--colors-bg-neutral-hover)',
  textAlign: 'left',
}

// 차트 한 장의 공유 주소(/<회차>/results/<id>)를 복사하거나 OS 공유 창으로 보낸다. 집단별 보기는 담지 않는다.
// 카드 아래 줄에서 표와 나란히 놓이도록 아이콘만 둔다. 무엇을 하는지는 aria-label 과 title 로 알린다.
function ChartShareButton({ edition, id, title }: { edition: string; id: string; title: string }) {
  // 지금 보고 있는 사이트의 주소로 만든다. 미리보기에서 운영 주소를 주면, 운영은 공개일 전에 결과를 숨겨서 404 가 난다.
  // 서버 렌더링에는 창이 없어서 운영 주소를 쓴다. 주소는 누를 때만 쓰이고 화면에 그리지 않는다.
  const origin = typeof window === 'undefined' ? SITE_URL : window.location.origin
  const { nativeShare, status, copy, share } = useShare(`${origin}/${edition}/results/${id}`, title)
  const label = nativeShare ? '이 차트 공유하기' : '이 차트 링크 복사하기'
  return (
    <span style={{ flexShrink: 0 }}>
      <button
        type="button"
        onClick={nativeShare ? share : copy}
        aria-label={`${title}: ${label}`}
        title={label}
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          justifyContent: 'center',
          minWidth: 36,
          minHeight: 36,
          padding: 0,
          border: '1px solid var(--colors-border-neutral)',
          borderRadius: 'var(--radii-md)',
          background: 'var(--colors-app-bg)',
          color: status === 'copied' ? 'var(--colors-fg-brand)' : status === 'failed' ? 'var(--colors-fg-danger)' : 'var(--colors-fg-neutral)',
          cursor: 'pointer',
        }}
      >
        {/* 색만으로 알리지 않게 아이콘도 바꾼다 */}
        <Icon name={nativeShare ? 'share2' : status === 'copied' ? 'check' : status === 'failed' ? 'circleAlert' : 'link'} size="sm" />
      </button>
      <CopyStatus status={status} copied="이 차트 링크를 복사했어요." />
    </span>
  )
}
