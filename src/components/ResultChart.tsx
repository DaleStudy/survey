import { barX, barY, cell, colorLegend, colorLegendItems, defineChart, dot, group, link, stack, text } from '@tanstack/charts'
import { Chart, type ChartDefinition } from '@tanstack/charts/react'
import { scaleBand } from '@tanstack/charts/scales/band'
import { scaleLinear } from '@tanstack/charts/scales/linear'
import { scaleOrdinal } from '@tanstack/charts/scales/ordinal'
import { tooltip } from '@tanstack/charts/tooltip'
import { Text } from 'daleui'
import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { type Breakdown, FEW_ANSWERED, type GroupStat, type QuestionStat } from '@/results/aggregate'
import { type ComparisonView, groupedLines } from '@/results/comparisons'
import { SCALE_POINTS } from '@/questions/survey'
import { COLUMNS, DIVERGING, type Band, type DivergingSpec, displayOptions, isResidual, stackBands } from '@/results/order'
import { BRAND, BRAND_SOFT, CATEGORICAL, HEAT, HEAT_TEXT, LIKERT, LIKERT_TEXT, RESIDUAL_FILL, ordinalSteps } from '@/lib/chartColors'

// 이보다 좁은 칸에는 비율을 적지 않는다. 글자가 칸 밖으로 넘친다.
const LIKERT_LABEL_MIN = 0.1
// 집단별 누적 막대는 칸이 더 잘게 나뉘어서, 휴대폰 너비에서 이웃한 비율 글자가 붙지 않게 기준을 높인다
const STACK_LABEL_MIN = 0.15

const percent = (share: number) => `${Math.round(share * 100)}%`

type Row = { label: string; share: number; series: string }

// 집단별 보기에서 % 라벨만 놓는 y축 이름
const LABEL_Y = 'labelY'

// 집단별 보기의 막대 배치. % 라벨 위치도 이 값으로 계산하므로 막대와 라벨이 함께 움직인다.
// 선택지 줄 사이 틈 (y 밴드의 paddingInner, paddingOuter 는 0)
const BAND_PADDING = 0.2
// 한 줄 안 집단 막대 사이와 양 끝의 틈 (group() 하위 밴드의 padding)
const GROUP_PADDING = 0.1

// 가장 긴 막대 끝의 % 라벨이 잘리지 않게 x축 끝에 여유를 둔다. 휴대폰 너비에서 "100%" 한 개가 들어갈 만큼.
function withHeadroom(rows: Row[]) {
  return scaleLinear().domain([0, Math.max(0.01, ...rows.map((r) => r.share)) * 1.18])
}

// 쌓은 막대 칸의 가운데. 막대는 3점 칸의 가운데를 0에 두고 양쪽으로 쌓는다(stack 의 anchor 와 같은 기준).
function likertLabels(rows: Row[]) {
  const byLabel = new Map<string, Row[]>()
  for (const r of rows) byLabel.set(r.label, [...(byLabel.get(r.label) ?? []), r])
  return [...byLabel.values()].flatMap((segments) => {
    const shares = segments.map((r) => r.share)
    let start = -(shares[0] + shares[1] + shares[2] / 2)
    return segments.flatMap((r, i) => {
      const at = start + r.share / 2
      start += r.share
      return r.share >= LIKERT_LABEL_MIN ? [{ ...r, at, fill: LIKERT_TEXT[i] }] : []
    })
  })
}

// 양쪽으로 쌓은 막대가 끝나는 곳까지만 축을 둔다. 100%까지 두면 막대가 절반으로 좁아져 휴대폰에서 비율 글자가 겹친다.
function likertDomain(rows: Row[]) {
  const n = SCALE_POINTS.length
  const sides = rows.flatMap((_, i) => {
    if (i % n) return []
    const [one, two, three, four, five] = rows.slice(i, i + n).map((r) => r.share)
    return [[one + two + three / 2, three / 2 + four + five]]
  })
  return scaleLinear().domain([-Math.max(0.1, ...sides.map(([l]) => l)) - 0.02, Math.max(0.1, ...sides.map(([, r]) => r)) + 0.02])
}

function likertRows(label: string, shares: Record<string, number>, scale?: { min: string; max: string }): Row[] {
  return SCALE_POINTS.map((code) => ({
    label,
    share: shares[code] ?? 0,
    series: code === '1' && scale ? `1 ${scale.min}` : code === '5' && scale ? `5 ${scale.max}` : code,
  }))
}

