import type { QuestionStat, ResultSet } from './aggregate'
import { fillSlots } from './summaries'

// 결과 페이지 맨 위에 두는 핵심 인사이트. 결과를 공개할 때 bun run results 로 만든 집계를 보고 사람이 쓴다.
export interface Highlight {
  title: string
  text: string
  // 카드에 크게 적는 비율: 문항 id 와 선택지 코드. 본문에도 같은 숫자가 있어야 한다(highlights.test.ts).
  figure: OptionRef
}

export type OptionRef = { question: string; option: string }

// 첫 화면의 제목. 한 집단이 한 선택지를 고른 비율을 "{who} 10명 중 단 1명만 {text}"로 적고, 옆에 그 장면을 그린 일러스트를 둔다(scripts/type-images.ts). src 는 공유 미리보기(1200×630), full 은 첫 화면에 크게 두는 자르지 않은 그림(1200×800)이다.
// context 는 무엇을 물은 결과인지 알리는 제목 아래 문장이다. 숫자는 요약처럼 선택지 코드로 자리만 두고(summaries.ts), 같은 집단의 답에서 채운다. 없는 회차는 응답자 수만 적는다.
export const HEADLINES: Record<string, OptionRef & { by: string; group: string; who: string; text: string; context: string; image: { src: string; full: string; alt: string } }> = {
  '2026': {
    question: 'next_workplace',
    option: 'stay',
    by: 'status',
    group: 'employed',
    who: '현업 개발자',
    text: '지금 회사에 남고 싶어요',
    context: '지금은 {company_type:small+startup}가 중소기업과 스타트업에서 일하지만, 다음 직장으로 그런 곳을 고른 사람은 남고 싶다는 답까지 합쳐도 {small+startup+stay}예요.',
    image: { src: '/types/results-2026.jpg', full: '/types/results-2026-full.jpg', alt: '한 개발자만 자리에 남아 커피를 들고 있고, 다른 개발자들은 가방을 메고 문을 나서는 그림' },
  },
}

// 제목에 쓸 비율과 10명 중 몇 명인지, 숫자를 채운 제목 아래 문장
export function headlineOf(result: ResultSet) {
  const headline = HEADLINES[result.edition]
  if (!headline) return undefined
  const groups = result.breakdowns.find((b) => b.id === headline.by)!.questions
  // 문항의 답을 그 집단의 것으로 바꾼다
  const inGroup = (id: string): QuestionStat => {
    const q = result.questions.find((x) => x.id === id)!
    const { answered, shares } = groups[id].find((g) => g.group === headline.group)!
    return { ...q, answered, options: q.options.map((o) => ({ ...o, share: shares[o.code] ?? 0, count: Math.round((shares[o.code] ?? 0) * answered) })) }
  }
  const q = inGroup(headline.question)
  const { share } = q.options.find((o) => o.code === headline.option)!
  const others = [...headline.context.matchAll(/\{(\w+):/g)].map(([, id]) => inGroup(id))
  return { ...headline, share, outOfTen: Math.round(share * 10), context: fillSlots(headline.context, [q, ...others]) }
}

// 회차 ID → 핵심 인사이트
export const HIGHLIGHTS: Record<string, Highlight[]> = {
  // 응답자가 126명뿐이라 몇 명의 답에 따라 비율이 쉽게 바뀐다. 10%p보다 작은 차이로 순위를 매기지 않는다.
  '2026': [
    {
      title: 'AI가 코드 대부분을 써요',
      text: 'AI 코딩 도구를 매일 쓴다는 답이 90%였어요. AI 도구를 쓰는 사람 중 54%는 지난 한 달 동안 낸 코드의 90% 이상을 AI가 썼다고 답했어요.',
      figure: { question: 'ai_code_share', option: '90_plus' },
    },
    {
      title: '빨라졌지만 검토할 코드도 늘었어요',
      text: 'AI 도구를 쓰고 나서 84%가 작업 속도가 빨라졌다고 했어요. 그런데 54%는 검토할 코드가 늘었고, 48%는 실력이 줄어드는 것 같다고 답했어요.',
      figure: { question: 'ai_upsides', option: 'speed' },
    },
    {
      title: '절반이 AI가 바꿀 일자리를 고민해요',
      text: '요즘 커리어 고민으로 50%가 AI가 바꿀 일자리를 꼽았어요. 앞으로 1년 안에 일 대부분을 AI에게 맡기고 감독하게 될 것 같다는 답도 55%였어요.',
      figure: { question: 'career_concern', option: 'ai' },
    },
    {
      title: 'Rust를 써 보고 싶어 해요',
      text: '지난 1년 동안 가장 많이 쓴 언어는 TypeScript로, 36%였어요. Rust를 가장 많이 썼다는 사람은 4%였지만, 내년에 더 써 보고 싶은 언어로는 39%가 Rust를 골랐어요.',
      figure: { question: 'want_language', option: 'rust' },
    },
  ],
  // 예시 회차(scripts/sample-results.ts)의 가짜 응답으로 쓴 것
  '2025': [
    {
      title: '가장 힘든 점은 연봉이에요',
      text: '일하는 곳에서 가장 힘든 점으로 41%가 연봉을 꼽았어요. 만족하는 점으로 연봉을 꼽은 사람은 21%였어요.',
      figure: { question: 'job_pain', option: 'pay' },
    },
    {
      title: 'AI가 쓴 코드를 검토하느라 바빠졌어요',
      text: 'AI 도구를 쓰고 나서 힘들어진 점으로 검토할 코드가 늘었다는 답이 29%로 가장 많았어요.',
      figure: { question: 'ai_downsides', option: 'review' },
    },
    {
      title: '코딩 테스트를 1년에 6번 이상 봐요',
      text: '지난 1년 동안 채용 코딩 테스트를 6번 이상 봤다는 답이 41%로 가장 많았어요.',
      figure: { question: 'coding_test', option: '6_plus' },
    },
  ],
}

