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
      const { by, question, group, q, count, outOfTen } = headlineOf(result)!
      expect(result.breakdowns.find((b) => b.id === by)!.questions[question].find((g) => g.group === group)!.hidden).toBe(false)
      expect(count).toBeGreaterThan(0)
      expect(Math.abs(count / q.answered - outOfTen / 10)).toBeLessThan(0.01)
    })
  }

  test('2026: 제목 아래 문장의 숫자는 현업 개발자의 답에서 채운다', async () => {
    const { context, count, q } = headlineOf(await RESULTS['2026'].load())!
    expect([count, q.answered]).toEqual([10, 96])
    // 지금: 중소기업 29명 + 스타트업 27명. 다음: 중소기업 0명 + 스타트업 6명 + 남고 싶어요 10명
    expect(context).toContain('58%가')
    expect(context).toContain('17%예요')
  })
})
