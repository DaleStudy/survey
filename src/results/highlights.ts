// 결과 페이지 맨 위에 두는 핵심 발견. 결과를 공개할 때 bun run results 로 만든 집계를 보고 사람이 쓴다.
export interface Highlight {
  title: string
  text: string
  // 근거 차트. 공유 차트 id(src/results/share.ts)와 같다. 숨긴 문항은 차트가 없어서 쓸 수 없다(highlights.test.ts).
  chart: string
}

// 회차 ID → 핵심 발견
export const HIGHLIGHTS: Record<string, Highlight[]> = {
  // 예시 회차(scripts/sample-results.ts)의 가짜 응답으로 쓴 것
  '2025': [
    {
      title: '가장 힘든 점은 연봉이에요',
      text: '일하는 곳에서 가장 힘든 점으로 41%가 연봉을 꼽았어요. 만족하는 점으로 연봉을 꼽은 사람은 21%였어요.',
      chart: 'compare-workplace',
    },
    {
      title: 'AI가 쓴 코드를 검토하느라 바빠졌어요',
      text: 'AI 도구를 쓰고 나서 힘들어진 점으로 검토할 코드가 늘었다는 답이 29%로 가장 많았어요.',
      chart: 'compare-ai',
    },
    {
      title: '코딩 테스트를 1년에 6번 이상 봐요',
      text: '지난 1년 동안 채용 코딩 테스트를 6번 이상 봤다는 답이 41%로 가장 많았어요.',
      chart: 'coding_test',
    },
  ],
}

