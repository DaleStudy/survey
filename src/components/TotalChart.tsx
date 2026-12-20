import { useState } from 'react'
import { SCALE_POINTS } from '@/questions/survey'
import { BRAND, BRAND_SOFT, CATEGORICAL, LIKERT, LIKERT_TEXT, RESIDUAL_FILL, ordinalSteps } from '@/lib/chartColors'
import { FEW_ANSWERED, type QuestionStat } from '@/results/aggregate'
import { COLUMNS, DIVERGING, PAINS, columnBands, displayOptions, isResidual } from '@/results/order'

// 전체 응답의 차트. 문항마다 값이 한 벌뿐이라 축과 눈금 없이 이름과 비율을 막대에 바로 붙인다. 집단별로 견줄 때는 ResultChart 를 쓴다.
// 모양은 문항의 성격으로 정한다: 척도와 방향이 있는 문항은 한 줄에 쌓고, 숫자 구간은 세로 막대, 전체를 몇 조각으로 나누는 문항은 와플, 나머지는 가로 막대다.
// strong 은 요약의 첫 문장이 말하는 선택지다. 그것만 진하게 칠해서 요약과 차트를 바로 잇는다.

const percent = (share: number) => `${Math.round(share * 100)}%`

type Item = { key: string; label: string; share: number; text: string; fill: string; onFill?: string; strong?: boolean }

// 와플로 그릴 문항: 한 전체를 몇 조각으로 나누는 단일 선택. 조각이 많으면 색이 모자라고, 답한 사람이 적으면 100칸이 과장이다.
const WAFFLE_MAX = 6
// 처음에 보여 주는 가로 막대 수. 나머지는 버튼을 누르면 이어서 펼친다. 하나만 남으면 그것까지 그린다.
const BARS = 5
// 쌓은 칸 안에 비율을 적는 최소 비율. 휴대폰 너비에서 "12%"가 들어갈 만큼이다.
const INSIDE_MIN = 0.12
// 쌓은 막대에 넣지 않은 선택지의 칸. 중립 칸과 같은 회색이라 빗금으로 가른다.
const LEFT_OUT = `repeating-linear-gradient(135deg, ${RESIDUAL_FILL} 0 3px, transparent 3px 6px)`

