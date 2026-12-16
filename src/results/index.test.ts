import { describe, expect, test } from 'bun:test'
import { RESULTS, SAMPLE_RESULTS, publishedResult } from '.'

describe('결과 목록', () => {
  // 회차 목록과 헤더는 집계를 읽지 않고 total 만 본다
  test('적어 둔 응답자 수가 집계 파일과 같다', async () => {
    for (const [edition, entry] of Object.entries({ ...RESULTS, ...SAMPLE_RESULTS })) {
      const result = await entry.load()
      expect(result.edition).toBe(edition)
      expect(result.total).toBe(entry.total)
    }
  })

  test('등록한 결과도 회차의 공개일(한국 시간 0시) 전에는 화면에 내보내지 않는다', () => {
    expect(publishedResult('2026', new Date('2026-12-20T14:59:59Z'))).toBeUndefined()
    expect(publishedResult('2026', new Date('2026-12-20T15:00:00Z'))).toBe(RESULTS['2026'])
  })
})
