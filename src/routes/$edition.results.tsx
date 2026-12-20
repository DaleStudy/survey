import { Link, createFileRoute, notFound } from '@tanstack/react-router'
import { Heading, Icon, Tag, Text } from 'daleui'
import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { findEdition, shortTitle } from '@/editions'
import { RESULTS_IMAGE, ctaLink, eyebrow, gradientText, heroFrame, heroImage, heroTitle } from '@/lib/brand'
import { SITE_URL, ogImage } from '@/lib/og'
import { koDate } from '@/lib/date'
import { keepTogether } from '@/lib/text'
import { SiteFooter } from '@/components/SiteFooter'
import { SiteHeader } from '@/components/SiteHeader'
import { MyPosition } from '@/components/MyPosition'
import { BigPercent, ComparisonResult, QuestionResult } from '@/components/ResultCards'
import { UpcomingResults } from '@/components/UpcomingResults'
import { sectionIcon } from '@/questions/sectionIcons'
import { publishedResult } from '@/results'
import { type Breakdown, type QuestionStat, type ResultSet, shownBreakdowns } from '@/results/aggregate'
import { comparisonViews } from '@/results/comparisons'
import { HIGHLIGHTS, type Highlight, type OptionRef, headlineOf } from '@/results/highlights'
import { availableMetrics } from '@/results/position'
import { LEADS } from '@/results/summaries'

// 화면은 집계(src/results/<회차>.json)만 읽는다. 원본 응답은 여기로 오지 않는다.
// 집계가 아직 없으면 공개일과 분석 방법을 알리는 예고 화면을 보여 준다.
export const Route = createFileRoute('/$edition/results')({
  validateSearch: (search: Record<string, unknown>): { by?: string } => (typeof search.by === 'string' ? { by: search.by } : {}),
  loader: async ({ params }) => {
    const edition = findEdition(params.edition)
    if (!edition) throw notFound()
    const entry = publishedResult(params.edition)
    if (entry) return { kind: 'result' as const, title: shortTitle(edition), result: await entry.load() }
    if (!edition.survey || !edition.resultsAt) throw notFound()
    return { kind: 'upcoming' as const, title: shortTitle(edition), edition: { ...edition, resultsAt: edition.resultsAt } }
  },
  head: ({ loaderData, params }) => {
    if (!loaderData) return { meta: [{ title: '결과' }] }
    const title = `${loaderData.title} 결과`
    const description = loaderData.kind === 'result' ? describe(loaderData.result) : `${koDate(loaderData.edition.resultsAt)}에 공개해요. 한국 개발자의 일과 커리어를 물은 답을 누구나 볼 수 있어요.`
    return {
      meta: [
        { title },
        { name: 'description', content: description },
        { property: 'og:title', content: title },
        { property: 'og:description', content: description },
        { property: 'og:url', content: `${SITE_URL}/${params.edition}/results` },
        { property: 'og:type', content: 'website' },
        { property: 'og:locale', content: 'ko_KR' },
        { property: 'og:site_name', content: '달레 스터디 개발자 설문조사' },
        ...ogImage(RESULTS_IMAGE, '개발자들이 벽에 붙은 차트를 공개하며 함께 기뻐하는 그림'),
      ],
    }
  },
  component: ResultsPage,
})

// 공유 미리보기와 검색 결과에 나오는 설명. 첫 화면의 제목과 같은 문장으로 시작한다.
function describe(result: ResultSet): string {
  const headline = headlineOf(result)
  const lead = headline ? `${headline.who} 10명 중 ${headline.outOfTen}명만 ${headline.text}. ` : ''
  return `${lead}한국 개발자 ${result.total.toLocaleString()}명의 연봉, 커리어 고민, AI 활용을 차트로 보고 나와 비교해 보세요.`
}

function ResultsPage() {
  const data = Route.useLoaderData()
  return data.kind === 'result' ? <Results title={data.title} result={data.result} /> : <UpcomingResults edition={data.edition} />
}


