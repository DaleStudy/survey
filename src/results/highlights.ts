// 결과 페이지 맨 위에 두는 핵심 인사이트. 결과를 공개할 때 bun run results 로 만든 집계를 보고 사람이 쓴다.
export interface Highlight {
  title: string
  text: string
  // 카드에 크게 적는 비율: 문항 id 와 선택지 코드. 본문에도 같은 숫자가 있어야 한다(highlights.test.ts).
  figure: OptionRef
}

export type OptionRef = { question: string; option: string }

// 첫 화면의 제목. "126명 중 63명이" 다음에 text 가 이어지고, 응답자마다 점을 하나씩 찍어 count 만큼 칠한다. dots 는 칠한 점의 설명이다.
// 모든 응답자가 답한 문항만 쓸 수 있다. 없는 회차는 응답자 수만 적는다.
export const HEADLINES: Record<string, OptionRef & { text: string; dots: string }> = {
  '2026': { question: 'career_concern', option: 'ai', text: 'AI가 바꿀 일자리를 고민해요', dots: '요즘 커리어에서 가장 큰 고민으로 AI가 바꿀 일자리를 꼽은 사람' },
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
      title: '1년 안에 AI를 감독하게 될 것 같아요',
      text: '앞으로 1년 동안 일 대부분을 AI에게 맡기고 감독하게 될 것 같다는 답이 55%였어요. AI가 내 일을 대신해서 일자리가 위태로워질 것 같다는 답은 26%였어요.',
      figure: { question: 'ai_outlook', option: 'delegate' },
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