// 선택지 줄마다 계열(집단별 보기의 집단, 문항 비교의 문항)의 막대를 나란히 그린다.
// share 가 없는 칸(그 문항에 없는 선택지)은 막대 없이 "–"만 적는다.
function groupedBars(
  lines: { label: string; shares: (number | undefined)[] }[],
  series: string[],
  colors: { domain: string[]; range: string[] },
): { definition: ChartDefinition<any, any, any>; height: number } {
  const n = series.length
  const rows = lines.flatMap((l) => series.map((s, i) => ({ label: l.label, share: l.shares[i] ?? 0, missing: l.shares[i] === undefined, series: s })))
  // text 마크에는 group() 배치가 없어서, 라벨은 막대 중심을 따로 계산해 별도 y축(LABEL_Y)에 놓는다.
  // 단위는 바깥 밴드 한 칸. 줄 k 는 k 에서 시작해 막대 영역(1 - BAND_PADDING)을 차지하고,
  // 그 안을 group() 이 D3 band 처럼(양 끝 틈 포함, 가운데 정렬) n + GROUP_PADDING 칸으로 나눈다.
  const subStep = (1 - BAND_PADDING) / (n + GROUP_PADDING)
  const subCenter = (i: number) => i + GROUP_PADDING + (1 - GROUP_PADDING) / 2
  const labels = lines.flatMap((_, k) => series.map((_, i) => ({ ...rows[k * n + i], at: k + subStep * subCenter(i) })))
  return {
    height: lines.length * (n * 14 + 18) + 80,
    definition: defineChart({
      marks: [
        barX(rows, { x: 'share', y: 'label', color: 'series', z: 'series', inset: 1, radius: 4, layout: group({ padding: GROUP_PADDING }) }),
        text(labels, {
          x: 'share',
          y: 'at',
          yScale: LABEL_Y,
          key: (d) => `${d.label}:${d.series}`,
          text: (d) => (d.missing ? '–' : percent(d.share)),
          anchor: 'start',
          dx: 4,
          fontSize: 11,
        }),
      ],
      scales: {
        x: { scale: withHeadroom(rows), grid: true, axis: { ticks: { format: percent } } },
        y: { scale: () => scaleBand<string>().paddingInner(BAND_PADDING) },
        [LABEL_Y]: { scale: scaleLinear().domain([0, lines.length - BAND_PADDING]), channel: 'y', reverse: true, axis: false },
      },
      color: {
        scale: scaleOrdinal<string, string>().domain(colors.domain).range(colors.range),
        legend: colorLegend({ placement: 'top', items: colorLegendItems({ justify: 'start', gap: 20 }) }),
      },
      tooltip: { use: tooltip, items: [{ channel: 'x', label: '비율', text: (p) => (p.datum.missing ? '선택지 없음' : percent(p.datum.share)) }, 'group'] },
    }),
  }
}

// 순서 있는 단일 선택 문항을 집단마다 한 막대에 쌓는다(합이 100%). 집단끼리 분포가 어디로 치우쳤는지 견주기 쉽다.
// 칸 색은 보라 한 색의 밝기 단계이고, 순서 밖의 선택지("답하지 않을게요" 등)는 끝에 회색으로 둔다.
function stackedBars(
  bands: { steps: Band[]; residual: Band[] },
  groups: { label: string; shares: GroupStat['shares'] }[],
): { definition: ChartDefinition<any, any, any>; height: number } {
  const colors = [...ordinalSteps(bands.steps.length), ...bands.residual.map(() => ({ fill: RESIDUAL_FILL, text: '#000000' }))]
  const all = [...bands.steps, ...bands.residual]
  const order = all.map((b) => b.label)
  const rows = groups.flatMap((g) => {
    let start = 0
    return all.map((b, i) => {
      const share = b.codes.reduce((sum, code) => sum + (g.shares[code] ?? 0), 0)
      const row = { label: g.label, share, series: b.label, at: start + share / 2, text: colors[i].text }
      start += share
      return row
    })
  })
  return {
    height: groups.length * 44 + 120,
    definition: defineChart({
      marks: [
        barX(rows, { x: 'share', y: 'label', z: 'series', color: 'series', stroke: '#ffffff', strokeWidth: 2, layout: stack({ order }) }),
        text(
          rows.filter((r) => r.share >= STACK_LABEL_MIN),
          { x: 'at', y: 'label', key: (d) => `${d.label}:${d.series}`, text: (d) => percent(d.share), anchor: 'middle', fill: (d) => d.text, fontSize: 12, fontWeight: 700 },
        ),
      ],
      scales: {
        x: { scale: scaleLinear().domain([0, 1]), axis: { ticks: { format: percent } }, grid: true },
        y: { scale: () => scaleBand<string>().padding(0.25) },
      },
      color: {
        scale: scaleOrdinal<string, string>().domain(order).range(colors.map((c) => c.fill)),
        legend: colorLegend({ placement: 'top', items: colorLegendItems({ justify: 'start', gap: 16 }) }),
      },
      tooltip: { use: tooltip, items: [{ channel: 'x', label: '비율', text: (p) => percent(p.datum.share) }, 'group'] },
    }),
  }
}