// 옆으로 넘기는 한 줄(.r-strip). 주제 탭과 나눠 보기가 함께 쓴다.
function useStrip(active?: string) {
  // 옆으로 넘기는 좁은 화면에서 고른 것이 가려지지 않게 거기까지 넘겨 둔다. 페이지는 움직이지 않는다.
  // 흐린 가장자리(--fade-size, RESULTS_CSS)에 걸리지 않게 그만큼 띄운다.
  const strip = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = strip.current
    const on = el?.querySelector<HTMLElement>('[aria-current]')
    if (el && on) el.scrollLeft += on.getBoundingClientRect().left - el.getBoundingClientRect().left - FADE_PX
  }, [active])
  // 스크롤 기반 애니메이션이 없는 브라우저에서는 양 끝 항목이 다 보이는지 지켜보고 흐림을 켠다
  useEffect(() => {
    const el = strip.current
    const [first, last] = [el?.firstElementChild, el?.lastElementChild]
    if (!el || !first || !last || CSS.supports('animation-timeline', 'scroll()')) return
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { target, intersectionRatio } of entries) el.classList.toggle(target === first ? 'more-start' : 'more-end', intersectionRatio < 1)
      },
      // rootMargin: 소수점 너비 때문에 끝 항목이 1px 모자라 보이지 않는 것으로 잡히지 않게 한다
      { root: el, threshold: 1, rootMargin: '1px' },
    )
    observer.observe(first)
    observer.observe(last)
    return () => observer.disconnect()
  }, [])
  return strip
}

// 집단별 보기 선택. 주소(?by=)에 남겨 그 상태 그대로 공유할 수 있게 한다.
function BreakdownPicker({ breakdowns, active }: { breakdowns: Breakdown[]; active?: string }) {
  const options = [{ id: undefined, label: '전체' }, ...breakdowns.map((b) => ({ id: b.id, label: b.label }))]
  const strip = useStrip(active)
  return (
    <nav aria-label="집단별로 보기" style={{ display: 'flex', gap: 'var(--spacing-12)', alignItems: 'center', minWidth: 0, maxWidth: '100%' }}>
      <Text size="sm" weight="bold" className="r-by-label">
        나눠 보기
      </Text>
      {/* 기준이 많아서 좁은 화면에서는 줄을 바꾸지 않고 옆으로 넘긴다. 줄을 바꾸면 위에 붙는 막대가 화면을 너무 많이 가린다.
          스크롤 막대는 숨기고, 더 있는 쪽 가장자리를 흐리게 해서 넘길 수 있다는 것을 보인다(.r-strip). 흐림이 회색 바탕까지 지우지 않게 바탕은 바깥에 둔다. */}
      <div style={{ display: 'flex', minWidth: 0, padding: 'var(--spacing-4)', borderRadius: 12, background: 'var(--colors-bg-neutral-hover)', boxSizing: 'border-box' }}>
        <div ref={strip} className="r-strip">
          {options.map((o) => {
            const on = o.id === active
            return (
              <Link
                key={o.label}
                from="/$edition/results"
                // 라우터는 search 를 포함 관계로 비교해서 {} 이면 어느 기준에서나 활성이 된다.
                // "전체"는 by 를 undefined 로 적고 explicitUndefined 로 by 가 없을 때만 활성이 되게 한다. 활성 링크에는 라우터가 aria-current="page" 를 단다.
                search={{ by: o.id }}
                activeOptions={{ explicitUndefined: true }}
                replace
                resetScroll={false}
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  minHeight: 36,
                  padding: '0 var(--spacing-16)',
                  borderRadius: 'var(--radii-md)',
                  background: on ? 'var(--colors-app-bg)' : 'transparent',
                  boxShadow: on ? '0 1px 2px rgb(0 0 0 / 0.12)' : undefined,
                  color: on ? 'var(--colors-fg-brand)' : 'inherit',
                  textDecoration: 'none',
                  fontSize: 14,
                  fontWeight: on ? 700 : 500,
                  whiteSpace: 'nowrap',
                  flexShrink: 0,
                }}
              >
                {o.label}
              </Link>
            )
          })}
        </div>
      </div>
    </nav>
  )
}

// 목차에서 지금 보고 있는 주제. 화면 위쪽에 걸친 섹션을 고른다.
function useActiveSection(ids: string[]) {
  const [active, setActive] = useState(ids[0])
  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const top = entries.filter((e) => e.isIntersecting).sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)[0]
        if (top) setActive(top.target.id)
      },
      { rootMargin: '-120px 0px -60% 0px' },
    )
    for (const id of ids) {
      const el = document.getElementById(id)
      if (el) observer.observe(el)
    }
    return () => observer.disconnect()
  }, [ids.join()])
  return active
}

// 나눠 보기 줄 양 끝의 흐림 너비
const FADE_PX = 32

