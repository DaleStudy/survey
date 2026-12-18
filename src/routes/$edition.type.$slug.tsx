import { Link, createFileRoute, notFound } from '@tanstack/react-router'
import { Heading, Icon, Text } from 'daleui'
import { CopyStatus } from '@/components/CopyStatus'
import { DevTypeCard } from '@/components/DevTypeCard'
import { ctaLink } from '@/lib/brand'
import { DevTypeList } from '@/components/DevTypeGrid'
import { SiteFooter } from '@/components/SiteFooter'
import { SiteHeader } from '@/components/SiteHeader'
import { findEdition, isClosed } from '@/editions'
import { koDate } from '@/lib/date'
import { publishedResult } from '@/results'
import { useShare } from '@/lib/useShare'
import { findDevType } from '@/lib/devType'
import { SITE_URL, ogImage } from '@/lib/og'

// 공유 링크로 들어오는 페이지. 유형만 보여 주고, 설문은 회차 페이지에서 시작하게 한다.
export const Route = createFileRoute('/$edition/type/$slug')({
  loader: ({ params }) => {
    const edition = findEdition(params.edition)
    const type = edition?.devTypes ? findDevType(params.slug) : undefined
    if (!edition || !type) throw notFound()
    return { ...type, edition: edition.id, editionTitle: edition.title }
  },
  head: ({ loaderData }) => {
    if (!loaderData) return {}
    const title = `나는 '${loaderData.name}' 개발자 | ${loaderData.editionTitle}`
    return {
      meta: [
        { title },
        { name: 'description', content: loaderData.description },
        { property: 'og:title', content: title },
        { property: 'og:description', content: `${loaderData.description} 10분이면 나의 유형도 알 수 있어요.` },
        { property: 'og:url', content: `${SITE_URL}/${loaderData.edition}/type/${loaderData.slug}` },
        { property: 'og:type', content: 'website' },
        { property: 'og:locale', content: 'ko_KR' },
        { property: 'og:site_name', content: '달레 스터디 개발자 설문조사' },
        ...ogImage(`/og/${loaderData.edition}/${loaderData.slug}.jpg`, `${loaderData.editionTitle} 개발자 유형: ${loaderData.name}`),
      ],
    }
  },
  component: TypePage,
})

function TypePage() {
  const type = Route.useLoaderData()
  const edition = findEdition(type.edition)
  const open = edition?.survey && !isClosed(edition)
  const result = publishedResult(type.edition)
  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--colors-app-bg)', color: 'var(--colors-fg-neutral)' }}>
      <SiteHeader />
      <main style={{ flex: 1 }}>
        <div style={{ maxWidth: 680, margin: '0 auto', padding: '48px 24px 64px', display: 'flex', flexDirection: 'column', gap: 28 }}>
          <Text size="lg" style={{ textAlign: 'center' }}>
            {type.editionTitle}에 답한 친구의 개발자 유형이에요
          </Text>
          <DevTypeCard type={type} label={type.basis} />
          <ShareLinks type={type} />
          <section
            aria-labelledby="next"
            style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-12)', alignItems: 'center', padding: 28, borderRadius: 'var(--radii-lg)', background: 'var(--colors-bg-neutral-hover)', textAlign: 'center' }}
          >
            <Heading level={2} size={5} id="next">
              {open ? '나는 어떤 유형일까요?' : '설문은 마감됐어요'}
            </Heading>
            <Text style={{ lineHeight: 1.6 }}>
              {open
                ? '한국 개발자의 일과 커리어를 묻는 설문조사예요. 10분이면 나의 유형도 알 수 있어요.'
                : result
                  ? `${result.total.toLocaleString()}명이 답한 결과에서 다른 개발자들은 어떻게 일하는지 볼 수 있어요.`
                  : edition?.resultsAt
                    ? `${koDate(edition.resultsAt)}에 결과를 누구나 볼 수 있게 공개해요.`
                    : '결과를 정리하는 대로 누구나 볼 수 있게 공개해요.'}
            </Text>
            {open ? (
              <Link to="/$edition" params={{ edition: type.edition }} style={ctaLink}>
                나도 해 보기
              </Link>
            ) : (
              <Link to="/$edition/results" params={{ edition: type.edition }} style={ctaLink}>
                {result ? `${type.edition} 결과 보기` : '결과 안내 보기'}
              </Link>
            )}
          </section>
        </div>
        <section aria-labelledby="types" style={{ borderTop: '1px solid var(--colors-bg-neutral-hover)' }}>
          <div style={{ maxWidth: 1120, margin: '0 auto', padding: '56px 24px 72px', boxSizing: 'border-box', display: 'flex', flexDirection: 'column', gap: 'var(--spacing-24)' }}>
            <Heading level={2} size={4} id="types">
              여섯 가지 유형
            </Heading>
            <DevTypeList current={type.slug} />
          </div>
        </section>
      </main>
      <SiteFooter />
    </div>
  )
}

// 친구의 유형을 다시 나누는 링크. 링크에는 유형 이름만 들어간다.
function ShareLinks({ type }: { type: { slug: string; name: string; edition: string } }) {
  const url = `${SITE_URL}/${type.edition}/type/${type.slug}`
  const title = `'${type.name}' 개발자`
  const { status, copy } = useShare(url, title)
  const q = encodeURIComponent
  const targets = [
    { name: 'Threads', href: `https://www.threads.net/intent/post?text=${q(`${title}\n${url}`)}` },
    { name: 'XTwitter', label: 'X', href: `https://x.com/intent/post?text=${q(title)}&url=${q(url)}` },
    { name: 'LinkedIn', href: `https://www.linkedin.com/sharing/share-offsite/?url=${q(url)}` },
  ] as const
  return (
    <section aria-labelledby="share" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-12)', alignItems: 'center' }}>
      <h2 id="share" style={{ margin: 0, fontSize: '0.875rem', fontWeight: 600 }}>
        이 유형 나누기
      </h2>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--spacing-8)', justifyContent: 'center' }}>
        <button type="button" onClick={copy} style={outline}>
          <Icon name={status === 'copied' ? 'check' : 'link'} size="sm" />
          {status === 'copied' ? '복사했어요' : '링크 복사'}
        </button>
        {targets.map((t) => (
          <a key={t.name} href={t.href} target="_blank" rel="noopener noreferrer" aria-label={`${'label' in t ? t.label : t.name}에 공유`} style={outline}>
            <Icon name={t.name} size="sm" />
            {'label' in t ? t.label : t.name}
          </a>
        ))}
      </div>
      <CopyStatus status={status} copied="링크를 복사했어요." />
    </section>
  )
}

const outline: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 'var(--spacing-8)',
  minHeight: 44,
  padding: '0 var(--spacing-16)',
  border: '1px solid var(--colors-border-neutral-active)',
  borderRadius: 'var(--radii-md)',
  background: 'var(--colors-app-bg)',
  color: 'var(--colors-fg-neutral)',
  font: 'inherit',
  fontWeight: 500,
  textDecoration: 'none',
  cursor: 'pointer',
}
