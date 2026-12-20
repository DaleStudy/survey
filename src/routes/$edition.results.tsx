import { Link, createFileRoute, notFound } from '@tanstack/react-router'
import { Heading, Icon, Tag, Text } from 'daleui'
import { Fragment, useEffect, useMemo, useRef, useState } from 'react'
import { findEdition } from '@/editions'
import { ctaLink, eyebrow, heroImage } from '@/lib/brand'
import { ogImage } from '@/lib/og'
import { koDate } from '@/lib/date'
import { SiteFooter } from '@/components/SiteFooter'
import { SiteHeader } from '@/components/SiteHeader'
import { HighlightBar, HighlightChart } from '@/components/HighlightChart'
import { MyPosition } from '@/components/MyPosition'
import { ComparisonResult, QuestionResult } from '@/components/ResultCards'
import { UpcomingResults } from '@/components/UpcomingResults'
import { sectionIcon } from '@/questions/sectionIcons'
import { publishedResult } from '@/results'
import { type Breakdown, type ResultSet, shownBreakdowns } from '@/results/aggregate'
import { comparisonViews } from '@/results/comparisons'
import { HIGHLIGHTS, type Highlight } from '@/results/highlights'
import { availableMetrics } from '@/results/position'

// 결과 화면 머리의 일러스트이자 공유 미리보기 이미지(scripts/type-images.ts 의 results)
const RESULTS_IMAGE = '/types/results.jpg'

// 화면은 집계(src/results/<회차>.json)만 읽는다. 원본 응답은 여기로 오지 않는다.
// 집계가 아직 없으면 공개일과 분석 방법을 알리는 예고 화면을 보여 준다.
export const Route = createFileRoute('/$edition/results')({
  validateSearch: (search: Record<string, unknown>): { by?: string } => (typeof search.by === 'string' ? { by: search.by } : {}),
  loader: async ({ params }) => {
    const edition = findEdition(params.edition)
    if (!edition) throw notFound()
    const entry = publishedResult(params.edition)
    if (entry) return { kind: 'result' as const, title: edition.title, result: await entry.load() }
    if (!edition.survey || !edition.resultsAt) throw notFound()
    return { kind: 'upcoming' as const, title: edition.title, edition: { ...edition, resultsAt: edition.resultsAt } }
  },
  head: ({ loaderData }) => ({
    meta: loaderData
      ? [
          { title: `${loaderData.title} 결과` },
          { property: 'og:title', content: `${loaderData.title} 결과` },
          ...ogImage(RESULTS_IMAGE, '개발자들이 벽에 붙은 차트를 공개하며 함께 기뻐하는 그림'),
        ]
      : [{ title: '결과' }],
  }),
  component: ResultsPage,
})

function ResultsPage() {
  const data = Route.useLoaderData()
  return data.kind === 'result' ? <Results title={data.title} result={data.result} /> : <UpcomingResults edition={data.edition} />
}


// 집단별 보기 선택. 주소(?by=)에 남겨 그 상태 그대로 공유할 수 있게 한다.
function BreakdownPicker({ breakdowns, active }: { breakdowns: Breakdown[]; active?: string }) {
  const options = [{ id: undefined, label: '전체' }, ...breakdowns.map((b) => ({ id: b.id, label: b.label }))]
  // 옆으로 넘기는 좁은 화면에서 고른 기준이 가려지지 않게 그 버튼까지 넘겨 둔다. 페이지는 움직이지 않는다.
  // 흐린 가장자리(--fade-size, RESULTS_CSS)에 걸리지 않게 그만큼 띄운다.
  const strip = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const el = strip.current
    const on = el?.querySelector<HTMLElement>('[aria-current="page"]')
    if (el && on) el.scrollLeft += on.getBoundingClientRect().left - el.getBoundingClientRect().left - FADE_PX
  }, [active])
  // 스크롤 기반 애니메이션이 없는 브라우저에서는 양 끝 버튼이 다 보이는지 지켜보고 흐림을 켠다
  useEffect(() => {
    const el = strip.current
    const [first, last] = [el?.firstElementChild, el?.lastElementChild]
    if (!el || !first || !last || CSS.supports('animation-timeline', 'scroll()')) return
    const observer = new IntersectionObserver(
      (entries) => {
        for (const { target, intersectionRatio } of entries) el.classList.toggle(target === first ? 'more-start' : 'more-end', intersectionRatio < 1)
      },
      // rootMargin: 소수점 너비 때문에 끝 버튼이 1px 모자라 보이지 않는 것으로 잡히지 않게 한다
      { root: el, threshold: 1, rootMargin: '1px' },
    )
    observer.observe(first)
    observer.observe(last)
    return () => observer.disconnect()
  }, [])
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

