import { Heading, Icon, Text } from 'daleui'
import { CopyStatus } from '@/components/CopyStatus'
import { CompareChart, ResultChart } from '@/components/ResultChart'
import { SITE_URL } from '@/lib/og'
import { keepPercent } from '@/lib/text'
import { useShare } from '@/lib/useShare'
import { type Breakdown, FEW_ANSWERED, MIN_GROUP, type QuestionStat } from '@/results/aggregate'
import { type ComparisonView, groupedLines } from '@/results/comparisons'
import { displayOptions } from '@/results/order'
import { summarize } from '@/results/summaries'

// 결과 화면과 차트 공유 페이지가 함께 쓰는 카드. 집계(ResultSet)만 읽는다.

const percent = (share: number) => `${Math.round(share * 100)}%`

// 한 선택지가 이만큼 넘게 골라지면 카드 머리에 큰 숫자로 적는다. 차트만으로는 "대부분이 그렇다"는 것이 한눈에 안 들어온다.
const LEAD_SHARE = 0.75

// 전체 보기에서 압도적인 선택지. 답한 사람이 적으면 몇 명의 답에 따라 비율이 크게 달라져서 큰 숫자로 내세우지 않는다.
function leadOption(q: QuestionStat) {
  if (q.type === 'scale' || q.answered < MIN_GROUP) return undefined
  const top = q.options.reduce((a, b) => (b.share > a.share ? b : a), q.options[0])
  return top && top.share >= LEAD_SHARE ? top : undefined
}

export function QuestionResult({ q, breakdown, edition }: { q: QuestionStat; breakdown?: Breakdown; edition: string }) {
  const groups = breakdown?.questions[q.id]
  // 큰 숫자는 전체 응답 기준이라 집단별로 나눠 볼 때는 두지 않는다
  const lead = groups ? undefined : leadOption(q)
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
    <article id={q.id} style={card}>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--spacing-12) var(--spacing-24)', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <Heading level={3} size={5} wordBreak="cjk" style={{ flex: '1 1 200px', lineHeight: 1.4 }}>
          {q.label}
        </Heading>
        <div style={{ display: 'flex', gap: 'var(--spacing-16)', alignItems: 'flex-start', marginLeft: 'auto' }}>
          {q.mean !== undefined && (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end' }}>
              <Text size="sm" weight="semibold" muted>
                평균
              </Text>
              <span style={{ fontSize: '1.875rem', fontWeight: 800, lineHeight: 1.1, color: 'var(--colors-fg-brand)', fontVariantNumeric: 'tabular-nums' }}>
                {q.mean.toFixed(1)}
                <span style={{ fontSize: '1rem', fontWeight: 600, color: 'var(--colors-fg-neutral-placeholder)' }}> / 5</span>
              </span>
            </div>
          )}
          {lead && (
            <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'flex-end', maxWidth: 180, textAlign: 'right' }}>
              <span style={{ fontSize: '1.875rem', fontWeight: 800, lineHeight: 1.1, color: 'var(--colors-fg-brand)', fontVariantNumeric: 'tabular-nums' }}>
                {percent(lead.share)}
              </span>
              <Text size="sm" weight="semibold" muted>
                {lead.label}
              </Text>
            </div>
          )}
          <ChartShareButton edition={edition} id={q.id} title={q.label} />
        </div>
      </div>
      {/* 요약도 전체 응답 기준이라 집단별로 나눠 볼 때는 두지 않는다 */}
      <Summary text={groups ? undefined : summarize(edition, q.id, [q])}>
        {q.answered.toLocaleString()}명이 답했어요.{q.type === 'multi' ? ` 여러 개 고를 수 있어서 합이 ${q.answered < FEW_ANSWERED ? '답한 사람 수' : '100%'}를 넘어요.` : ''}
        {q.answered < FEW_ANSWERED ? ' 응답자 수가 적어 비율 대신 인원으로 보여 줘요.' : q.answered < MIN_GROUP ? ' 응답자 수가 적어 소수의 응답에 따라 비율이 크게 달라질 수 있어요.' : ''}
      </Summary>
      <ResultChart q={q} breakdown={breakdown} />
      <details style={{ paddingTop: 14, borderTop: '1px solid var(--colors-bg-neutral-hover)' }}>
        <summary style={{ cursor: 'pointer', fontSize: 14, fontWeight: 600 }}>표로 보기</summary>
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
      </details>
    </article>
  )
}