export function TotalChart({ q, strong }: { q: QuestionStat; strong: Set<string> }) {
  const few = q.answered < FEW_ANSWERED
  const value = (count: number) => (few ? `${count.toLocaleString()}명` : percent(count / q.answered))
  const sum = (codes: string[]) => q.options.filter((o) => codes.includes(o.code)).reduce((n, o) => n + o.count, 0)

  if (q.type === 'scale') {
    return (
      <Stack
        items={SCALE_POINTS.map((code, i) => {
          const name = code === '1' ? `1 ${q.scale?.min ?? ''}` : code === '5' ? `5 ${q.scale?.max ?? ''}` : code
          return { key: code, label: name, share: sum([code]) / q.answered, text: value(sum([code])), fill: LIKERT[i], onFill: LIKERT_TEXT[i] }
        })}
      />
    )
  }

  const diverging = DIVERGING[q.id]
  if (diverging) {
    const steps = ordinalSteps(diverging.positive.length)
    const bands = [
      ...diverging.negative.map((b) => ({ ...b, fill: LIKERT[0], onFill: LIKERT_TEXT[0] })),
      { ...diverging.neutral, fill: LIKERT[2], onFill: LIKERT_TEXT[2] },
      ...diverging.positive.map((b, i) => ({ ...b, fill: steps[i].fill, onFill: steps[i].text })),
    ]
    // 막대에 넣지 않은 선택지도 빗금 칸으로 끝에 둔다. 빼고 그리면 나머지 칸이 전체 폭을 나눠 가져 실제 비율보다 넓어 보인다.
    const placed = new Set(bands.flatMap((b) => b.codes))
    const rest = q.options.filter((o) => !placed.has(o.code) && o.count > 0)
    return (
      <Stack
        items={[
          ...bands.map((b) => ({ key: b.label, label: b.label, share: sum(b.codes) / q.answered, text: value(sum(b.codes)), fill: b.fill, onFill: b.onFill })),
          ...rest.map((o) => ({ key: o.code, label: o.label, share: o.count / q.answered, text: value(o.count), fill: LEFT_OUT })),
        ]}
      />
    )
  }

  if (q.type === 'single' && COLUMNS[q.id]) {
    const bands = columnBands(q)
    return (
      <Columns
        items={bands.map((b) => {
          const on = b.codes.some((code) => strong.has(code))
          return { key: b.label, label: b.label, share: sum(b.codes) / q.answered, text: value(sum(b.codes)), fill: b.codes.every(isResidual) ? RESIDUAL_FILL : on ? BRAND : BRAND_SOFT, strong: on }
        })}
      />
    )
  }

  const options = displayOptions(q)
  if (q.type === 'single' && options.length <= WAFFLE_MAX && !few) {
    // 요약이 말하는 선택지부터 색을 줘서 늘 보라가 되게 한다. 칸의 순서는 바꾸지 않는다.
    const colored = options.filter((o) => !isResidual(o.code)).sort((a, b) => Number(strong.has(b.code)) - Number(strong.has(a.code)))
    const fill = new Map(colored.map((o, i) => [o.code, CATEGORICAL[i]]))
    return <Waffle items={options.map((o) => ({ key: o.code, label: o.label, share: o.share, text: value(o.count), fill: fill.get(o.code) ?? RESIDUAL_FILL, strong: strong.has(o.code) }))} />
  }

  const [on, off] = PAINS.has(q.id) ? [CATEGORICAL[1], LIKERT[1]] : [BRAND, BRAND_SOFT]
  return <Bars items={options.map((o) => ({ key: o.code, label: o.label, share: o.share, text: value(o.count), fill: isResidual(o.code) ? RESIDUAL_FILL : strong.has(o.code) ? on : off, strong: strong.has(o.code) }))} />
}

const list: React.CSSProperties = { listStyle: 'none', margin: 0, padding: 0 }
const ink = (strong?: boolean): React.CSSProperties => ({ fontWeight: strong ? 700 : 400, color: strong ? 'var(--colors-fg-neutral-active)' : 'var(--colors-fg-neutral)' })
const number: React.CSSProperties = { fontVariantNumeric: 'tabular-nums' }

function Bars({ items }: { items: Item[] }) {
  const [open, setOpen] = useState(false)
  const more = items.length > BARS + 1
  return (
    <>
      <ul style={{ ...list, display: 'flex', flexDirection: 'column', gap: 12 }}>
        {(more && !open ? items.slice(0, BARS) : items).map((r) => (
          <li key={r.key} style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            <span style={{ fontSize: '0.9375rem', lineHeight: 1.4, ...ink(r.strong) }}>{r.label}</span>
            {/* 숫자를 막대 끝에 붙인다. 100%여도 숫자가 들어가게 그 자리(3.5rem)를 빼고 막대 길이를 잡는다 */}
            <span style={{ display: 'flex', gap: r.share > 0 ? 8 : 0, alignItems: 'center', fontSize: '0.9375rem', lineHeight: 1.2, ...ink(r.strong) }}>
              <span aria-hidden="true" style={{ flex: 'none', width: `calc((100% - 3.5rem) * ${r.share})`, minWidth: r.share > 0 ? 2 : 0, height: 14, borderRadius: 3, background: r.fill }} />
              <span style={number}>{r.text}</span>
            </span>
          </li>
        ))}
      </ul>
      {more && (
        <button
          type="button"
          aria-expanded={open}
          onClick={() => setOpen(!open)}
          style={{ alignSelf: 'flex-start', padding: '8px 0', border: 0, background: 'none', font: 'inherit', fontSize: 14, fontWeight: 600, color: 'var(--colors-fg-brand)', cursor: 'pointer' }}
        >
          {open ? '선택지 접기' : `선택지 ${items.length - BARS}개 더 보기`}
        </button>
      )}
    </>
  )
}