// 목차는 넓은 화면에서 왼쪽에 두고(.r-toc), 좁으면 위에 붙어 옆으로 넘기는 탭 줄로 바꾼다(.r-tabs).
// 탭처럼 보여도 주제를 숨기지 않고 그 자리로 옮겨 간다. 숨기면 공유 링크가 가리키는 차트를 찾을 수 없다.
// 나눠 보기(.r-by)는 주제별 차트에만 쓰이므로 그 묶음(.r-topics) 안에서만 위에 붙는다.
const RESULTS_CSS = `
.r-toc { flex: 1 1 200px; max-width: 240px; position: sticky; top: 24px; display: flex; flex-direction: column; gap: 2px; }
.r-toc-link { display: flex; justify-content: space-between; align-items: center; min-height: 40px; padding: 0 12px; border-radius: var(--radii-md); color: inherit; text-decoration: none; }
.r-toc-link:hover { background: var(--colors-bg-neutral-hover); }
.r-toc-link[aria-current='true'] { background: var(--colors-bg-brand-hover); color: var(--colors-fg-brand); font-weight: 700; }
.r-toc-no { margin-right: 8px; font-size: 0.8125rem; font-weight: 700; color: var(--colors-fg-brand); font-variant-numeric: tabular-nums; }
.r-toc-count { font-size: 0.8125rem; font-weight: 500; color: var(--colors-fg-neutral-placeholder); }
.r-toc-rule { margin: 8px 12px; border-top: 1px solid var(--colors-bg-neutral-hover); }
.r-tabs { display: none; position: sticky; top: 0; z-index: 2; padding: 0 12px; border-block: 1px solid var(--colors-bg-neutral-hover); background: var(--colors-app-bg); }
.r-tab { display: inline-flex; flex: none; align-items: center; min-height: 48px; padding: 0 12px; box-sizing: border-box; border-block: 2px solid transparent; color: inherit; font-size: 0.9375rem; text-decoration: none; white-space: nowrap; }
.r-tab[aria-current='true'] { border-bottom-color: var(--colors-bg-solid-brand); color: var(--colors-fg-brand); font-weight: 700; }
.r-tab:focus-visible { outline: 2px solid var(--colors-border-brand-focus); outline-offset: -2px; }
.r-topics { display: flex; flex-direction: column; gap: 40px; }
.r-topics > section + section { margin-top: 16px; }
.r-by { position: sticky; top: 0; z-index: 1; display: flex; gap: var(--spacing-12); align-items: center; justify-content: space-between; padding: var(--spacing-12) 0; border-bottom: 1px solid var(--colors-bg-neutral-hover); background: var(--colors-app-bg); }
.r-by-label { flex: none; }
.r-cards { display: grid; grid-template-columns: repeat(auto-fit, minmax(min(100%, 320px), 1fr)); gap: var(--spacing-16); }
.r-highlight { display: flex; flex-direction: column; gap: var(--spacing-12); padding: 24px; border: 1px solid var(--colors-bg-neutral-hover); border-radius: var(--radii-lg); }
.r-body { border-top: 1px solid var(--colors-bg-neutral-hover); }
/* 목차로 옮겨 갔을 때 위에 붙는 줄에 제목이 가리지 않게 한다. 주제 묶음에서는 나눠 보기까지 붙어 있다. */
.r-anchor { scroll-margin-top: 24px; }
.r-topics .r-anchor { scroll-margin-top: 96px; }
/* 목차 링크로 옮겨 간 섹션은 키보드 초점을 받지만(tabIndex -1), 마우스로 누른 경우에는 테두리를 그리지 않는다 */
.r-anchor:focus:not(:focus-visible) { outline: none; }
/* 태블릿을 가로로 둔 폭(1024px)까지는 사이드바를 두면 본문이 좁아져서 탭을 쓴다 */
@media (max-width: 1024px) {
  .r-toc { display: none; }
  .r-tabs { display: block; }
  .r-body { border-top: 0; }
  .r-anchor { scroll-margin-top: 73px; }
  .r-topics .r-anchor { scroll-margin-top: 126px; }
  .r-by { top: 50px; margin: 0 -24px; padding: var(--spacing-8) 24px; }
}
/* 휴대폰에서는 기준 네 개가 한 줄에 다 보이게 앞의 글자를 뺀다. 화면 낭독기에는 nav 이름이 남는다 */
@media (max-width: 480px) { .r-by-label { display: none; } }
@property --fade-start { syntax: "<length>"; inherits: false; initial-value: 0px; }
@property --fade-end { syntax: "<length>"; inherits: false; initial-value: 0px; }
.r-strip {
  --fade-size: ${FADE_PX}px;
  display: flex; gap: var(--spacing-4); min-width: 0; overflow-x: auto; scrollbar-width: none;
  scroll-padding-inline: var(--fade-size);
  mask:
    linear-gradient(black, black) no-clip subtract,
    linear-gradient(to right, black, transparent) 0 0 / var(--fade-start) 100% no-repeat no-clip,
    linear-gradient(to right, transparent, black) 100% 0 / var(--fade-end) 100% no-repeat no-clip;
  animation: r-fade-start linear both, r-fade-end linear both;
  animation-timeline: scroll(self inline);
  animation-range: 0 var(--fade-size), calc(100% - var(--fade-size)) 100%;
}
.r-strip.more-start { --fade-start: var(--fade-size); }
.r-strip.more-end { --fade-end: var(--fade-size); }
@keyframes r-fade-start { to { --fade-start: var(--fade-size); } }
@keyframes r-fade-end { from { --fade-end: var(--fade-size); } }
/* 강제 색상 모드는 배경과 그림자를 지워서 고른 기준이 보이지 않는다. 테두리로 남긴다. */
@media (forced-colors: active) { .r-strip a[aria-current] { outline: 2px solid CanvasText; outline-offset: -2px; } }
`

