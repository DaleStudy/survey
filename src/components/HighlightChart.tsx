import { Text } from 'daleui'
import { BRAND, BRAND_SOFT, CATEGORICAL, RESIDUAL_FILL } from '@/lib/chartColors'
import type { ResultSet } from '@/results/aggregate'
import type { HighlightBarRef } from '@/results/highlights'
import { groupedLines } from '@/results/comparisons'
import { displayOptions, isResidual } from '@/results/order'
import { sharedCharts } from '@/results/share'

// 핵심 인사이트 카드 안의 작은 막대. 근거 차트에서 인사이트와 관련된 줄 몇 개만 페이지 색으로 그린다.
// 공유 미리보기 이미지는 회차 이름과 주소가 들어 있어 카드마다 되풀이되므로 쓰지 않는다. 일부만 그렸으면 몇 개를 어떻게 골랐는지 질문 옆에 적는다.
const ROWS = 5
// 한 줄에 막대가 둘이면 카드가 길어져서 줄을 덜 놓는다
const PAIRED_ROWS = 4
// 양쪽으로 나뉜 비교에서 한쪽에 놓는 줄
const SIDE_ROWS = 3

type Bar = { share: number; color: string }
type Row = { label: string; bars: Bar[] }

const percent = (share: number) => `${Math.round(share * 100)}%`
// 막대 위의 설명. 덧붙이는 말은 중간에서 줄이 나뉘지 않게 하고, 첫 번째는 질문의 마지막 낱말과도 붙인다.
const caption = (title: string, ...notes: (string | false)[]) =>
  [title, ...notes.filter((n) => n !== false).map((n) => n.replaceAll(' ', '\u00a0'))].reduce((text, note, i) => `${text}\u00a0·${i === 1 ? '\u00a0' : ' '}${note}`)
const people = (n: number) => `${n.toLocaleString()}명`

function rowsFor(result: ResultSet, chartId: string): { caption: string; legend: { name: string; color: string }[]; rows: Row[] } | undefined {
  const chart = sharedCharts(result).find((c) => c.id === chartId)
  if (!chart) return undefined
  if (chart.kind === 'question') {
    const options = displayOptions(chart.q)
    // 많이 고른 줄만 남기되, 순서 있는 문항은 원래 순서를 지킨다
    const keep = new Set([...options].sort((a, b) => b.share - a.share).slice(0, ROWS).map((o) => o.code))
    const top = Math.max(...options.filter((o) => !isResidual(o.code)).map((o) => o.share))
    return {
      // 앞 막대와 답한 사람이 다를 수 있어서 몇 명 가운데 비율인지 함께 적는다
      caption: caption(chart.title, people(chart.q.answered), options.length > ROWS && `많이 고른 ${ROWS}개`),
      legend: [],
      rows: options
        .filter((o) => keep.has(o.code))
        .map((o) => ({ label: o.label, bars: [{ share: o.share, color: isResidual(o.code) ? RESIDUAL_FILL : o.share === top ? BRAND : BRAND_SOFT }] })),
    }
  }
  const { view } = chart
  const color = (name: string) => CATEGORICAL[view.comparison.questions.findIndex((x) => x.name === name)]
  const legend = view.series.map((s) => ({ name: s.name, color: color(s.name) }))
  if (view.comparison.layout === 'diverging') {
    // 두 문항이 선택지가 달라서 문항마다 많이 고른 줄을 몇 개씩 놓는다(화면의 차트처럼 첫 문항은 주황, 둘째는 보라)
    const sides = [CATEGORICAL[1], CATEGORICAL[0]]
    return {
      caption: caption(view.comparison.title, view.series.some((x) => x.q.options.length > SIDE_ROWS) && `많이 고른 ${SIDE_ROWS}개씩`),
      legend: view.series.map((s, i) => ({ name: s.name, color: sides[i] })),
      rows: view.series.flatMap((s, i) => displayOptions(s.q).slice(0, SIDE_ROWS).map((o) => ({ label: o.label, bars: [{ share: o.share, color: sides[i] }] }))),
    }
  }
  // 같은 선택지를 두 문항이 고른 비율. 두 값의 차이가 큰 줄이 인사이트의 근거가 되므로 차이 순으로 고른다.
  const lines = groupedLines(view).filter((l) => l.shares.every((s) => s !== undefined))
  const gap = (l: (typeof lines)[number]) => Math.abs((l.shares[0] ?? 0) - (l.shares[l.shares.length - 1] ?? 0))
  return {
    caption: caption(view.comparison.title, lines.length > PAIRED_ROWS && `차이가 큰 ${PAIRED_ROWS}개`),
    legend,
    rows: [...lines]
      .sort((a, b) => gap(b) - gap(a))
      .slice(0, PAIRED_ROWS)
      .map((l) => ({ label: l.label, bars: l.shares.map((share, i) => ({ share: share ?? 0, color: color(view.series[i].name) })) })),
  }
}