// 목차는 넓은 화면에서 왼쪽에 둔다(.r-toc). 좁으면 위에 붙는 막대의 버튼으로 바꾸고, 누르면 화면 아래에서 올라온다(.r-sheet).
const RESULTS_CSS = `
.r-bar { display: flex; flex-wrap: wrap; gap: var(--spacing-12); align-items: center; justify-content: space-between; max-width: 1120px; margin: 0 auto; padding: var(--spacing-12) 24px; box-sizing: border-box; }
.r-toc { flex: 1 1 200px; max-width: 240px; position: sticky; top: 88px; display: flex; flex-direction: column; gap: 2px; }
.r-toc-link { display: flex; justify-content: space-between; align-items: center; min-height: 40px; padding: 0 12px; border-radius: var(--radii-md); color: inherit; text-decoration: none; }
.r-toc-link:hover { background: var(--colors-bg-neutral-hover); }
.r-toc-link[aria-current='true'] { background: var(--colors-bg-brand-hover); color: var(--colors-fg-brand); font-weight: 700; }
.r-toc-no { margin-right: 8px; font-size: 0.8125rem; font-weight: 700; color: var(--colors-fg-brand); font-variant-numeric: tabular-nums; }
.r-toc-count { font-size: 0.8125rem; font-weight: 500; color: var(--colors-fg-neutral-placeholder); }
.r-toc-rule { margin: 8px 12px; border-top: 1px solid var(--colors-bg-neutral-hover); }
/* 목차 링크로 옮겨 간 섹션은 키보드 초점을 받지만(tabIndex -1), 마우스로 누른 경우에는 테두리를 그리지 않는다 */
.r-anchor:focus:not(:focus-visible) { outline: none; }
.r-sheet { inset: auto 0 0; box-sizing: border-box; width: 100%; max-width: none; max-height: 80svh; margin: 0; padding: var(--spacing-20) var(--spacing-12) calc(var(--spacing-20) + env(safe-area-inset-bottom)); overflow-y: auto; overscroll-behavior: contain; border: 0; border-radius: 20px 20px 0 0; background: var(--colors-app-bg); color: var(--colors-fg-neutral); }
.r-sheet::backdrop { background: rgb(0 0 0 / 0.4); }
.r-sheet .r-toc-link { min-height: 44px; }
.r-sheet-button { display: inline-flex; gap: var(--spacing-8); align-items: center; min-height: 44px; padding: 0 var(--spacing-12); border: 1px solid var(--colors-border-neutral-active); border-radius: var(--radii-md); background: var(--colors-app-bg); color: inherit; font: inherit; font-size: 0.875rem; cursor: pointer; }
.r-sheet-button:focus-visible { outline: 2px solid var(--colors-border-brand-focus); outline-offset: 2px; }
@media (max-width: 860px) { .r-toc { display: none; } .r-sheet:popover-open { display: flex; flex-direction: column; gap: 2px; } }
@media (min-width: 861px) { .r-sheet, .r-sheet-button { display: none; } }
/* 휴대폰에서는 기준 네 개가 한 줄에 다 보이게 앞의 글자를 뺀다. 화면 낭독기에는 nav 이름이 남는다 */
.r-by-label { flex: none; }
@media (max-width: 480px) { .r-by-label { display: none; } }
/* 휴대폰에서는 두 줄이 되므로 여백을 줄여 본문을 덜 가린다 */
@media (max-width: 600px) { .r-bar { gap: var(--spacing-8); padding-block: var(--spacing-8); } .r-sheet-button { flex: 1 1 100%; } }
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
@media (forced-colors: active) { .r-strip a[aria-current='page'] { outline: 2px solid CanvasText; outline-offset: -2px; } }
`