type TocItem = { id: string; label: string; no?: string; count?: number }

// 왼쪽 목차의 링크. 묶음 사이에는 줄을 긋는다.
function TocLinks({ items, active }: { items: TocItem[][]; active: string }) {
  return items
    .filter((group) => group.length > 0)
    .map((group, i) => (
      <Fragment key={group[0].id}>
        {i > 0 && <span aria-hidden="true" className="r-toc-rule" />}
        {group.map((t) => (
          <a key={t.id} href={`#${t.id}`} className="r-toc-link" aria-current={active === t.id ? 'true' : undefined}>
            <span>
              {t.no && <span className="r-toc-no">{t.no}</span>}
              {t.label}
            </span>
            {t.count !== undefined && <span className="r-toc-count">{t.count}</span>}
          </a>
        ))}
      </Fragment>
    ))
}

// 좁은 화면의 목차. 지금 보는 주제가 보이도록 줄이 따라 움직인다.
function TocTabs({ items, active }: { items: TocItem[][]; active: string }) {
  const strip = useStrip(active)
  return (
    <nav aria-label="목차" className="r-tabs">
      <div ref={strip} className="r-strip">
        {items.flat().map((t) => (
          <a key={t.id} href={`#${t.id}`} className="r-tab" aria-current={active === t.id ? 'true' : undefined}>
            {t.label}
          </a>
        ))}
      </div>
    </nav>
  )
}

