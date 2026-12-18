import { describe, expect, test } from 'bun:test'
import { RESULTS, SAMPLE_RESULTS } from '.'
import { HIGHLIGHTS } from './highlights'
import { sharedCharts } from './share'

describe('핵심 인사이트', () => {
  const entries = { ...RESULTS, ...SAMPLE_RESULTS }

  for (const [edition, highlights] of Object.entries(HIGHLIGHTS)) {
    test(`${edition}: 결과가 있는 회차다`, () => {
      expect(entries[edition]).toBeDefined()
    })

    test(`${edition}: 근거 차트가 결과 화면에 있다`, async () => {
      const ids = sharedCharts(await entries[edition].load()).map((c) => c.id)
      for (const h of highlights) expect(ids).toContain(h.chart)
    })

    test(`${edition}: 덧붙인 막대는 결과 화면에 있는 문항의 선택지다`, async () => {
      const charts = sharedCharts(await entries[edition].load())
      for (const bar of highlights.flatMap((h) => [h.lead, h.follow])) {
        if (!bar) continue
        const chart = charts.find((c) => c.id === bar.chart)
        expect(chart?.kind).toBe('question')
        if (chart?.kind === 'question') expect(chart.q.options.map((o) => o.code)).toContain(bar.option)
      }
    })
  }
})
