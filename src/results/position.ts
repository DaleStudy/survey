import { MIN_GROUP, type ResultSet, shownBreakdowns } from './aggregate'

// 나와 비교하기: 항목(연봉, 근무 시간 등)과 내 구간을 고르면 같은 집단 응답자 가운데 어디쯤인지 보여 준다.
// 집계만으로 계산하고, 고른 값은 화면 상태로만 둔다(주소에도 남기지 않는다).

export interface Metric {
  // 순서 있는 단일 선택 문항의 id
  id: string
  // "무엇과 비교할까요?" 선택지 이름
  name: string
  // 내 구간을 고르는 칸 이름
  pick: string
  // 문항 선택지가 높은 쪽부터 놓였으면 true (연봉 인상률: "10% 이상 올랐어요"가 맨 앞)
  descending?: boolean
  // 위치를 셀 때 빼는 선택지. 구간이 아니라 답을 미뤘거나 견줄 수 없는 답이다.
  skip: string[]
  // 막대와 범례의 이름. 결과 문장에도 "…은 n%" 꼴로 쓰므로 받침으로 끝나는 말로 짓는다.
  below: string
  same: string
  above: string
  // 구간으로만 물어서 정확한 위치 대신 "상위 a~b%" 범위로 말하는 항목
  range?: boolean
  note: string
}

export const METRICS: Metric[] = [
  {
    id: 'salary',
    name: '세전 연봉',
    pick: '나의 세전 연봉',
    skip: ['no_answer'],
    below: '나보다 낮은 구간',
    same: '같은 구간',
    above: '나보다 높은 구간',
    range: true,
    note: '성과급을 뺀 세전 계약 연봉 기준이고, 답하지 않은 사람은 빼고 셌어요. 연봉을 구간으로 물어서 위치도 범위로 나와요.',
  },
  {
    id: 'salary_change',
    name: '1년 동안의 연봉 인상률',
    pick: '1년 전보다 내 연봉은',
    descending: true,
    skip: ['new', 'no_answer'],
    below: '나보다 덜 오른 사람',
    same: '나와 같은 구간',
    above: '나보다 많이 오른 사람',
    note: '1년 전에 일하지 않았거나 답하지 않은 사람은 빼고 셌어요.',
  },
  {
    id: 'weekly_hours',
    name: '주 근무 시간',
    pick: '지난 한 달 동안 일주일 평균 근무 시간',
    skip: [],
    below: '나보다 짧게 일하는 사람',
    same: '나와 같은 구간',
    above: '나보다 오래 일하는 사람',
    note: '일하고 있는 사람만 답했어요.',
  },
  {
    id: 'ai_code_share',
    name: 'AI가 쓴 코드 비율',
    pick: '지난 한 달 동안 내가 낸 코드 중 AI가 쓴 코드',
    skip: [],
    below: 'AI에 덜 맡기는 사람',
    same: '나와 같은 구간',
    above: 'AI에 더 맡기는 사람',
    note: 'AI 코딩 도구를 쓰는 사람만 답했어요.',
  },
]

// 비교할 집단 기준. 결과 화면에서 고를 수 있는 기준(shownBreakdowns) 가운데 이것만 쓴다.
const BY = ['experience', 'role']

export interface Position {
  below: number
  same: number
  above: number
}

// codes 는 낮은 구간부터의 순서, shares 는 code → 비율. 뺄 선택지는 빼고 다시 100%로 맞춘다.
export function position(codes: string[], shares: Record<string, number>, mine: string, skip: string[] = []): Position | undefined {
  const ranked = codes.filter((c) => !skip.includes(c))
  const i = ranked.indexOf(mine)
  const total = ranked.reduce((s, c) => s + (shares[c] ?? 0), 0)
  if (i < 0 || total === 0) return undefined
  const part = (cs: string[]) => cs.reduce((s, c) => s + (shares[c] ?? 0), 0) / total
  return { below: part(ranked.slice(0, i)), same: part([mine]), above: part(ranked.slice(i + 1)) }
}

export interface Distribution {
  // 낮은 쪽부터의 순서
  codes: string[]
  shares: Record<string, number>
  // 위치를 셀 때 들어가는 사람 수. 뺀 선택지를 고른 사람은 세지 않는다.
  ranked: number
}

// 항목의 분포. by 가 없으면 전체 응답자. 문항이나 집단 칸을 숨겼으면(응답자가 적으면) undefined.
export function distribution(result: ResultSet, metric: Metric, by?: string, group?: string): Distribution | undefined {
  const q = result.questions.find((x) => x.id === metric.id)
  if (!q || q.hidden || q.answered < MIN_GROUP) return undefined
  const codes = q.options.map((o) => o.code)
  if (metric.descending) codes.reverse()
  const ranked = (answered: number, shares: Record<string, number>) => Math.round(answered * (1 - metric.skip.reduce((s, c) => s + (shares[c] ?? 0), 0)))
  if (!by) {
    const shares = Object.fromEntries(q.options.map((o) => [o.code, o.share]))
    return { codes, shares, ranked: ranked(q.answered, shares) }
  }
  const stat = result.breakdowns.find((b) => b.id === by)?.questions[metric.id]?.find((g) => g.group === group)
  return stat && !stat.hidden ? { codes, shares: stat.shares, ranked: ranked(stat.answered, stat.shares) } : undefined
}

// 비교할 수 있는 항목. 전체 응답자의 분포가 있어야 한다(문항을 숨겼거나 답한 사람이 적으면 뺀다).
export function availableMetrics(result: ResultSet): Metric[] {
  return METRICS.filter((m) => distribution(result, m) !== undefined)
}

// 비교할 수 있는 집단 기준
export function positionBreakdowns(result: ResultSet) {
  return shownBreakdowns(result).filter((b) => BY.includes(b.id))
}

// 내 구간으로 고를 수 있는 선택지. 문항에 놓인 순서 그대로다.
export function positionChoices(result: ResultSet, metric: Metric): { code: string; label: string }[] {
  return (result.questions.find((x) => x.id === metric.id)?.options ?? []).filter((o) => !metric.skip.includes(o.code))
}