function Results({ title, result }: { title: string; result: ResultSet }) {
  const { by } = Route.useSearch()
  const breakdowns = useMemo(() => shownBreakdowns(result), [result])
  const breakdown = breakdowns.find((b) => b.id === by)
  // 자유 의견은 차트가 없고 설문을 만든 쪽이 다음 회차에 쓰는 것이라 결과 화면에 두지 않는다. 그것만 있는 주제(마무리)도 빠진다.
  const questions = result.questions.filter((q) => q.type !== 'long')
  const sections = [...new Map(questions.map((q) => [q.sectionId, q.section]))]
  const comparisons = useMemo(() => comparisonViews(result), [result])
  const highlights = HIGHLIGHTS[result.edition] ?? []
  const headline = headlineOf(result)
  const edition = findEdition(result.edition)
  const fieldwork =
    edition?.opensAt && edition.closesAt && edition.recruitedVia
      ? `${koDate(edition.opensAt, true)}부터 ${koDate(edition.closesAt)}까지 ${edition.recruitedVia}에 공유해 모집했어요.`
      : undefined
  // 비교할 수 있는 항목이 없으면(문항을 숨겼거나 답한 사람이 적으면) 나와 비교하기를 두지 않는다
  const canCompare = availableMetrics(result).length > 0
  const toc: TocItem[][] = [
    [...(highlights.length ? [{ id: 'highlights', label: '핵심 인사이트' }] : []), ...(canCompare ? [{ id: 'me', label: '나와 비교하기' }] : [])],
    [
      ...sections.map(([id, label], i) => ({ id, label, no: String(i + 1).padStart(2, '0'), count: questions.filter((q) => q.sectionId === id).length })),
      ...(comparisons.length ? [{ id: 'compare', label: '문항 비교', count: comparisons.length }] : []),
    ],
    [{ id: 'method', label: '어떻게 조사했나요' }],
  ]
  const active = useActiveSection(toc.flat().map((t) => t.id))
  const wrap: React.CSSProperties = { maxWidth: 1120, margin: '0 auto', padding: '0 24px', boxSizing: 'border-box' }

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: 'var(--colors-app-bg)', color: 'var(--colors-fg-neutral)' }}>
      <style>{RESULTS_CSS}</style>
      {result.sample && (
        <div
          role="note"
          style={{
            padding: 'var(--spacing-12) var(--spacing-24)',
            background: 'var(--colors-bg-solid-warning)',
            color: 'var(--colors-fg-solid-warning)',
            textAlign: 'center',
            fontWeight: 600,
          }}
        >
          예시 데이터예요. 결과 화면을 시험하려고 만든 가짜 응답으로, 실제 설문 결과가 아니에요.
        </div>
      )}
      <SiteHeader />
      <main style={{ flex: 1 }}>
        <section style={{ ...wrap, paddingTop: 56, paddingBottom: 40, display: 'flex', flexDirection: 'column', gap: 'var(--spacing-20)', alignItems: 'flex-start' }}>
          <Link to="/results" style={{ display: 'inline-flex', gap: 'var(--spacing-4)', alignItems: 'center', minHeight: 32, color: 'inherit', fontWeight: 500, textDecoration: 'none' }}>
            <Icon name="chevronLeft" size="sm" /> 모든 회차 결과
          </Link>
          {/* 넓은 화면은 제목 옆에 그림을 두고, 좁으면 그림이 버튼 아래로 내려간다 */}
          <div style={{ width: '100%', display: 'flex', flexWrap: 'wrap', gap: 'var(--spacing-32) var(--spacing-40)', alignItems: 'center' }}>
            <div style={{ flex: '1 1 420px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 'var(--spacing-20)', alignItems: 'flex-start' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-12)' }}>
                <p style={eyebrow}>{title} 결과</p>
                <Heading level={1} wordBreak="cjk" style={heroTitle}>
                  {headline ? (
                    <>
                      {headline.who} 10명 중 <span style={gradientText}>{headline.outOfTen}명만</span>
                      <br />
                      {headline.text}
                    </>
                  ) : (
                    `한국 개발자 ${result.total.toLocaleString()}명이 답한 ${result.edition.slice(0, 4)}년`
                  )}
                </Heading>
                <Text size="lg" style={{ maxWidth: 520, lineHeight: 1.7 }}>
                  {headline && `${headline.context} `}한국 개발자 {result.total.toLocaleString()}명에게 물은 {questions.length}문항의 답을 주제 {sections.length}가지로 정리했어요.
                </Text>
              </div>
              {(highlights.length > 0 || canCompare) && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--spacing-12)' }}>
                  {highlights.length > 0 && (
                    <a href="#highlights" style={{ ...ctaLink, minHeight: 48, padding: '0 20px', fontSize: '1rem' }}>
                      핵심 인사이트부터 보기
                    </a>
                  )}
                  {canCompare && (
                    <a href="#me" style={secondaryLink}>
                      나와 비교하기
                    </a>
                  )}
                </div>
              )}
            </div>
            {headline ? (
              <People colored={headline.outOfTen}>
                {headline.who} {headline.answered.toLocaleString()}명 중 {headline.count.toLocaleString()}명이 {headline.answer} 답했어요.
              </People>
            ) : (
              // 첫 화면에서 가장 큰 그림이라 먼저 받는다(LCP)
              <figure style={{ ...heroFrame, flex: '1 1 420px', minWidth: 0 }}>
                <img src={RESULTS_IMAGE} alt="" width={1200} height={630} fetchPriority="high" style={heroImage} />
              </figure>
            )}
          </div>
        </section>

        <TocTabs items={toc} active={active} />

        <div className="r-body">
          <div style={{ ...wrap, paddingTop: 48, paddingBottom: 96, display: 'flex', flexWrap: 'wrap', gap: 48, alignItems: 'flex-start' }}>
            <nav aria-label="목차" className="r-toc">
              <Text size="sm" weight="bold" muted style={{ padding: '0 12px 8px' }}>
                목차
              </Text>
              <TocLinks items={toc} active={active} />
            </nav>

            <div style={{ flex: '999 1 560px', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 56 }}>
              {highlights.length > 0 && <Highlights highlights={highlights} result={result} />}
              {canCompare && (
                <section id="me" aria-labelledby="me-title" tabIndex={-1} className="r-anchor" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-20)' }}>
                  <SectionTitle id="me-title" icon="user">
                    나와 비교하기
                  </SectionTitle>
                  <div style={{ padding: 'clamp(16px, 4vw, 28px)', borderRadius: 'var(--radii-lg)', background: 'var(--colors-bg-brand)', border: '1px solid var(--colors-bg-brand-active)' }}>
                    <MyPosition result={result} />
                  </div>
                </section>
              )}
              <div className="r-topics">
                <div className="r-by">
                  <BreakdownPicker breakdowns={breakdowns} active={breakdown?.id} />
                  {result.sample && <Tag tone="warning">예시 데이터</Tag>}
                </div>
                {breakdown?.note && (
                  <div role="note" style={{ display: 'flex', gap: 'var(--spacing-8)', alignItems: 'center', padding: '12px 16px', borderRadius: 'var(--radii-md)', background: 'var(--colors-bg-neutral-hover)' }}>
                    <Icon name="info" size="sm" />
                    <Text size="sm">{breakdown.note}</Text>
                  </div>
                )}
                {sections.map(([sectionId, section]) => (
                  <section key={sectionId} id={sectionId} aria-labelledby={`${sectionId}-title`} tabIndex={-1} className="r-anchor" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-20)' }}>
                    <SectionTitle id={`${sectionId}-title`} icon={sectionIcon(sectionId)}>
                      {section}
                    </SectionTitle>
                    <TopicCards questions={questions.filter((q) => q.sectionId === sectionId)} lead={LEADS[result.edition]?.[sectionId]} breakdown={breakdown} edition={result.edition} total={result.total} />
                  </section>
                ))}
              </div>

              {comparisons.length > 0 && (
                <section id="compare" aria-labelledby="compare-title" tabIndex={-1} className="r-anchor" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-20)' }}>
                  <SectionTitle id="compare-title" icon="chartBar">
                    문항 비교
                  </SectionTitle>
                  {comparisons.map((view) => (
                    <ComparisonResult key={view.comparison.id} view={view} breakdown={breakdown} edition={result.edition} />
                  ))}
                </section>
              )}


              <section
                id="method"
                aria-labelledby="method-title"
                tabIndex={-1}
                className="r-anchor"
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 10,
                  padding: 28,
                  borderRadius: 'var(--radii-lg)',
                  background: 'var(--colors-bg-brand)',
                  border: '1px solid var(--colors-bg-brand-active)',
                }}
              >
                <Heading level={2} size={5} id="method-title">
                  어떻게 조사했나요
                </Heading>
                {/* 오차 범위는 무작위 표본을 전제로 한 값이라 스스로 참여한 설문에는 적지 않는다(AAPOR 공개 기준) */}
                <Text style={{ lineHeight: 1.75 }}>
                  온라인 익명 설문이에요. {fieldwork && `${fieldwork} `}
                  자발적으로 참여한 {result.total.toLocaleString()}명의 응답을 집계했어요. 결과는 응답자들의 경험을 보여 주며, 한국 개발자 전체를 대표하지는 않아요.
                  이름, 이메일, 로그인 정보는 수집하지 않았고 만 14세 이상만 참여했어요. 응답자가 적은 집단은 누군지 짐작할 수 없게 나눠 보기에서 숨겼어요.
                </Text>
              </section>
            </div>
          </div>
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}


