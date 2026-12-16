import { describe, expect, test } from 'bun:test'
import type { QuestionStat } from './aggregate'
import { questionsFor } from '@/questions/survey'
import { COLUMNS, DIVERGING, MAX_STEPS, displayOptions, stackBands } from './order'

const stat = (order: QuestionStat['order'], shares: [string, number][]): QuestionStat => ({
  id: 'q',
  section: 's',
  label: 'q',
  type: 'single',
  order,
  shown: 100,
  answered: 100,
  hidden: false,
  options: shares.map(([code, share]) => ({ code, label: code, count: share * 100, share })),
})

const codes = (q: QuestionStat) => displayOptions(q).map((o) => o.code)

describe('결과 선택지 순서', () => {
  test('nominal 은 비율이 높은 순이다', () => {
    expect(codes(stat('nominal', [['java', 0.2], ['python', 0.5], ['go', 0.3]]))).toEqual(['python', 'go', 'java'])
  })

  test('nominal 이어도 기타·모르겠음·무응답은 맨 아래에 원래 순서대로 둔다', () => {
    const q = stat('nominal', [['unknown', 0.4], ['aws', 0.3], ['other', 0.5], ['gcp', 0.1]])
    expect(codes(q)).toEqual(['aws', 'gcp', 'unknown', 'other'])
    const major = stat('nominal', [['cs', 0.2], ['no_answer', 0.5], ['stem', 0.3]])
    expect(codes(major)).toEqual(['stem', 'cs', 'no_answer'])
  })

  test('비율이 같으면 원래 순서를 지킨다', () => {
    expect(codes(stat('nominal', [['a', 0.3], ['b', 0.4], ['c', 0.3]]))).toEqual(['b', 'a', 'c'])
  })

  test('ordinal 과 order 가 없는 예전 집계는 원래 순서 그대로다', () => {
    const shares: [string, number][] = [['lt_20', 0.1], ['20_30', 0.5], ['30_40', 0.4]]
    expect(codes(stat('ordinal', shares))).toEqual(['lt_20', '20_30', '30_40'])
    expect(codes(stat(undefined, shares))).toEqual(['lt_20', '20_30', '30_40'])
  })

  test('원본 배열을 바꾸지 않는다', () => {
    const q = stat('nominal', [['a', 0.1], ['b', 0.9]])
    displayOptions(q)
    expect(q.options.map((o) => o.code)).toEqual(['a', 'b'])
  })
})

describe('집단별 누적 막대의 칸', () => {
  test('순서 있는 단일 선택만 쌓고, 순서 밖의 선택지는 따로 둔다', () => {
    expect(stackBands(stat('nominal', [['a', 0.5], ['b', 0.5]]))).toBeUndefined()
    const bands = stackBands(stat('ordinal', [['low', 0.3], ['high', 0.5], ['no_answer', 0.2]]))
    expect(bands?.steps.map((b) => b.codes)).toEqual([['low'], ['high']])
    expect(bands?.residual.map((b) => b.codes)).toEqual([['no_answer']])
  })

  test('단계가 너무 많으면 쌓지 않는다', () => {
    const many = Array.from({ length: MAX_STEPS + 1 }, (_, i): [string, number] => [`s${i}`, 1 / (MAX_STEPS + 1)])
    expect(stackBands(stat('ordinal', many))).toBeUndefined()
  })

  // 묶은 구간이 선택지를 빠뜨리거나 두 번 세면 막대의 합이 100% 가 아니게 된다
  test('2026 문항: 칸이 순서 밖의 선택지를 뺀 모든 선택지를 한 번씩 덮는다', () => {
    for (const q of questionsFor('2026')!) {
      if (q.type !== 'single') continue
      const options = q.options.map((o) => ({ code: o.code, label: o.label, count: 0, share: 0 }))
      const bands = stackBands({ ...stat(q.order, []), id: q.id, options })
      if (!bands) continue
      expect([...bands.steps, ...bands.residual].flatMap((b) => b.codes).sort()).toEqual(q.options.map((o) => o.code).sort())
    }
  })
})

describe('차트 모양 설정', () => {
  const questions = questionsFor('2026')!
  const find = (id: string) => questions.find((q) => q.id === id)

  test('세로 막대 문항은 순서 있는 단일 선택이고, 짧은 이름은 있는 선택지에만 붙인다', () => {
    for (const [id, ticks] of Object.entries(COLUMNS)) {
      const q = find(id)
      expect(q?.type).toBe('single')
      expect(q?.order).toBe('ordinal')
      expect(q?.options.map((o) => o.code)).toEqual(expect.arrayContaining(Object.keys(ticks)))
    }
  })

  test('양방향 막대 문항의 칸은 있는 선택지이고 한 번씩만 쓴다', () => {
    for (const [id, spec] of Object.entries(DIVERGING)) {
      const codes = [...spec.negative, spec.neutral, ...spec.positive].flatMap((b) => b.codes)
      expect(find(id)?.options.map((o) => o.code)).toEqual(expect.arrayContaining(codes))
      expect(new Set(codes).size).toBe(codes.length)
      // 왼쪽 색은 두 단계까지다(src/components/ResultChart.tsx 의 NEGATIVE)
      expect(spec.negative.length).toBeLessThanOrEqual(2)
    }
  })
})