type TocItem = { id: string; label: string; no?: string; count?: number }

// 목차 링크. 묶음 사이에는 줄을 긋는다. 왼쪽 목차와 좁은 화면의 목차가 함께 쓴다.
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

// 좁은 화면의 목차. 버튼에 지금 보는 주제를 적고, 바깥을 누르거나 Esc 를 누르면 브라우저가 닫는다(popover).
function TocSheet({ items, active }: { items: TocItem[][]; active: string }) {
  const sheet = useRef<HTMLElement>(null)
  return (
    <>
      <button type="button" className="r-sheet-button" popoverTarget="toc-sheet">
        <Icon name="menu" size="sm" />
        <b>목차</b>
        {items.flat().find((t) => t.id === active)?.label}
        <Icon name="chevronDown" size="sm" style={{ marginLeft: 'auto' }} />
      </button>
      <nav ref={sheet} id="toc-sheet" popover="auto" aria-label="목차" className="r-sheet" onClick={(e) => (e.target as Element).closest('a') && sheet.current?.hidePopover()}>
        <Text size="sm" weight="bold" muted style={{ padding: '0 12px 8px' }}>
          목차
        </Text>
        <TocLinks items={items} active={active} />
      </nav>
    </>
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
  const edition = findEdition(result.edition)
  const fieldwork =
    edition?.opensAt && edition.closesAt && edition.recruitedVia
      ? `${koDate(edition.opensAt, true)}부터 ${koDate(edition.closesAt)}까지 ${edition.recruitedVia}에 공유해 모집했어요.`
      : undefined
  // 머리의 숫자 카드에 적는 조사 기간(11. 16.–12. 13.)
  const period = edition?.opensAt && edition.closesAt ? `${shortDay(edition.opensAt)}–${shortDay(edition.closesAt)}` : undefined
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
          {/* 넓은 화면은 제목 옆에 그림을 두고, 좁으면 그림이 숫자 아래로 내려간다 */}
          <div style={{ width: '100%', display: 'flex', flexWrap: 'wrap', gap: 'var(--spacing-32)', alignItems: 'center', justifyContent: 'space-between' }}>
            <div style={{ flex: '1 1 420px', display: 'flex', flexDirection: 'column', gap: 'var(--spacing-20)', alignItems: 'flex-start' }}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-12)' }}>
                <p style={eyebrow}>{title} 결과</p>
                <Heading level={1} wordBreak="cjk" style={{ fontSize: 'clamp(2rem, 2.5vw + 1.25rem, 3rem)', lineHeight: 1.2, fontWeight: 800, letterSpacing: '-0.03em', textWrap: 'balance' }}>
                  한국 개발자 {result.total.toLocaleString()}명이 답한 {result.edition.slice(0, 4)}년
                </Heading>
                <Text size="lg" style={{ maxWidth: 520, lineHeight: 1.7 }}>
                  응답을 주제별로 정리하고{highlights.length > 0 && `, 눈에 띄는 결과 ${highlights.length}가지를 먼저 골랐`}어요. 내 답이 응답자 가운데 어디쯤인지도 비교해 볼 수 있어요.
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
            {/* 첫 화면에서 가장 큰 그림이라 먼저 받는다(LCP) */}
            <img src={RESULTS_IMAGE} alt="" width={1200} height={630} fetchPriority="high" style={{ ...heroImage, flex: '1 1 360px', minWidth: 0, maxWidth: 520 }} />
          </div>
          {/* 숫자 카드는 글과 그림 아래에 한 줄로. 좁으면 두 줄로 나뉜다. */}
          <dl style={{ width: '100%', margin: 'var(--spacing-8) 0 0', display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 150px), 1fr))', gap: 'var(--spacing-12)' }}>
            <Figure label="응답자" value={`${result.total.toLocaleString()}명`} brand />
            <Figure label="문항" value={`${questions.length}개`} />
            <Figure label="주제" value={`${sections.length}가지`} />
            {period && <Figure label="조사 기간" value={period} />}
          </dl>
        </section>

        <div style={{ position: 'sticky', top: 0, zIndex: 1, background: 'var(--colors-app-bg)', borderTop: rule, borderBottom: rule }}>
          <div className="r-bar">
            <TocSheet items={toc} active={active} />
            <BreakdownPicker breakdowns={breakdowns} active={breakdown?.id} />
            {result.sample && <Tag tone="warning">예시 데이터</Tag>}
          </div>
        </div>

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
              <section id="me" aria-labelledby="me-title" tabIndex={-1} className="r-anchor" style={{ scrollMarginTop: 120, display: 'flex', flexDirection: 'column', gap: 'var(--spacing-20)' }}>
                <SectionTitle id="me-title" icon="user">
                  나와 비교하기
                </SectionTitle>
                <div style={{ padding: 'clamp(16px, 4vw, 28px)', borderRadius: 'var(--radii-lg)', border: '1px solid var(--colors-bg-neutral-hover)' }}>
                  <MyPosition result={result} />
                </div>
              </section>
            )}
            {breakdown?.note && (
              <div role="note" style={{ display: 'flex', gap: 'var(--spacing-8)', alignItems: 'center', padding: '12px 16px', borderRadius: 'var(--radii-md)', background: 'var(--colors-bg-neutral-hover)' }}>
                <Icon name="info" size="sm" />
                <Text size="sm">{breakdown.note}</Text>
              </div>
            )}
            {sections.map(([sectionId, section]) => (
              <section key={sectionId} id={sectionId} aria-labelledby={`${sectionId}-title`} tabIndex={-1} className="r-anchor" style={{ scrollMarginTop: 120, display: 'flex', flexDirection: 'column', gap: 'var(--spacing-20)' }}>
                <SectionTitle id={`${sectionId}-title`} icon={sectionIcon(sectionId)}>
                  {section}
                </SectionTitle>
                {questions
                  .filter((q) => q.sectionId === sectionId)
                  .map((q) => (
                    <QuestionResult key={q.id} q={q} breakdown={breakdown} edition={result.edition} />
                  ))}
              </section>
            ))}

            {comparisons.length > 0 && (
              <section id="compare" aria-labelledby="compare-title" tabIndex={-1} className="r-anchor" style={{ scrollMarginTop: 120, display: 'flex', flexDirection: 'column', gap: 'var(--spacing-20)' }}>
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
                scrollMarginTop: 120,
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
      </main>
      <SiteFooter />
    </div>
  )
}