// 이보다 많은 세로 막대에는 큰 값 몇 개에만 비율을 적는다. 휴대폰 너비에서 이웃한 글자가 겹친다.
const COLUMN_LABELS_ALL = 7
const COLUMN_LABELS_TOP = 3
// 이보다 많은 세로 막대는 x축 이름을 기울인다
const COLUMN_TICKS_FLAT = 5

// 숫자 구간 문항(COLUMNS)의 전체 응답을 세로 막대로 그린다. 왼쪽에서 오른쪽으로 분포의 모양이 보인다.
// x축에는 짧은 이름을, 툴팁에는 원래 이름을 쓴다. "답하지 않을게요" 같은 선택지는 회색이다.
function columns(q: QuestionStat, ticks: Record<string, string>): { definition: ChartDefinition<any, any, any>; height: number } {
  const few = q.answered < FEW_ANSWERED
  const rows = q.options.map((o) => ({ key: o.code, label: o.label, share: o.share, count: o.count, residual: isResidual(o.code) }))
  const top = new Set([...rows].sort((a, b) => b.share - a.share).slice(0, COLUMN_LABELS_TOP).map((r) => r.key))
  const labeled = rows.filter((r) => rows.length <= COLUMN_LABELS_ALL || top.has(r.key))
  const tickOf = new Map(rows.map((r) => [r.key, ticks[r.key] ?? r.label]))
  return {
    height: rows.length > COLUMN_TICKS_FLAT ? 300 : 260,
    definition: defineChart({
      marks: [
        barY(rows, { x: 'key', y: 'share', fill: emphasis(rows), inset: 2, radius: 4 }),
        text(labeled, { x: 'key', y: 'share', key: (d) => d.key, text: (d) => (few ? `${d.count}명` : percent(d.share)), anchor: 'middle', dy: -8, fontSize: 12 }),
      ],
      scales: {
        x: {
          scale: () => scaleBand<string>().padding(0.15),
          axis: {
            ticks: { format: (k: string) => tickOf.get(k) ?? k },
            tickLabels: rows.length > COLUMN_TICKS_FLAT ? { rotate: -40, thin: false } : { thin: false },
          },
        },
        // 인원으로 적을 때는 % 눈금을 빼서 단위가 섞이지 않게 한다
        y: { scale: scaleLinear().domain([0, Math.max(0.01, ...rows.map((r) => r.share)) * 1.18]), grid: true, axis: few ? false : { ticks: { format: percent } } },
      },
      tooltip: {
        use: tooltip,
        items: [
          { channel: 'x', label: '선택지', text: (p) => p.datum.label },
          { channel: 'y', label: '비율', text: (p) => `${percent(p.datum.share)} (${p.datum.count}명)` },
        ],
      },
    }),
  }
}

// 방향이 있는 문항(DIVERGING)을 가운데 선택지를 0에 두고 양쪽으로 쌓는다. 줄은 전체 하나이거나 집단마다 하나다.
// 왼쪽은 주황, 가운데는 회색, 오른쪽은 보라 한 색의 밝기 단계다(척도 차트와 같은 방향).
const NEGATIVE = [
  { fill: LIKERT[1], text: LIKERT_TEXT[1] },
  { fill: LIKERT[0], text: LIKERT_TEXT[0] },
]
function divergingStack(
  spec: DivergingSpec,
  lines: { label: string; shares: Record<string, number> }[],
  labelMin: number,
): { definition: ChartDefinition<any, any, any>; height: number } {
  // 쌓는 순서는 왼쪽 끝부터: 가운데에서 먼 부정 → 가운데 → 가운데에서 가까운 긍정 → 먼 긍정
  const negColors = spec.negative.length === 1 ? [NEGATIVE[1]] : NEGATIVE.slice(0, spec.negative.length)
  const bands = [...spec.negative.map((b, i) => ({ ...b, ...negColors[i] })).reverse(), { ...spec.neutral, fill: LIKERT[2], text: LIKERT_TEXT[2] }, ...spec.positive.map((b, i) => ({ ...b, ...ordinalSteps(spec.positive.length)[i] }))]
  const order = bands.map((b) => b.label)
  const before = spec.negative.length
  const rows = lines.flatMap((l) => {
    const shares = bands.map((b) => b.codes.reduce((sum, code) => sum + (l.shares[code] ?? 0), 0))
    let start = -(shares.slice(0, before).reduce((a, b) => a + b, 0) + shares[before] / 2)
    return bands.map((b, i) => {
      const row = { label: l.label, share: shares[i], series: b.label, at: start + shares[i] / 2, text: b.text }
      start += shares[i]
      return row
    })
  })
  // 양쪽 끝까지만 그린다. 대부분이 한쪽에 몰리는 문항이라 가운데를 맞추면 반대쪽이 비어 막대가 좁아진다.
  const ends = lines.map((l) => {
    const own = rows.filter((r) => r.label === l.label)
    const first = own[0]
    const last = own[own.length - 1]
    return [first.at - first.share / 2, last.at + last.share / 2]
  })
  const lo = Math.min(-0.1, ...ends.map(([a]) => a)) - 0.02
  const hi = Math.max(0.1, ...ends.map(([, b]) => b)) + 0.02
  return {
    height: lines.length * 44 + 110,
    definition: defineChart({
      marks: [
        barX(rows, { x: 'share', y: 'label', z: 'series', color: 'series', stroke: '#ffffff', strokeWidth: 2, layout: stack({ order, anchor: { series: spec.neutral.label, fraction: 0.5 } }) }),
        text(
          rows.filter((r) => r.share >= labelMin),
          { x: 'at', y: 'label', key: (d) => `${d.label}:${d.series}`, text: (d) => percent(d.share), anchor: 'middle', fill: (d) => d.text, fontSize: 12, fontWeight: 700 },
        ),
      ],
      scales: {
        x: { scale: scaleLinear().domain([lo, hi]), axis: { ticks: { format: (v: number) => percent(Math.abs(v)) } }, grid: true },
        y: { scale: () => scaleBand<string>().padding(0.25) },
      },
      color: {
        scale: scaleOrdinal<string, string>().domain(order).range(bands.map((b) => b.fill)),
        legend: colorLegend({ placement: 'bottom', items: colorLegendItems({ justify: 'start', gap: 16 }) }),
      },
      tooltip: { use: tooltip, items: [{ channel: 'x', label: '비율', text: (p) => percent(p.datum.share) }, 'group'] },
    }),
  }
}