// 머리에서 주 버튼(ctaLink) 옆에 두는 보조 링크
const secondaryLink: React.CSSProperties = {
  display: 'inline-flex',
  alignItems: 'center',
  minHeight: 48,
  padding: '0 20px',
  borderRadius: 'var(--radii-md)',
  border: '1px solid var(--colors-border-neutral-active)',
  color: 'var(--colors-fg-neutral)',
  fontWeight: 600,
  textDecoration: 'none',
}

const optionOf = (result: ResultSet, ref: OptionRef) => result.questions.find((q) => q.id === ref.question)!.options.find((o) => o.code === ref.option)!

// 제목의 "10명 중 몇 명"을 사람 10명으로 보여 준다. 실제 인원은 아래에 글로 적는다.
function People({ colored, children }: { colored: number; children: React.ReactNode }) {
  return (
    <figure style={{ ...heroFrame, flex: '1 1 420px', minWidth: 0, padding: 'clamp(20px, 3vw, 32px)', display: 'flex', flexDirection: 'column', gap: 'var(--spacing-20)', alignItems: 'center' }}>
      <div aria-hidden="true" style={{ width: '100%', maxWidth: 280, display: 'grid', gridTemplateColumns: 'repeat(5, minmax(0, 1fr))', gap: '16px 20px' }}>
        {Array.from({ length: 10 }, (_, i) => (
          <svg key={i} viewBox="0 0 24 56" style={{ display: 'block', width: '100%', fill: i < colored ? 'var(--colors-bg-solid-brand)' : 'var(--colors-bg-neutral-active)' }}>
            <circle cx="12" cy="7" r="6.5" />
            <path d="M9 16h6a8 8 0 0 1 8 8v11a2.5 2.5 0 0 1-5 0v18a3 3 0 0 1-5.5 1.6h-1A3 3 0 0 1 6 53V35a2.5 2.5 0 0 1-5 0V24a8 8 0 0 1 8-8z" />
          </svg>
        ))}
      </div>
      <figcaption style={{ textAlign: 'center' }}>
        <Text style={{ textWrap: 'balance', wordBreak: 'keep-all' }}>{children}</Text>
      </figcaption>
    </figure>
  )
}

