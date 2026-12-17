import { describe, expect, test } from 'bun:test'
import { questionsFor } from '@/questions/survey'
import r2025 from './2025.json'
import type { ResultSet } from './aggregate'
import { METRICS, availableMetrics, distribution, position, positionBreakdowns, positionChoices } from './position'

const result = r2025 as unknown as ResultSet
const codes = ['lt_20', '20_30', '30_40', 'no_answer']
const salary = METRICS.find((m) => m.id === 'salary')!

describe('나와 비교하기', () => {
  test('내 구간보다 낮은, 같은, 높은 구간의 비율을 센다', () => {
    const p = position(codes, { lt_20: 0.2, '20_30': 0.3, '30_40': 0.5 }, '20_30')
    expect(p?.below).toBeCloseTo(0.2)
    expect(p?.same).toBeCloseTo(0.3)
    expect(p?.above).toBeCloseTo(0.5)
  })

  test('뺄 선택지를 고른 사람은 빼고 다시 100%로 맞춘다', () => {
    const p = position(codes, { lt_20: 0.2, '20_30': 0.2, '30_40': 0.4, no_answer: 0.2 }, 'lt_20', ['no_answer'])
    expect(p?.below).toBe(0)
    expect(p?.same).toBeCloseTo(0.25)
    expect(p?.above).toBeCloseTo(0.75)
  })

  test('구간에 없는 값이나 답이 없는 집단은 위치를 내지 않는다', () => {
    expect(position(codes, { lt_20: 1 }, 'no_answer', ['no_answer'])).toBeUndefined()
    expect(position(codes, {}, 'lt_20')).toBeUndefined()
  })

  test('높은 쪽부터 놓인 문항은 낮은 쪽부터로 뒤집어 센다', () => {
    const change = METRICS.find((m) => m.descending)!
    const d = distribution(result, change)!
    const q = result.questions.find((x) => x.id === change.id)!
    expect(d.codes).toEqual(q.options.map((o) => o.code).reverse())
  })

  test('뺄 선택지는 고를 수 없고, 인원도 그 선택지를 고른 사람을 빼고 센다', () => {
    expect(positionChoices(result, salary).map((o) => o.code)).not.toContain('no_answer')
    const q = result.questions.find((x) => x.id === salary.id)!
    const skipped = q.options.find((o) => o.code === 'no_answer')!.count
    expect(distribution(result, salary)?.ranked).toBe(q.answered - skipped)
  })

  test('숨긴 집단 칸은 분포를 내지 않는다', () => {
    for (const b of positionBreakdowns(result)) {
      for (const g of b.questions[salary.id]) expect(distribution(result, salary, b.id, g.group) === undefined).toBe(g.hidden)
    }
  })

  test('비교 항목은 순서 있는 단일 선택 문항이고, 뺄 선택지는 그 문항에 있다', () => {
    const questions = questionsFor('2026')!
    for (const m of METRICS) {
      const q = questions.find((x) => x.id === m.id)
      expect(q?.type).toBe('single')
      expect(q?.order).toBe('ordinal')
      expect(q?.options.map((o) => o.code)).toEqual(expect.arrayContaining(m.skip))
    }
    expect(availableMetrics(result).length).toBe(METRICS.length)
  })
})