const rule = '1px solid var(--colors-bg-neutral-hover)'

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

// 날짜(2026-11-16 또는 ISO 시각)를 한국 시간 "11. 16." 으로
const shortDay = (iso: string) => {
  const [, m, d] = new Date(iso.length === 10 ? `${iso}T00:00:00+09:00` : iso).toLocaleDateString('sv-SE', { timeZone: 'Asia/Seoul' }).split('-')
  return `${Number(m)}. ${Number(d)}.`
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

// 인사이트마다 근거 차트의 줄 몇 개를 작게 그린다(HighlightChart). 그래프 위의 질문이 그 차트로 내려가는 링크다.
// 카드 id 가 공유 차트 id 와 같다. 넓은 화면은 두 줄로 펼치고, 좁은 화면은 옆으로 넘기는 카드로 바꾼다(HIGHLIGHTS_CSS).
// 저절로 넘어가지는 않는다. 첫 장 말고는 잘 안 보이고, 화면 낭독기로 읽기도 어렵다.
const HIGHLIGHTS_CSS = `
.hl-list { margin: 0; padding: 0; list-style: none; display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: var(--spacing-16); }
.hl-dots { display: none; }
.hl-status { position: absolute; width: 1px; height: 1px; overflow: hidden; clip-path: inset(50%); white-space: nowrap; }
@media (max-width: 720px) {
  /* 끝에서 더 밀어도 페이지가 움직이거나 뒤로 가기가 시작되지 않게 가로축만 가둔다(세로 스크롤은 페이지로 넘긴다) */
  .hl-list { display: flex; overflow-x: auto; overscroll-behavior-x: contain; scroll-snap-type: x mandatory; scrollbar-width: none; margin: 0 -24px; padding: 0 24px; scroll-padding-inline: 24px; touch-action: manipulation; }
  .hl-list > li { flex: 0 0 86%; scroll-snap-align: start; }
  .hl-dots { display: flex; justify-content: center; gap: 8px; }
  .hl-dots button { touch-action: manipulation; }
  .hl-dots button:focus-visible, .hl-list:focus-visible { outline: 2px solid var(--colors-fg-brand); outline-offset: 2px; border-radius: 6px; }
}
`

function Highlights({ highlights, result }: { highlights: Highlight[]; result: ResultSet }) {
  const list = useRef<HTMLOListElement>(null)
  const [current, setCurrent] = useState(0)
  // 좁은 화면에서만 옆으로 넘긴다. 그때만 목록에 키보드 초점을 줘서 화살표로 넘길 수 있게 한다.
  const [scrollable, setScrollable] = useState(false)
  // 넘기기를 마친 뒤 화면 낭독기에 읽어 줄 위치. 처음 그릴 때는 비워 둔다.
  const [status, setStatus] = useState('')
  useEffect(() => {
    const el = list.current
    if (!el) return
    const measure = () => setScrollable(el.scrollWidth > el.clientWidth)
    measure()
    const resize = new ResizeObserver(measure)
    resize.observe(el)
    // 손을 뗀 뒤 멈춘 카드를 알린다. scrollend 가 없는 브라우저는 마지막 scroll 뒤 잠깐 기다린다.
    let settled = 0
    let timer: ReturnType<typeof setTimeout> | undefined
    const settle = () => {
      const left = el.scrollLeft
      const cards = [...el.children] as HTMLElement[]
      const i = cards.reduce((best, c, k) => (Math.abs(c.offsetLeft - el.offsetLeft - 24 - left) < Math.abs(cards[best].offsetLeft - el.offsetLeft - 24 - left) ? k : best), 0)
      if (i !== settled) setStatus(`${cards.length}개 중 ${i + 1}번째 인사이트`)
      settled = i
    }
    const onScroll = () => {
      clearTimeout(timer)
      timer = setTimeout(settle, 150)
    }
    const native = 'onscrollend' in window
    if (native) el.addEventListener('scrollend', settle)
    else el.addEventListener('scroll', onScroll)
    return () => {
      resize.disconnect()
      clearTimeout(timer)
      el.removeEventListener('scrollend', settle)
      el.removeEventListener('scroll', onScroll)
    }
  }, [])
  // 좁은 화면에서 지금 보이는 카드. 아래 점이 따라간다.
  useEffect(() => {
    const el = list.current
    if (!el) return
    // 넓은 화면에서는 네 장이 다 보인다. 폭이 줄면 사라진 카드만 알려 오므로, 보이는 카드를 모아 두고 그중 첫 장을 고른다.
    // isIntersecting 은 가장자리만 걸친 옆 카드에도 참인 브라우저가 있어서 보이는 비율로 가른다.
    const ENOUGH = 0.6
    const seen = new Set<number>()
    const observer = new IntersectionObserver(
      (entries) => {
        for (const e of entries) seen[e.intersectionRatio >= ENOUGH ? 'add' : 'delete'](Number((e.target as HTMLElement).dataset.index))
        if (seen.size) setCurrent(Math.min(...seen))
      },
      { root: el, threshold: ENOUGH },
    )
    for (const li of el.children) observer.observe(li)
    return () => observer.disconnect()
  }, [])
  const go = (i: number) => {
    const li = list.current?.children[i] as HTMLElement | undefined
    // 움직임 줄이기를 켠 사람에게는 부드럽게 넘기지 않는다
    const behavior = matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth'
    if (li && list.current) list.current.scrollTo({ left: li.offsetLeft - list.current.offsetLeft - 24, behavior })
  }
  return (
    <section id="highlights" aria-labelledby="highlights-title" tabIndex={-1} className="r-anchor" style={{ scrollMarginTop: 120, display: 'flex', flexDirection: 'column', gap: 'var(--spacing-20)' }}>
      <style>{HIGHLIGHTS_CSS}</style>
      <SectionTitle id="highlights-title" icon="sparkles">
        핵심 인사이트
      </SectionTitle>
      <ol ref={list} className="hl-list" aria-labelledby="highlights-title" tabIndex={scrollable ? 0 : undefined}>
        {highlights.map((h, i) => (
          <li key={h.title} data-index={i} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-16)', padding: 24, borderRadius: 'var(--radii-lg)', border: rule, background: 'var(--colors-app-bg)' }}>
            {/* 인사이트를 먼저 읽고 근거 막대를 본다 */}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-8)' }}>
              <Heading level={3} size={5} wordBreak="cjk" style={{ fontSize: '1.125rem', lineHeight: 1.5 }}>
                <span style={{ color: 'var(--colors-fg-brand)', marginRight: 8 }}>{String(i + 1).padStart(2, '0')}</span>
                {h.title}
              </Heading>
              {/* "90%였어요"가 % 뒤에서 나뉘지 않게 줄바꿈을 막는 글자(U+2060)를 끼운다 */}
              <Text style={{ lineHeight: 1.75 }}>{h.text.replace(/%(?=[가-힣])/g, '%\u2060')}</Text>
            </div>
            {h.lead && <HighlightBar result={result} bar={h.lead} />}
            <HighlightChart result={result} chart={h.chart} />
            {h.follow && <HighlightBar result={result} bar={h.follow} />}
          </li>
        ))}
      </ol>
      <p className="hl-status" role="status">
        {status}
      </p>
      <div className="hl-dots" role="group" aria-label="인사이트 고르기">
        {highlights.map((h, i) => (
          <button
            key={h.title}
            type="button"
            aria-label={`${i + 1}번째 인사이트 보기`}
            aria-current={i === current ? 'true' : undefined}
            onClick={() => go(i)}
            style={{ width: 24, height: 24, padding: 0, border: 0, background: 'transparent', cursor: 'pointer', display: 'grid', placeItems: 'center' }}
          >
            <span style={{ width: i === current ? 20 : 8, height: 8, borderRadius: 4, background: i === current ? 'var(--colors-fg-brand)' : 'var(--colors-bg-neutral-active)', transition: 'width 0.2s' }} />
          </button>
        ))}
      </div>
    </section>
  )
}

function Figure({ label, value, brand }: { label: string; value: string; brand?: boolean }) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 2,
        padding: '16px 20px',
        borderRadius: 12,
        background: brand ? 'var(--colors-bg-brand)' : undefined,
        border: `1px solid ${brand ? 'var(--colors-bg-brand-active)' : 'var(--colors-bg-neutral-hover)'}`,
      }}
    >
      <dt style={{ fontSize: 14, fontWeight: 600, color: 'var(--colors-fg-neutral-placeholder)' }}>{label}</dt>
      <dd style={{ margin: 0, fontSize: 'clamp(1.375rem, 1.5vw + 1rem, 1.875rem)', fontWeight: 800, letterSpacing: '-0.02em', fontVariantNumeric: 'tabular-nums', color: brand ? 'var(--colors-fg-brand)' : 'var(--colors-fg-neutral-active)' }}>
        {value}
      </dd>
    </div>
  )
}
