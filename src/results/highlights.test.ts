import { describe, expect, test } from 'bun:test'
import { RESULTS, SAMPLE_RESULTS } from '.'
import { HEADLINES, HIGHLIGHTS, headlineOf } from './highlights'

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

  for (const edition of Object.keys(HEADLINES)) {
    test(`${edition}: 첫 화면의 제목은 공개하는 집단의 비율이고, "10명 중 몇 명"이 실제 비율과 1%p 넘게 다르지 않다`, async () => {
      const result = await entries[edition].load()
      const { by, question, group, answered, count, outOfTen } = headlineOf(result)!
      expect(result.breakdowns.find((b) => b.id === by)!.questions[question].find((g) => g.group === group)!.hidden).toBe(false)
      expect(count).toBeGreaterThan(0)
      expect(Math.abs(count / answered - outOfTen / 10)).toBeLessThan(0.01)
    })
  }
})