// 가장 많이 고른 선택지만 진하게, 나머지는 연하게 칠해 차트마다 먼저 볼 곳을 만든다. 순서 밖의 선택지는 회색이다.
function emphasis(rows: { share: number; residual?: boolean }[]) {
  const top = Math.max(...rows.filter((r) => !r.residual).map((r) => r.share))
  return (d: { share: number; residual?: boolean }) => (d.residual ? RESIDUAL_FILL : d.share === top ? BRAND : BRAND_SOFT)
}

// 와플로 그릴 문항: 한 전체를 몇 조각으로 나누는 단일 선택. 조각이 많으면 색이 모자라고, 답한 사람이 적으면 100칸이 과장이다.
const WAFFLE_MAX = 6
function isWaffle(q: QuestionStat): boolean {
  return q.type === 'single' && !COLUMNS[q.id] && !DIVERGING[q.id] && q.options.length <= WAFFLE_MAX && q.answered >= FEW_ANSWERED
}

// 100칸 중 몇 칸인지로 비율을 보여 준다(한 칸이 1%). 칸은 왼쪽에서 오른쪽, 위에서 아래로 채운다.
// 색은 선택지마다 다르고 범례에 비율을 함께 적는다. 순서 있는 문항은 원래 순서, 없는 문항은 많이 고른 순서다(displayOptions).
// 라이브러리의 waffleY 는 이 버전(1.2.0)에서 defineChart 타입과 맞지 않아 칸(cell)을 직접 놓는다.
const WAFFLE_COLUMNS = 20
const WAFFLE_ROWS = 5
// 칸이 정사각형에 가깝게 보이도록 차트 너비를 이만큼으로 묶는다
const WAFFLE_WIDTH = 480
type Legend = { name: string; color: string }[]
function waffle(q: QuestionStat): { definition: ChartDefinition<any, any, any>; height: number; legend: Legend } {
  const options = displayOptions(q)
  let next = 0
  const colors = options.map((o) => (isResidual(o.code) ? RESIDUAL_FILL : CATEGORICAL[next++]))
  const names = options.map((o) => `${o.label} ${percent(o.share)}`)
  // 누적 비율의 경계를 반올림해 칸을 나눈다. 선택지마다 반올림하면 합이 100칸이 아닐 수 있다.
  let total = 0
  const cells = options.flatMap((o, k) => {
    const from = Math.round(total * 100)
    total += o.share
    const to = Math.round(total * 100)
    return Array.from({ length: to - from }, (_, j) => ({ i: from + j, name: names[k], count: o.count }))
  })
  const units = cells.map((c) => ({ ...c, col: String(c.i % WAFFLE_COLUMNS), row: String(Math.floor(c.i / WAFFLE_COLUMNS)) }))
  return {
    // 범례는 차트 밖 목록으로 그린다(ResultChart). 안에 두면 범례 줄 수에 따라 격자 높이가 달라져 칸이 정사각형이 아니게 된다.
    height: WAFFLE_ROWS * 22 + 8,
    legend: names.map((name, k) => ({ name, color: colors[k] })),
    definition: defineChart({
      marks: [cell(units, { x: 'col', y: 'row', color: 'name', key: (d) => String(d.i), inset: 1.5, radius: 3 })],
      scales: {
        x: { scale: () => scaleBand<string>().domain(Array.from({ length: WAFFLE_COLUMNS }, (_, i) => String(i))).padding(0), axis: false },
        y: { scale: () => scaleBand<string>().domain(Array.from({ length: WAFFLE_ROWS }, (_, i) => String(i))).padding(0), axis: false },
      },
      color: { scale: scaleOrdinal<string, string>().domain(names).range(colors) },
      margin: 0,
      tooltip: { use: tooltip, items: [{ channel: 'x', label: '선택지', text: (p) => `${p.datum.name} (${p.datum.count}명)` }] },
    }),
  }
}

