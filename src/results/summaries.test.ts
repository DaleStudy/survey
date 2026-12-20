import { describe, expect, test } from 'bun:test'
import { RESULTS } from '.'
import { FEW_ANSWERED, MIN_GROUP, type QuestionStat } from './aggregate'
import { type SharedChart, sharedCharts } from './share'
import { LEADS, SUMMARIES, fillSlots, summarize } from './summaries'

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
        const { title, detail } = summarize(edition, c.id, questionsOf(c))!
        expect(`${title} ${detail}`).not.toMatch(/[{}]|NaN/)
        expect(title).toMatch(/요$/)
        if (detail) expect(detail.match(/요\./g)).toHaveLength(1)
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

  for (const [edition, leads] of Object.entries(LEADS)) {
    test(`${edition}: 자유 의견만 있는 주제를 빼고 주제마다 그 주제의 대표 문항이 있고, 큰 숫자는 제목에 나온 선택지다`, async () => {
      const questions = (await RESULTS[edition].load()).questions.filter((q) => q.type !== 'long')
      expect(Object.keys(leads).sort()).toEqual([...new Set(questions.map((q) => q.sectionId))].sort())
      for (const [section, { question, figure }] of Object.entries(leads)) {
        const q = questions.find((x) => x.id === question)!
        expect(q.sectionId).toBe(section)
        expect(summarize(edition, question, [q])!.title).toContain(fillSlots(figure, [q]))
      }
    })
  }

  test('비율과 인원을 집계에서 계산한다', () => {
    const option = (code: string, count: number) => ({ code, label: code, count, share: count / 8 })
    const q = { id: 'q', answered: 8, options: [option('a', 3), option('b', 2)] } as QuestionStat
    expect(fillSlots('{n} 중 {#a}, {a}, {a+b}, {q:b}', [q])).toBe('8명 중 3명, 38%, 63%, 25%')
    expect(() => fillSlots('{c}', [q])).toThrow()
    SUMMARIES.test = { q: '{a}가 골라요. 나머지는 {b}예요.' }
    expect(summarize('test', 'q', [q])).toEqual({ title: '38%가 골라요', detail: '나머지는 25%예요.', strong: new Set(['a']) })
    delete SUMMARIES.test
    expect(summarize('test', 'q', [q])).toBeUndefined()
  })
})