// 주제의 대표 문항을 크게 먼저 두고 나머지는 두 줄로 놓는다. 문항이 모두 같은 크기면 긴 페이지에서 어디를 볼지 알기 어렵다.
// 접지는 않는다. 접으면 공유 링크와 페이지 안 찾기로 닿을 수 없고 덜 읽힌다.
function TopicCards({ questions, lead, breakdown, edition, total }: { questions: QuestionStat[]; lead?: { question: string; figure: string }; breakdown?: Breakdown; edition: string; total: number }) {
  const first = questions.find((q) => q.id === lead?.question)
  const rest = questions.filter((q) => q !== first)
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-16)' }}>
      {first && <QuestionResult q={first} breakdown={breakdown} edition={edition} figure={lead?.figure} total={total} />}
      {rest.map((q) => (
        <QuestionResult key={q.id} q={q} breakdown={breakdown} edition={edition} total={total} />
      ))}
    </div>
  )
}

function SectionTitle({ id, icon, children }: { id: string; icon: React.ComponentProps<typeof Icon>['name']; children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', gap: 'var(--spacing-12)', alignItems: 'center' }}>
      <span
        style={{
          display: 'inline-flex',
          width: 40,
          height: 40,
          alignItems: 'center',
          justifyContent: 'center',
          borderRadius: 10,
          background: 'var(--colors-bg-brand-hover)',
        }}
      >
        <Icon name={icon} size="sm" tone="brand" />
      </span>
      <Heading level={2} size={3} id={id}>
        {children}
      </Heading>
    </div>
  )
}

// 인사이트마다 근거가 되는 비율 하나를 크게 적는다. 원래 차트로 가는 링크는 두지 않는다. 더 볼 것이 적은데 긴 페이지 아래로 옮겨 가 읽던 흐름이 끊긴다.
function Highlights({ highlights, result }: { highlights: Highlight[]; result: ResultSet }) {
  return (
    <section id="highlights" aria-labelledby="highlights-title" tabIndex={-1} className="r-anchor" style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-20)' }}>
      <SectionTitle id="highlights-title" icon="sparkles">
        핵심 인사이트
      </SectionTitle>
      <ol className="r-cards" style={{ margin: 0, padding: 0, listStyle: 'none' }}>
        {highlights.map((h) => (
          <li key={h.title} className="r-highlight">
            <BigPercent>{`${Math.round(optionOf(result, h.figure).share * 100)}%`}</BigPercent>
            <div style={{ minWidth: 0, display: 'flex', flexDirection: 'column', gap: 'var(--spacing-8)' }}>
              <Heading level={3} size={5} wordBreak="cjk" style={{ fontSize: '1.1875rem', lineHeight: 1.45, fontWeight: 700, textWrap: 'balance' }}>
                {h.title}
              </Heading>
              <Text style={{ lineHeight: 1.7, textWrap: 'pretty' }}>{keepTogether(h.text)}</Text>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}
