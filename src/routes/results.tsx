import { createFileRoute } from '@tanstack/react-router'
import { Heading, Text } from 'daleui'
import { EditionList } from '@/components/EditionList'
import { SiteFooter } from '@/components/SiteFooter'
import { SiteHeader } from '@/components/SiteHeader'
import { RESULTS_IMAGE, heroFrame, heroImage } from '@/lib/brand'

// 결과 아카이브: 지난 회차까지 모든 회차를 한곳에서 찾는다.
export const Route = createFileRoute('/results')({
  head: () => ({ meta: [{ title: '결과 | 달레 스터디 개발자 설문조사' }] }),
  component: Archive,
})

function Archive() {
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--colors-app-bg)', color: 'var(--colors-fg-neutral)' }}>
      <SiteHeader />
      <main style={{ flex: 1, width: '100%', maxWidth: 960, margin: '0 auto', padding: '72px 24px 96px', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', gap: 'var(--spacing-32)' }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--spacing-32) var(--spacing-40)', alignItems: 'center' }}>
          <div style={{ flex: '1 1 320px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 'var(--spacing-12)' }}>
            <Heading level={1}>결과</Heading>
            <Text size="lg">회차마다 같은 질문을 하고 결과를 모두 공개해요. 지난 회차도 여기서 볼 수 있어요.</Text>
          </div>
          {/* 첫 화면에서 가장 큰 그림이라 먼저 받는다(LCP) */}
          <figure style={{ ...heroFrame, flex: '1 1 420px', minWidth: 0 }}>
            <img src={RESULTS_IMAGE} alt="" width={1200} height={630} fetchPriority="high" style={heroImage} />
          </figure>
        </div>
        <EditionList />
      </main>
      <SiteFooter />
    </div>
  )
}