const figureStyle = { margin: 0, display: 'flex', flexDirection: 'column', gap: 10, paddingTop: 16, borderTop: '1px solid var(--colors-bg-neutral-hover)' } as const
const rowStyle = { display: 'grid', gridTemplateColumns: 'minmax(0, 38%) 1fr', gap: 10, alignItems: 'center' } as const
const labelStyle = { fontSize: 13, color: 'var(--colors-fg-neutral)', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', textAlign: 'right' } as const
const valueStyle = { fontSize: 12, fontVariantNumeric: 'tabular-nums', color: 'var(--colors-fg-neutral-placeholder)' } as const

// 본문에서 근거 차트 밖의 숫자(Highlight.lead, follow). 전체 가운데 한 선택지의 몫이라 100% 바탕 위에 채운 막대 하나로 그린다.
// 근거 차트의 막대는 가장 큰 값에 맞춰 늘어나므로, 바탕을 깔아 두 막대의 길이를 같은 잣대로 읽지 않게 한다.
// 선택지 이름이 길 수 있어서 근거 차트처럼 왼쪽 칸에 자르지 않고 막대 위에 따로 적는다.
export function HighlightBar({ result, bar }: { result: ResultSet; bar: HighlightBarRef }) {
  const chart = sharedCharts(result).find((c) => c.id === bar.chart)
  if (chart?.kind !== 'question') return null
  const option = chart.q.options.find((o) => o.code === bar.option)
  if (!option) return null
  return (
    <figure style={figureStyle}>
      <figcaption>
        <Text size="sm" muted>
          {caption(chart.title, people(chart.q.answered))}
        </Text>
      </figcaption>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 6 }}>
        <span style={{ fontSize: 13, color: 'var(--colors-fg-neutral)' }}>{option.label}</span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
          <span style={{ flex: 1, height: 12, borderRadius: 3, background: 'var(--colors-bg-neutral-hover)', overflow: 'hidden' }}>
            <span style={{ display: 'block', width: `${option.share * 100}%`, height: '100%', background: BRAND }} />
          </span>
          <span style={valueStyle}>{percent(option.share)}</span>
        </span>
      </div>
    </figure>
  )
}

export function HighlightChart({ result, chart }: { result: ResultSet; chart: string }) {
  const data = rowsFor(result, chart)
  if (!data) return null
  const max = Math.max(0.01, ...data.rows.flatMap((r) => r.bars.map((b) => b.share)))
  return (
    <figure style={figureStyle}>
      <figcaption style={{ display: 'flex', flexWrap: 'wrap', gap: '4px 14px', alignItems: 'center' }}>
        <Text size="sm" muted style={{ flex: '1 1 100%' }}>
          {data.caption}
        </Text>
        {data.legend.map((l) => (
          <span key={l.name} style={{ display: 'inline-flex', gap: 6, alignItems: 'center', fontSize: 12, color: 'var(--colors-fg-neutral-placeholder)' }}>
            <span aria-hidden="true" style={{ width: 8, height: 8, borderRadius: 8, background: l.color }} />
            {l.name}
          </span>
        ))}
      </figcaption>
      <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
        {data.rows.map((r) => (
          <li key={`${r.label}:${r.bars[0].color}`} style={rowStyle}>
            <span style={labelStyle} title={r.label}>
              {r.label}
            </span>
            <span style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
              {r.bars.map((b, i) => (
                <span key={i} style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <span style={{ width: `${(b.share / max) * 78}%`, minWidth: 2, height: r.bars.length > 1 ? 7 : 12, borderRadius: 3, background: b.color }} />
                  <span style={valueStyle}>{percent(b.share)}</span>
                </span>
              ))}
            </span>
          </li>
        ))}
      </ul>
    </figure>
  )
}
