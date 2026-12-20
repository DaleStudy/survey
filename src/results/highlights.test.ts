import { describe, expect, test } from 'bun:test'
import { RESULTS, SAMPLE_RESULTS } from '.'
import { HEADLINES, HIGHLIGHTS } from './highlights'

describe('핵심 인사이트', () => {
  const entries = { ...RESULTS, ...SAMPLE_RESULTS }

  for (const [edition, highlights] of Object.entries(HIGHLIGHTS)) {
    test(`${edition}: 크게 적는 비율이 집계에 있고 본문에도 나온다`, async () => {
      const { questions } = await entries[edition].load()
      for (const { figure, text } of highlights) {
        const option = questions.find((q) => q.id === figure.question && !q.hidden)?.options.find((o) => o.code === figure.option)
        expect(option).toBeDefined()
        expect(text).toContain(`${Math.round(option!.share * 100)}%`)
      }
    })
  }

  for (const [edition, headline] of Object.entries(HEADLINES)) {
    test(`${edition}: 첫 화면의 제목은 모든 응답자가 답한 문항으로 쓴다`, async () => {
      const { questions, total } = await entries[edition].load()
      const q = questions.find((x) => x.id === headline.question)!
      expect(q.answered).toBe(total)
      expect(q.options.map((o) => o.code)).toContain(headline.option)
    })
  }
})