// 집단별 보기의 히트맵. 줄은 선택지, 칸은 집단이고, 비율이 높을수록 진하다. 막대 수십 개보다 어느 집단이 무엇을 많이 골랐는지가 무늬로 보인다.
const heatStep = (share: number) => Math.min(HEAT.length - 1, Math.floor(share * 10))
const isHeatmap = (q: QuestionStat) => q.type !== 'scale' && !DIVERGING[q.id] && !stackBands(q)
// 차트 라이브러리로 그리면 긴 선택지 이름이 왼쪽을 차지해 휴대폰에서 칸의 숫자가 겹친다. 좁으면 이름을 칸 위로 올려 칸이 전체 너비를 쓰게 한다.
const HEAT_CSS = `
.heat-box { container-type: inline-size; }
.heat { display: grid; grid-template-columns: minmax(0, 14rem) repeat(var(--heat-groups), minmax(0, 1fr)); gap: 2px; align-items: center; font-size: 0.75rem; line-height: 1.35; }
.heat-group { align-self: end; padding-bottom: 4px; text-align: center; overflow-wrap: anywhere; }
.heat-label { padding-right: var(--spacing-8); text-align: right; }
.heat-cell { display: grid; place-items: center; min-height: 32px; border-radius: 3px; font-weight: 600; font-variant-numeric: tabular-nums; }
@container (max-width: 520px) {
  .heat { grid-template-columns: repeat(var(--heat-groups), minmax(0, 1fr)); }
  .heat-corner { display: none; }
  .heat-label { grid-column: 1 / -1; padding: var(--spacing-8) 0 2px; text-align: left; font-size: 0.8125rem; }
}
`
function Heatmap({ label, lines, groups }: { label: string; lines: { code: string; label: string; shares: number[] }[]; groups: string[] }) {
  return (
    <div className="heat-box">
      <style href="heatmap" precedence="default">
        {HEAT_CSS}
      </style>
      <div className="heat" role="img" aria-label={label} style={{ '--heat-groups': groups.length } as React.CSSProperties}>
        <span className="heat-corner" />
        {groups.map((g) => (
          <span key={g} className="heat-group">
            {g}
          </span>
        ))}
        {lines.map((l) => (
          <Fragment key={l.code}>
            <span className="heat-label">{l.label}</span>
            {l.shares.map((share, i) => (
              <span key={groups[i]} className="heat-cell" style={{ background: HEAT[heatStep(share)], color: HEAT_TEXT[heatStep(share)] }}>
                {percent(share)}
              </span>
            ))}
          </Fragment>
        ))}
      </div>
    </div>
  )
}

function HiddenGroups({ names }: { names: string[] }) {
  if (names.length === 0) return null
  return (
    <Text size="sm" muted>
      {names.join(', ')} 집단은 응답자가 적어서 숨겼어요.
    </Text>
  )
}

export function ResultChart({ q, breakdown }: { q: QuestionStat; breakdown?: Breakdown }) {
  const groups = breakdown?.questions[q.id]
  const visible = groups?.filter((g) => !g.hidden) ?? []
  if (visible.length === 0 || !isHeatmap(q)) return <PlotChart q={q} breakdown={breakdown} />
  const name = (g: GroupStat) => breakdown?.groups.find((b) => b.code === g.group)?.label ?? g.group
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-8)' }}>
      <Heatmap label={q.label} groups={visible.map(name)} lines={displayOptions(q).map((o) => ({ code: o.code, label: o.label, shares: visible.map((g) => g.shares[o.code] ?? 0) }))} />
      <HiddenGroups names={groups!.filter((g) => g.hidden).map(name)} />
    </div>
  )
}

