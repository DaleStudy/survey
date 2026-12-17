import { Select, Text } from 'daleui'
import { useState } from 'react'
import { BRAND, BRAND_SOFT, LIKERT } from '@/lib/chartColors'
import { MIN_GROUP, type ResultSet } from '@/results/aggregate'
import { type Metric, type Position, availableMetrics, distribution, position, positionBreakdowns, positionChoices } from '@/results/position'

const percent = (share: number) => Math.round(share * 100)

// 낮은 쪽은 척도의 가운데 회색, 같은 구간은 브랜드 보라, 높은 쪽은 옅은 보라. 칸 아래에 이름과 비율을 함께 적는다.
const COLORS = { below: LIKERT[2], same: BRAND, above: BRAND_SOFT } as const
const KEYS = ['below', 'same', 'above'] as const

// 고른 값은 이 컴포넌트의 상태로만 두고 주소나 서버로 보내지 않는다(src/results/position.ts)
export function MyPosition({ result }: { result: ResultSet }) {
  const metrics = availableMetrics(result)
  const [metricId, setMetricId] = useState(metrics[0]?.id ?? '')
  const [by, setBy] = useState('')
  const [group, setGroup] = useState('')
  const [mine, setMine] = useState('')
  const metric = metrics.find((m) => m.id === metricId) ?? metrics[0]
  const breakdowns = positionBreakdowns(result)
  const breakdown = breakdowns.find((b) => b.id === by)
  const short = (label: string) => label.replace(/별$/, '')
  if (!metric) return null
  const dist = by ? (group ? distribution(result, metric, by, group) : undefined) : distribution(result, metric)
  const p = dist && mine ? position(dist.codes, dist.shares, mine, metric.skip) : undefined
  const who = breakdown ? `${short(breakdown.label)} ${breakdown.groups.find((g) => g.code === group)?.label}` : '전체'
  const segments = KEYS.map((key) => ({ key, label: metric[key], color: COLORS[key] }))
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-20)' }}>
      {/* 비교할 항목은 드롭다운 대신 버튼으로 모두 보여 준다. 드롭다운은 열어 보기 전에는 다른 항목이 있는 줄 모른다. */}
      <div role="group" aria-label="무엇을 비교할까요?" style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--spacing-8)' }}>
        {metrics.map((m) => {
          const on = m.id === metric.id
          return (
            <button
              key={m.id}
              type="button"
              aria-pressed={on}
              onClick={() => {
                setMetricId(m.id)
                setMine('')
              }}
              style={{
                minHeight: 40,
                padding: '0 var(--spacing-16)',
                borderRadius: 999,
                border: `1px solid ${on ? 'var(--colors-fg-brand)' : 'var(--colors-border-neutral)'}`,
                background: on ? 'var(--colors-bg-brand)' : 'var(--colors-app-bg)',
                color: on ? 'var(--colors-fg-brand)' : 'inherit',
                fontSize: 14,
                fontWeight: on ? 700 : 500,
                cursor: 'pointer',
              }}
            >
              {m.name}
            </button>
          )
        })}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 'var(--spacing-12)' }}>
        <Select
          label="누구와 비교할까요?"
          value={by}
          onChange={(e) => {
            setBy(e.target.value)
            setGroup('')
          }}
        >
          <option value="">전체 응답자</option>
          {breakdowns.map((b) => (
            <option key={b.id} value={b.id}>
              같은 {short(b.label)}
            </option>
          ))}
        </Select>
        {breakdown && (
          <Select label={`나의 ${short(breakdown.label)}`} placeholder="골라 주세요" value={group} onChange={(e) => setGroup(e.target.value)}>
            {breakdown.groups.map((g) => {
              // 응답자가 적어서 숨긴 칸은 분포가 없어서 고를 수 없다
              const hidden = breakdown.questions[metric.id]?.find((x) => x.group === g.code)?.hidden ?? true
              return (
                <option key={g.code} value={g.code} disabled={hidden}>
                  {g.label}
                  {hidden ? ` (응답자가 ${MIN_GROUP}명보다 적어요)` : ''}
                </option>
              )
            })}
          </Select>
        )}
        <Select label={metric.pick} placeholder="골라 주세요" value={mine} onChange={(e) => setMine(e.target.value)}>
          {positionChoices(result, metric).map((o) => (
            <option key={o.code} value={o.code}>
              {o.label}
            </option>
          ))}
        </Select>
      </div>

      {/* 결과 문장이 바뀔 때 스크린 리더가 읽도록, 알림 영역은 처음부터 두고 안의 글자만 바꾼다 */}
      <div role="status">
        {p && dist ? (
          <Text weight="semibold" style={{ fontSize: '1.125rem', lineHeight: 1.6 }}>
            {who} 응답자 {dist.ranked.toLocaleString()}명 가운데 {headline(metric, p)}
          </Text>
        ) : (
          <Text size="sm" muted>
            비교할 항목과 사람, 내 구간을 고르면 그 안에서 어디쯤인지 보여 드려요.
          </Text>
        )}
      </div>
      {p && (
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-12)' }}>
          <div role="img" aria-label={segments.map((s) => `${s.label} ${percent(p[s.key])}%`).join(', ')} style={{ display: 'flex', height: 28, gap: 2, borderRadius: 6, overflow: 'hidden' }}>
            {segments.map((s) => (
              <div key={s.key} style={{ width: `${p[s.key] * 100}%`, background: s.color }} />
            ))}
          </div>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--spacing-8) var(--spacing-20)' }}>
            {segments.map((s) => (
              <span key={s.key} style={{ display: 'inline-flex', alignItems: 'center', gap: 6, fontSize: 14 }}>
                <span style={{ width: 10, height: 10, borderRadius: 10, background: s.color }} />
                {s.label} {percent(p[s.key])}%
              </span>
            ))}
          </div>
        </div>
      )}
      <Text size="sm" muted>
        {metric.note} 고른 값은 이 화면에서만 쓰고 어디에도 보내지 않아요.
      </Text>
    </div>
  )
}

// 연봉처럼 구간으로만 아는 항목은 정확한 백분위 대신 "상위 a~b%" 범위로 말한다.
// 다른 항목은 나보다 위에 있는 사람과 같은 구간의 비율을 그대로 말한다.
function headline(metric: Metric, p: Position): string {
  if (!metric.range) return `${metric.above}은 ${percent(p.above)}%, ${metric.same}은 ${percent(p.same)}%예요.`
  const bottom = percent(p.above + p.same)
  if (p.above === 0) return `가장 높은 구간이에요. 상위 ${bottom}% 안에 들어요.`
  if (p.below === 0) return `가장 낮은 구간이에요. 하위 ${percent(p.same)}% 안에 들어요.`
  return `상위 ${percent(p.above)}~${bottom}% 사이예요.`
}
