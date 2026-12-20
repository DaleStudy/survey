import { describe, expect, test } from 'bun:test'
import { RESULTS } from '.'
import { FEW_ANSWERED, MIN_GROUP, type QuestionStat } from './aggregate'
import { type SharedChart, sharedCharts } from './share'
import { SUMMARIES, summarize } from './summaries'

const questionsOf = (c: SharedChart): QuestionStat[] => (c.kind === 'question' ? [c.q] : c.view.series.map((s) => s.q))

describe('차트 요약', () => {
  for (const [edition, summaries] of Object.entries(SUMMARIES)) {
    const load = async () => sharedCharts(await RESULTS[edition].load())

    test(`${edition}: 10명 이상 답한 차트마다 요약이 있고, 없는 차트의 요약은 없다`, async () => {
      const ids = (await load()).filter((c) => questionsOf(c).every((q) => q.answered >= FEW_ANSWERED)).map((c) => c.id)
      expect(Object.keys(summaries).sort()).toEqual(ids.sort())
    })

    test(`${edition}: 빈칸이 모두 채워지고 두 문장을 넘지 않는다`, async () => {
      for (const c of await load()) {
        if (!summaries[c.id]) continue
        const text = summarize(edition, c.id, questionsOf(c))!
        expect(text).not.toMatch(/[{}]|NaN/)
        expect(text.match(/요\./g)!.length).toBeLessThanOrEqual(2)
      }
    })

    test(`${edition}: 여러 개 고르는 문항의 비율은 합치지 않고, 적게 답한 문항은 인원으로 쓴다`, async () => {
      const questions = new Map((await load()).flatMap(questionsOf).map((q) => [q.id, q]))
      for (const [id, text] of Object.entries(summaries)) {
        for (const [, people, question, codes] of text.matchAll(/\{(#?)(?:(\w+):)?([\w+]+)\}/g)) {
          if (codes === 'n') continue
          const q = questions.get(question ?? id)!
          if (codes.includes('+')) expect(`${id} ${q.type}`).not.toBe(`${id} multi`)
          if (q.answered < MIN_GROUP) expect(`${id} ${people}`).toBe(`${id} #`)
        }
      }
    })
  }

  test('비율과 인원을 집계에서 계산한다', () => {
    const option = (code: string, count: number) => ({ code, label: code, count, share: count / 8 })
    const q = { id: 'q', answered: 8, options: [option('a', 3), option('b', 2)] } as QuestionStat
    SUMMARIES.test = { q: '{n} 중 {#a}, {a}, {a+b}, {q:b}' }
    expect(summarize('test', 'q', [q])).toBe('8명 중 3명, 38%, 63%, 25%')
    SUMMARIES.test.q = '{c}'
    expect(() => summarize('test', 'q', [q])).toThrow()
    delete SUMMARIES.test
    expect(summarize('test', 'q', [q])).toBeUndefined()
  })
})