// 질문 아래의 요약과, 그 밑에 작게 두는 답한 사람 수
function Summary({ text, children }: { text?: string; children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: -10 }}>
      {text && <Text style={{ lineHeight: 1.7 }}>{keepPercent(text)}</Text>}
      <Text size="sm" muted>
        {children}
      </Text>
    </div>
  )
}

// 여러 문항을 한 차트로. 집단별 보기를 골라도 전체 응답으로 그린다.
export function ComparisonResult({ view, breakdown, edition }: { view: ComparisonView; breakdown?: Breakdown; edition: string }) {
  const { comparison, series } = view
  // 표는 차트와 같은 줄. diverging 은 문항마다 선택지가 달라서 문항별로 이어 붙인다.
  const rows =
    comparison.layout === 'grouped'
      ? groupedLines(view).map((l) => ({ key: l.code, label: l.label, cells: l.shares.map((s) => (s === undefined ? '–' : percent(s))) }))
      : series.flatMap(({ q }, i) =>
          displayOptions(q).map((o) => ({ key: `${q.id}:${o.code}`, label: o.label, cells: series.map((_, j) => (i === j ? percent(o.share) : '')) })),
        )
  return (
    <article id={`compare-${comparison.id}`} style={card}>
      <div style={{ display: 'flex', gap: 'var(--spacing-12)', alignItems: 'flex-start', justifyContent: 'space-between' }}>
        <Heading level={3} size={5} wordBreak="cjk" style={{ lineHeight: 1.4 }}>
          {comparison.title}
        </Heading>
        <ChartShareButton edition={edition} id={`compare-${comparison.id}`} title={comparison.title} />
      </div>
      <Summary text={summarize(edition, `compare-${comparison.id}`, series.map((s) => s.q))}>
        {series.map((s) => `${s.name} ${s.q.answered.toLocaleString()}명`).join(' · ')}이 답했어요.
        {comparison.note && ` ${comparison.note}`}
        {breakdown && ' 집단별로 나누지 않은 전체 응답이에요.'}
      </Summary>
      <CompareChart view={view} />
      <details style={{ paddingTop: 14, borderTop: '1px solid var(--colors-bg-neutral-hover)' }}>
        <summary style={{ cursor: 'pointer', fontSize: 14, fontWeight: 600 }}>표로 보기</summary>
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
      </details>
    </article>
  )
}

const card: React.CSSProperties = {
  // 공유 페이지에서 #<id> 로 들어올 때 위에 붙는 나눠 보기 막대에 가리지 않게
  scrollMarginTop: 126,
  display: 'flex',
  flexDirection: 'column',
  gap: 'var(--spacing-20)',
  padding: 'clamp(16px, 4vw, 28px)',
  borderRadius: 'var(--radii-lg)',
  border: '1px solid var(--colors-bg-neutral-hover)',
}

const cell: React.CSSProperties = {
  padding: 'var(--spacing-4) var(--spacing-12)',
  borderBottom: '1px solid var(--colors-bg-neutral-hover)',
  textAlign: 'left',
}

// 차트 한 장의 공유 주소(/<회차>/results/<id>)를 복사하거나 OS 공유 창으로 보낸다. 집단별 보기는 담지 않는다.
// 휴대폰에서 버튼이 제목 옆 한 줄에 들어가도록 아이콘만 둔다. 무엇을 하는지는 aria-label 과 title 로 알린다.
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