function Columns({ items }: { items: Item[] }) {
  const top = Math.max(0.01, ...items.map((r) => r.share))
  return (
    <ol style={{ ...list, display: 'grid', gridTemplateColumns: `repeat(${items.length}, minmax(0, 1fr))`, gap: 'clamp(3px, 1%, 8px)' }}>
      {items.map((r) => (
        <li key={r.key} style={{ display: 'grid', gridTemplateRows: 'auto auto', gap: 6, textAlign: 'center' }}>
          <span style={{ display: 'flex', flexDirection: 'column', justifyContent: 'flex-end', gap: 4, height: 180 }}>
            <span style={{ fontSize: '0.875rem', lineHeight: 1.4, ...number, ...ink(r.strong) }}>{r.text}</span>
            {/* 글자 자리(26px)를 뺀 높이를 가장 큰 막대에 맞춘다 */}
            <span aria-hidden="true" style={{ height: `calc((100% - 26px) * ${r.share / top})`, minHeight: 2, flex: 'none', borderRadius: '5px 5px 0 0', background: r.fill }} />
          </span>
          <span style={{ fontSize: '0.75rem', lineHeight: 1.35, overflowWrap: 'anywhere' }}>{r.label}</span>
        </li>
      ))}
    </ol>
  )
}

// 100칸 중 몇 칸인지로 비율을 보여 준다(한 칸이 1%). 칸은 왼쪽에서 오른쪽, 위에서 아래로 채운다.
// 누적 비율의 경계를 반올림해 칸을 나눈다. 선택지마다 반올림하면 합이 100칸이 아닐 수 있다.
function Waffle({ items }: { items: Item[] }) {
  let total = 0
  const cells = items.flatMap((r) => {
    const from = Math.round(total * 100)
    total += r.share
    return Array.from({ length: Math.round(total * 100) - from }, () => r.fill)
  })
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-16)' }}>
      <div aria-hidden="true" style={{ display: 'grid', gridTemplateColumns: 'repeat(20, minmax(0, 1fr))', gap: 3 }}>
        {cells.map((fill, i) => (
          <span key={i} style={{ aspectRatio: '1', borderRadius: 3, background: fill }} />
        ))}
      </div>
      <Legend items={items} />
    </div>
  )
}

function Stack({ items }: { items: Item[] }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-16)' }}>
      <div aria-hidden="true" style={{ display: 'flex', gap: 2, height: 56, borderRadius: 6, overflow: 'hidden' }}>
        {items.map((r) => (
          <span key={r.key} style={{ flex: `${r.share * 100} 1 0px`, minWidth: 0, display: 'grid', placeItems: 'center', background: r.fill, color: r.onFill, fontSize: '0.8125rem', fontWeight: 700 }}>
            {r.share >= INSIDE_MIN && r.text}
          </span>
        ))}
      </div>
      <Legend items={items} />
    </div>
  )
}

function Legend({ items }: { items: Item[] }) {
  return (
    <ul style={{ ...list, display: 'flex', flexDirection: 'column', gap: 6 }}>
      {items.map((r) => (
        <li key={r.key} style={{ display: 'grid', gridTemplateColumns: '12px minmax(0, 1fr) auto', gap: 10, fontSize: '0.9375rem', lineHeight: 1.45, ...ink(r.strong) }}>
          {/* 이름이 두 줄로 넘어가도 색 표시는 첫 줄에 맞춘다 */}
          <span aria-hidden="true" style={{ width: 12, height: 12, marginTop: 5, borderRadius: 3, background: r.fill }} />
          <span>{r.label}</span>
          <span style={number}>{r.text}</span>
        </li>
      ))}
    </ul>
  )
}