function PlotChart({ q, breakdown }: { q: QuestionStat; breakdown?: Breakdown }) {
  const groups = breakdown?.questions[q.id]
  const visibleGroups = groups?.filter((g) => !g.hidden) ?? []
  const groupLabel = (code: string) => breakdown?.groups.find((g) => g.code === code)?.label ?? code
  const hiddenGroups = groups?.filter((g) => g.hidden).map((g) => groupLabel(g.group)) ?? []

  // 분기마다 데이터와 y축 모양이 달라서(라벨용 숫자 y축 등) 정의 타입을 여기서 한 번 넓힌다
  const { definition, height, legend } = useMemo((): { definition: ChartDefinition<any, any, any>; height: number; legend?: Legend } => {
    const likert = q.type === 'scale'
    const likertSeries = likert ? likertRows('', {}, q.scale).map((r) => r.series) : []

    if (likert) {
      const rows: Row[] = groups
        ? visibleGroups.flatMap((g) => likertRows(groupLabel(g.group), g.shares, q.scale))
        : likertRows('전체', Object.fromEntries(q.options.map((o) => [o.code, o.share])), q.scale)
      const rowCount = groups ? visibleGroups.length : 1
      return {
        height: rowCount * 44 + 90,
        definition: defineChart({
          marks: [
            barX(rows, {
              x: 'share',
              y: 'label',
              z: 'series',
              color: 'series',
              inset: 1,
              layout: stack({ order: likertSeries, anchor: { series: likertSeries[2], fraction: 0.5 } }),
            }),
            text(likertLabels(rows), {
              x: 'at',
              y: 'label',
              key: (d) => `${d.label}:${d.series}`,
              text: (d) => percent(d.share),
              anchor: 'middle',
              fill: (d) => d.fill,
              fontSize: 12,
              fontWeight: 700,
            }),
          ],
          scales: {
            x: { scale: likertDomain(rows), axis: { ticks: { format: (v: number) => percent(Math.abs(v)) } }, grid: true },
            y: { scale: () => scaleBand<string>().padding(0.25) },
          },
          color: {
            scale: scaleOrdinal<string, string>().domain(likertSeries).range(LIKERT),
            legend: colorLegend({ placement: 'bottom', items: colorLegendItems({ justify: 'start', gap: 20 }) }),
          },
          tooltip: { use: tooltip, items: [{ channel: 'x', label: '비율', text: (p) => percent(Math.abs(p.datum.share)) }, 'group'] },
        }),
      }
    }

    // 차트와 "표로 보기"가 같은 순서를 쓴다 (src/results/order.ts)
    const options = displayOptions(q)

    const diverging = DIVERGING[q.id]
    if (diverging) {
      const lines = groups
        ? visibleGroups.map((g) => ({ label: groupLabel(g.group), shares: g.shares }))
        : [{ label: '전체', shares: Object.fromEntries(q.options.map((o) => [o.code, o.share])) }]
      return divergingStack(diverging, lines, groups ? STACK_LABEL_MIN : LIKERT_LABEL_MIN)
    }

    const bands = groups && stackBands(q)
    if (bands) return stackedBars(bands, visibleGroups.map((g) => ({ label: groupLabel(g.group), shares: g.shares })))

    if (isWaffle(q)) return waffle(q)

    if (q.type === 'single' && COLUMNS[q.id]) return columns(q, COLUMNS[q.id])

    const rows = options.map((o) => ({ label: o.label, share: o.share, count: o.count, residual: isResidual(o.code), series: '전체' }))
    const value = (d: (typeof rows)[number]) => (q.answered < FEW_ANSWERED ? `${d.count}명` : percent(d.share))
    return {
      height: options.length * 32 + 50,
      definition: defineChart({
        marks: [
          barX(rows, { x: 'share', y: 'label', fill: emphasis(rows), inset: 2, radius: 4 }),
          text(rows, { x: 'share', y: 'label', text: value, anchor: 'start', dx: 6, fontSize: 12 }),
        ],
        scales: {
          // 인원으로 적을 때는 % 눈금을 빼서 단위가 섞이지 않게 한다
          x: { scale: withHeadroom(rows), grid: true, axis: q.answered < FEW_ANSWERED ? false : { ticks: { format: percent } } },
          y: { scale: () => scaleBand<string>().padding(0.2) },
        },
        tooltip: {
          use: tooltip,
          items: [{ channel: 'x', label: '비율', text: (p) => `${percent(p.datum.share)} (${p.datum.count}명)` }],
        },
      }),
    }
  }, [q, breakdown])

  // 와플은 칸이 정사각형이 되도록 너비에 맞춰 높이를 정한다. 서버 렌더링 때는 너비를 몰라서 정해 둔 높이를 쓴다.
  const box = useRef<HTMLDivElement>(null)
  const [boxWidth, setBoxWidth] = useState<number>()
  useEffect(() => {
    const el = box.current
    if (!el || !legend) return
    const observer = new ResizeObserver(([entry]) => setBoxWidth(entry.contentRect.width))
    observer.observe(el)
    return () => observer.disconnect()
  }, [legend])

  // 방향이 있는 문항에서 막대에 넣지 않은 선택지. 전체 보기에서는 비율도 함께 적는다.
  const divergingSpec = DIVERGING[q.id]
  const placed = new Set(divergingSpec ? [...divergingSpec.negative, divergingSpec.neutral, ...divergingSpec.positive].flatMap((b) => b.codes) : [])
  const leftOut = divergingSpec ? q.options.filter((o) => !placed.has(o.code)) : []

  if (groups && visibleGroups.length === 0) {
    return <Text size="sm">모든 집단의 응답자가 적어서 집단별로는 보여 주지 않아요.</Text>
  }

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-8)' }}>
      {legend ? (
        // 넓은 화면에서는 범례를 와플 오른쪽에 세로로 두고, 좁으면 아래로 내린다. 와플이 혼자 있으면 오른쪽이 비어 보인다.
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--spacing-16) var(--spacing-32)', alignItems: 'center' }}>
          <div ref={box} style={{ flex: '1 1 320px', maxWidth: WAFFLE_WIDTH }}>
            <Chart definition={definition} height={boxWidth ? Math.round((boxWidth / WAFFLE_COLUMNS) * WAFFLE_ROWS) : height} ariaLabel={q.label} />
          </div>
          <ul style={{ flex: '1 1 220px', listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 8 }}>
            {legend.map((item) => (
              <li key={item.name} style={{ display: 'flex', gap: 8, alignItems: 'flex-start', fontSize: 14, lineHeight: 1.5 }}>
                {/* 이름이 두 줄로 넘어가도 색 표시는 첫 줄에 맞춘다 */}
                <span aria-hidden="true" style={{ width: 10, height: 10, borderRadius: 3, background: item.color, flexShrink: 0, marginTop: 6 }} />
                {item.name}
              </li>
            ))}
          </ul>
        </div>
      ) : (
        <Chart definition={definition} height={height} ariaLabel={q.label} />
      )}
      {leftOut.length > 0 && (
        <Text size="sm" muted>
          {leftOut.map((o) => (groups ? `‘${o.label}’` : `‘${o.label}’ ${percent(o.share)}`)).join(', ')}는 막대에 넣지 않았어요.
        </Text>
      )}
      <HiddenGroups names={hiddenGroups} />
    </div>
  )
}

