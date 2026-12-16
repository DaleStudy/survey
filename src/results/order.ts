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

// 전체 보기에서 세로 막대로 그리는 문항. 선택지가 숫자 구간이라 왼쪽에서 오른쪽으로 분포의 모양을 읽는다.
// 값은 x축에 쓸 짧은 이름(code → 이름)이고, 없는 code 는 원래 이름을 쓴다. 툴팁과 표로 보기에는 원래 이름이 나온다.
const PAY_TICKS: Record<string, string> = {
  lt_20: '2천 미만',
  '20_30': '2천만',
  '30_40': '3천만',
  '40_50': '4천만',
  '50_60': '5천만',
  '60_70': '6천만',
  '70_80': '7천만',
  '80_90': '8천만',
  '90_100': '9천만',
  '100_150': '1억~',
  '150_200': '1.5억~',
  '200_plus': '2억~',
  no_answer: '무응답',
}
export const COLUMNS: Record<string, Record<string, string>> = {
  experience: { none: '없음', '1_2': '1~3년', '3_5': '3~6년', '6_9': '6~10년', '10_14': '10~15년', '15_plus': '15년~' },
  age: { '45_plus': '45세~', no_answer: '무응답' },
  company_size: { '1000_4999': '1천~5천명', '5000_plus': '5천명~', unknown: '모름' },
  weekly_hours: {},
  salary: PAY_TICKS,
  total_comp: PAY_TICKS,
  coding_test: { '0': '안 봤어요' },
  job_search_months: {},
  applications: { '0': '안 했어요' },
  study_hours: { '0': '안 해요' },
  ai_code_share: {},
}

// 줄었다 ↔ 늘었다처럼 방향이 있는 문항. neutral 을 가운데에 두고 negative 는 왼쪽, positive 는 오른쪽으로 쌓는다(가운데에서 먼 순서가 바깥).
// 어느 쪽에도 없는 선택지("1년 전에는 일하지 않았어요" 등)는 막대에서 빼고 차트 아래에 따로 적는다. label 은 범례에 쓰는 짧은 이름이다.
export type DivergingSpec = { negative: Band[]; neutral: Band; positive: Band[] }
export const DIVERGING: Record<string, DivergingSpec> = {
  salary_change: {
    negative: [{ label: '줄었어요', codes: ['down'] }],
    neutral: { label: '그대로', codes: ['same'] },
    positive: [
      { label: '2% 미만', codes: ['up_lt_2'] },
      { label: '2~3%', codes: ['up_lt_3'] },
      { label: '3~5%', codes: ['up_lt_5'] },
      { label: '5~10%', codes: ['up_lt_10'] },
      { label: '10% 이상', codes: ['up_10_plus'] },
    ],
  },
}
