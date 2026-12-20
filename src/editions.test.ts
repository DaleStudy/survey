import { describe, expect, test } from 'bun:test'
import { existsSync } from 'node:fs'
import { EDITIONS, type Edition, doneKey, isBeta, isClosed, nextEditionYear, openEditions } from './editions'
import { DEV_TYPES } from './lib/devType'
import { QUESTION_EDITIONS, SCALE_POINTS, questionsFor } from './questions/survey'

const edition = (closesAt?: string): Edition => ({ id: 'x', title: 'x', survey: true, devTypes: false, closesAt })

describe('회차', () => {
  test('마감 시각이 없으면 열려 있고, 마감 시각부터 닫힌다', () => {
    expect(isClosed(edition(), new Date('2030-01-01T00:00:00Z'))).toBe(false)
    const e = edition('2026-12-06T23:59:59+09:00')
    expect(isClosed(e, new Date('2026-12-06T14:59:58Z'))).toBe(false)
    expect(isClosed(e, new Date('2026-12-06T14:59:59Z'))).toBe(true)
  })

  test('응답을 받는 회차는 문항 파일이 있다', () => {
    for (const e of EDITIONS.filter((e) => e.survey)) expect(questionsFor(e.id)).toBeDefined()
  })

  // 완료 화면이 배지 마크다운을, 유형 공유 페이지가 미리보기 이미지를 이 경로로 내준다
  test('응답을 받는 회차는 참여 배지가 있다', () => {
    for (const e of EDITIONS.filter((e) => e.survey)) expect(existsSync(`public/badges/${e.id}.svg`)).toBe(true)
  })

  test('유형을 보여 주는 회차는 유형마다 미리보기 이미지가 있다 (bun scripts/og-images.ts)', () => {
    for (const e of EDITIONS.filter((e) => e.devTypes))
      for (const t of DEV_TYPES) expect(existsSync(`public/og/${e.id}/${t.slug}.jpg`)).toBe(true)
  })

  test('회차 ID 는 주소에 쓸 수 있는 모양이다', () => {
    for (const e of EDITIONS) expect(e.id).toMatch(/^\d{4}(-[a-z0-9]+)?$/)
    expect(new Set(EDITIONS.map((e) => e.id)).size).toBe(EDITIONS.length)
  })

  test('시작일 전까지만 베타다', () => {
    const e = { ...edition(), opensAt: '2026-11-16' }
    expect(isBeta(e, new Date('2026-11-15T23:59:59+09:00'))).toBe(true)
    expect(isBeta(e, new Date('2026-11-16T00:00:00+09:00'))).toBe(false)
    expect(isBeta(edition(), new Date('2026-11-01T00:00:00+09:00'))).toBe(false)
  })

  test('베타 때 남긴 완료 표시는 시작 뒤에 읽는 키와 다르다', () => {
    const e = { ...edition(), opensAt: '2026-11-16' }
    expect(doneKey(e, new Date('2026-11-15T23:59:59+09:00'))).toBe('survey-x-beta-done')
    expect(doneKey(e, new Date('2026-11-16T00:00:00+09:00'))).toBe('survey-x-open-done')
    expect(doneKey(edition(), new Date('2026-11-01T00:00:00+09:00'))).toBe('survey-x-open-done')
  })

  test('마감이 지나면 열린 회차에서 빠진다', () => {
    expect(openEditions(new Date('2026-11-20T00:00:00+09:00')).map((e) => e.id)).toContain('2026')
    expect(openEditions(new Date('2026-12-14T00:00:00+09:00')).map((e) => e.id)).not.toContain('2026')
  })

  test('다음 회차는 가장 최근 회차의 다음 해이고, 예시 회차와 반기·트랙 회차 꼬리는 세지 않는다', () => {
    const e = (id: string, sample?: boolean): Edition => ({ ...edition(), id, sample })
    expect(nextEditionYear([e('2026'), e('2025', true)])).toBe(2027)
    expect(nextEditionYear([e('2026'), e('2027-h1')])).toBe(2028)
    expect(nextEditionYear([e('2026'), e('2030', true)])).toBe(2027)
  })
})

// 회차끼리 결과를 비교할 수 있게 한다 (docs/data-model.md 의 "키")
describe('회차 간 문항 일관성', () => {
  const all = QUESTION_EDITIONS.flatMap((id) => questionsFor(id)!.map((q) => ({ edition: id, q })))

  test('같은 문항 id 는 모든 회차에서 유형이 같다', () => {
    for (const { q } of all) {
      for (const other of all.filter((o) => o.q.id === q.id)) expect(other.q.type).toBe(q.type)
    }
  })

  test('한 문항 안에서 선택지 code 는 겹치지 않는다', () => {
    // code 의 뜻이 바뀌었는지는 자동으로 알 수 없다. 뜻을 바꾸려면 새 code 를 쓴다 (questions/*.yaml 머리말).
    for (const { q } of all) {
      const codes = q.options.map((o) => o.code)
      expect(new Set(codes).size).toBe(codes.length)
    }
  })

  test('선택형 문항은 모두 order 를 적고, 같은 문항 id 는 모든 회차에서 order 가 같다', () => {
    // 빠뜨리면 원래 순서로 보여서 nominal 문항이 비율 순으로 정렬되지 않는다.
    // 그렇다고 기본값을 nominal 로 두면 연봉 구간 같은 ordinal 문항이 뒤섞이므로, 기본값 없이 꼭 적게 한다.
    const choice = all.filter(({ q }) => q.type === 'single' || q.type === 'multi')
    const missing = choice.filter(({ q }) => q.order !== 'ordinal' && q.order !== 'nominal').map(({ edition, q }) => `${edition}/${q.id}`)
    expect(missing).toEqual([])
    for (const { q } of choice) {
      for (const other of choice.filter((o) => o.q.id === q.id)) expect(other.q.order).toBe(q.order)
    }
  })

  test('척도 문항은 모두 1~5점이다', () => {
    const scales = all.filter(({ q }) => q.type === 'scale')
    const range = SCALE_POINTS.map(Number)
    const wrong = scales
      .filter(({ q }) => q.scale?.min.value !== range[0] || q.scale?.max.value !== range.at(-1))
      .map(({ edition, q }) => `${edition}/${q.id}`)
    expect(wrong).toEqual([])
  })
})
