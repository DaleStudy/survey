import type { OptionStat, QuestionStat } from './aggregate'

// "기타", "잘 모르겠어요", "답하지 않을게요"처럼 답을 미룬 선택지. 비율이 높아도 맨 아래에 둔다.
const RESIDUAL = new Set(['other', 'unknown', 'undecided', 'no_answer'])

export function isResidual(code: string): boolean {
  return RESIDUAL.has(code)
}

// 결과 화면(차트와 표)에 보여 줄 선택지 순서.
// nominal 문항만 전체 응답 비율이 높은 순으로 정렬한다. 집단별 보기도 이 순서를 따라서, 보기를 바꿔도 줄이 움직이지 않는다.
// ordinal 이거나 order 가 없는 문항(예전 집계)은 원래 순서 그대로 둔다.
export function displayOptions(q: QuestionStat): OptionStat[] {
  if (q.order !== 'nominal') return q.options
  const residual = (o: OptionStat) => isResidual(o.code)
  // 맨 아래 선택지끼리와 비율이 같은 선택지끼리는 원래 순서를 지킨다 (Array.prototype.sort 는 안정 정렬)
  return [...q.options].sort((a, b) => {
    if (residual(a) !== residual(b)) return residual(a) ? 1 : -1
    return residual(a) ? 0 : b.share - a.share
  })
}

export type Band = { label: string; codes: string[] }

// 연봉처럼 구간이 많은 문항은 집단별 누적 막대에서 몇 구간씩 묶는다. 표로 보기에는 원래 구간이 그대로 나온다.
const PAY_BANDS: Band[] = [
  { label: '3천만 원 미만', codes: ['lt_20', '20_30'] },
  { label: '3천만 원대', codes: ['30_40'] },
  { label: '4천만 원대', codes: ['40_50'] },
  { label: '5~7천만 원', codes: ['50_60', '60_70'] },
  { label: '7천만~1억 원', codes: ['70_80', '80_90', '90_100'] },
  { label: '1억 원 이상', codes: ['100_150', '150_200', '200_plus'] },
]
const FOLDS: Record<string, Band[]> = { salary: PAY_BANDS, total_comp: PAY_BANDS }

// 한 막대에 쌓을 수 있는 단계 수. 보라 한 색의 밝기 단계 수(src/lib/chartColors.ts 의 SEQUENTIAL)와 같다.
export const MAX_STEPS = 7

// 집단별 보기에서 한 집단의 답을 한 막대에 쌓을 때의 칸. 순서 있는 단일 선택 문항만 쌓는다(비율의 합이 100%).
// 단계가 MAX_STEPS 보다 많으면 undefined 이고, 화면은 선택지마다 집단 막대를 나란히 그린다.
export function stackBands(q: QuestionStat): { steps: Band[]; residual: Band[] } | undefined {
  if (q.type !== 'single' || q.order !== 'ordinal') return undefined
  const steps = FOLDS[q.id] ?? q.options.filter((o) => !isResidual(o.code)).map((o) => ({ label: o.label, codes: [o.code] }))
  if (steps.length < 2 || steps.length > MAX_STEPS) return undefined
  return { steps, residual: q.options.filter((o) => isResidual(o.code)).map((o) => ({ label: o.label, codes: [o.code] })) }
}
