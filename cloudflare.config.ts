import { bindings, defineConfig } from 'cf/config'

export default defineConfig((ctx) => ({
  accountId: '94480614a6df7731f1e4491bdac5c440',
  worker: {
    name: 'survey',
    compatibilityDate: '2026-09-01',
    compatibilityFlags: ['nodejs_compat'],
    entrypoint: '@tanstack/react-start/server-entry',
    observability: { enabled: true },
    // 운영 도메인이 미리보기도 받는다. 미리보기는 그 하위 도메인(pr-<번호>.survey.dalestudy.com)에 뜬다.
    domains: [{ hostname: 'survey.dalestudy.com', production: true, previews: true }],
    env: ctx.isPreview
      ? {
          TURNSTILE_HOSTNAMES: bindings.text('.survey.dalestudy.com'),
          // 미리보기끼리 함께 쓰는 D1 — 운영 응답을 건드리지 않게.
          DB: bindings.d1({ name: 'survey-preview', id: '28d5a9d6-3e57-48e5-bd91-3e17227f360f' }),
          TURNSTILE_SECRET: bindings.secret(),
        }
      : {
          // Turnstile 토큰을 받아 줄 프런트엔드 호스트. 로컬 개발은 .dev.vars 에서 localhost 로 덮는다.
          TURNSTILE_HOSTNAMES: bindings.text('survey.dalestudy.com'),
          DB: bindings.d1({ name: 'survey', id: '5b7f5ecb-24de-4b7e-b3b9-3c50f8265c42' }),
          TURNSTILE_SECRET: bindings.secret(),
        },
  },
}))