// code 가 다른 두 문항을 가운데 0 에서 첫 문항은 왼쪽(주황), 둘째 문항은 오른쪽(보라)으로 뻗게 그린다.
// 줄은 첫 문항, 둘째 문항 순서로 쌓고 각 문항 안에서는 결과 화면 순서를 따른다.
// 한 줄에는 한쪽 막대만 있으므로 % 라벨은 모두 0 오른쪽에 둔다. 왼쪽 막대 끝에 두면 휴대폰에서 선택지 이름과 겹친다.
function divergingBars(view: ComparisonView): { definition: ChartDefinition<any, any, any>; height: number } {
  const [left, right] = view.series
  const rows = [left, right].flatMap(({ name, q }, side) =>
    displayOptions(q).map((o) => ({ key: `${q.id}:${o.code}`, label: o.label, share: o.share, x: side === 0 ? -o.share : o.share, series: name })),
  )
  const labelOf = new Map(rows.map((r) => [r.key, r.label]))
  // 오른쪽 막대 끝의 % 라벨 자리. 그림을 반으로 나눠 쓰므로 한쪽으로만 뻗는 차트(withHeadroom)보다 여유를 더 둔다.
  const edge = Math.max(0.01, ...rows.map((r) => r.share)) * 1.4
  return {
    height: rows.length * 32 + 90,
    definition: defineChart({
      marks: [
        barX(rows, { x: 'x', y: 'key', color: 'series', inset: 2, radius: 4 }),
        text(rows, {
          x: (d) => Math.max(0, d.x),
          y: 'key',
          text: (d) => percent(d.share),
          anchor: 'start',
          dx: 6,
          fontSize: 12,
        }),
      ],
      scales: {
        x: { scale: scaleLinear().domain([-edge, edge]), grid: true, axis: { ticks: { format: (v: number) => percent(Math.abs(v)) } } },
        y: { scale: () => scaleBand<string>().padding(0.2), axis: { ticks: { format: (k: string) => labelOf.get(k) ?? k } } },
      },
      color: {
        scale: scaleOrdinal<string, string>().domain([left.name, right.name]).range([CATEGORICAL[1], CATEGORICAL[0]]),
        legend: colorLegend({ placement: 'top', items: colorLegendItems({ justify: 'start', gap: 20 }) }),
      },
      tooltip: { use: tooltip, items: [{ channel: 'x', label: '비율', text: (p) => percent(p.datum.share) }, 'group'] },
    }),
  }
}

// 같은 선택지를 두 문항이 얼마나 골랐는지 두 점과 그 사이 선으로 그린다. 두 값의 간격이 이야기일 때 쓴다(쓴 언어 → 써 보고 싶은 언어).
// 큰 쪽 비율은 점 오른쪽에 적고, 반올림해 같으면 하나만 적는다. 작은 쪽은 점 왼쪽에 적되, 0 에 가까워 왼쪽에 자리가 없으면 간격이 넓을 때만 선 안쪽에 적고 아니면 뺀다.
// 기준은 x축 길이에 대한 비율이고, 휴대폰 너비에서 "10%" 한 개가 들어갈 만큼이다. 뺀 값은 툴팁과 표로 보기에 있다.
const DUMBBELL_LABEL_ROOM = 0.14
const DUMBBELL_GAP_ROOM = 0.2

function dumbbells(view: ComparisonView): { definition: ChartDefinition<any, any, any>; height: number } {
  const names = view.series.map((s) => s.name)
  const lines = groupedLines(view)
  const shares = lines.flatMap((l) => l.shares.filter((share) => share !== undefined))
  const domainMax = Math.max(0.01, ...shares) * 1.18
  const points = lines.flatMap((l) =>
    l.shares.flatMap((share, i) => (share === undefined ? [] : [{ label: l.label, share, series: names[i], other: l.shares[1 - i], second: i === 1 }])),
  )
  const labelSide = (p: (typeof points)[number]): 'start' | 'end' | undefined => {
    if (p.other === undefined) return 'start'
    // 반올림한 비율이 같으면 두 점이 겹치므로 글자도 하나만 적는다
    if (percent(p.share) === percent(p.other)) return p.second ? 'start' : undefined
    if (p.share > p.other) return 'start'
    if (p.share / domainMax >= DUMBBELL_LABEL_ROOM) return 'end'
    if ((p.other - p.share) / domainMax >= DUMBBELL_GAP_ROOM) return 'start'
    return undefined
  }
  const spans = lines.filter((l) => l.shares.every((share) => share !== undefined)).map((l) => ({ label: l.label, from: l.shares[0]!, to: l.shares[1]! }))
  return {
    height: lines.length * 32 + 80,
    definition: defineChart({
      marks: [
        link(spans, { x1: 'from', x2: 'to', y1: 'label', y2: 'label', stroke: '#c9d0d5', strokeWidth: 3 }),
        dot(points, { x: 'share', y: 'label', z: 'series', color: 'series', key: (d) => `${d.label}:${d.series}`, r: 6, stroke: '#ffffff', strokeWidth: 2 }),
        ...(['start', 'end'] as const).map((anchor) =>
          text(
            points.filter((p) => labelSide(p) === anchor),
            { x: 'share', y: 'label', key: (d) => `${d.label}:${d.series}:t`, text: (d) => percent(d.share), anchor, dx: anchor === 'end' ? -10 : 10, fontSize: 12 },
          ),
        ),
      ],
      scales: {
        x: { scale: scaleLinear().domain([0, domainMax]), grid: true, axis: { ticks: { format: percent } } },
        y: { scale: () => scaleBand<string>().padding(0.2) },
      },
      color: {
        // 숨긴 문항이 있어도 색이 바뀌지 않게 묶음의 모든 문항으로 정한다
        scale: scaleOrdinal<string, string>().domain(view.comparison.questions.map((q) => q.name)).range(CATEGORICAL),
        legend: colorLegend({ placement: 'top', items: colorLegendItems({ justify: 'start', gap: 20 }) }),
      },
      tooltip: {
        use: tooltip,
        items: [{ channel: 'x', label: '비율', text: (p) => ('share' in p.datum ? percent(p.datum.share) : `${percent(p.datum.from)} → ${percent(p.datum.to)}`) }, 'group'],
      },
    }),
  }
}

export function CompareChart({ view }: { view: ComparisonView }) {
  const { definition, height } = useMemo(() => {
    if (view.comparison.layout === 'diverging') return divergingBars(view)
    if (view.comparison.layout === 'dumbbell') return dumbbells(view)
    // 숨긴 문항이 있어도 남은 문항의 색이 바뀌지 않게 묶음의 모든 문항으로 색을 정한다
    const domain = view.comparison.questions.map((q) => q.name)
    return groupedBars(
      groupedLines(view),
      view.series.map((s) => s.name),
      { domain, range: CATEGORICAL },
    )
  }, [view])
  return <Chart definition={definition} height={height} ariaLabel={view.comparison.title} />
}
