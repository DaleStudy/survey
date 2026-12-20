import { Link, createFileRoute } from '@tanstack/react-router'
import { Heading, Icon, Text } from 'daleui'
import { EditionTimeline } from '@/components/EditionTimeline'
import { SiteFooter } from '@/components/SiteFooter'
import { SiteHeader } from '@/components/SiteHeader'
import { EDITIONS, openEditions } from '@/editions'
import { publishedResult } from '@/results'
import { BRAND_SOFT, LIKERT } from '@/lib/chartColors'
import { koDate } from '@/lib/date'
import { ctaLink, eyebrow, gradientBanner, gradientText, heroBelow, heroImage, heroTitle, sectionTitle } from '@/lib/brand'
import { ogImage } from '@/lib/og'
import { ANSWERED, COUNTRIES, KOREA } from '@/lib/stackOverflow'

const TITLE = '달레 스터디 개발자 설문조사'
const DESCRIPTION =
  '개발자 커뮤니티 달레 스터디가 진행해요. 글로벌 설문조사에서는 잘 보이지 않는 한국 개발자의 일과 커리어를 묻고, 결과를 분석해 누구나 볼 수 있는 인사이트로 공유해요.'

// 회차와 상관없는 소개 페이지. 회차마다 바뀌는 일정과 주제는 회차 페이지(/$edition)에 둔다.
export const Route = createFileRoute('/')({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: 'description', content: DESCRIPTION },
      { property: 'og:title', content: TITLE },
      { property: 'og:description', content: DESCRIPTION },
      { property: 'og:url', content: 'https://survey.dalestudy.com/' },
      { property: 'og:type', content: 'website' },
      { property: 'og:locale', content: 'ko_KR' },
      { property: 'og:site_name', content: '달레 스터디 개발자 설문조사' },
      ...ogImage('/types/home.jpg', '개발자들이 모여 화이트보드에 응답을 붙여 그래프를 만드는 그림'),
    ],
  }),
  component: Landing,
})

type IconName = React.ComponentProps<typeof Icon>['name']

const wrap: React.CSSProperties = { maxWidth: 1120, margin: '0 auto', padding: '0 24px', boxSizing: 'border-box' }
const section: React.CSSProperties = { ...wrap, padding: '96px 24px', display: 'flex', flexDirection: 'column', gap: 'var(--spacing-48)' }
const rule = '1px solid var(--colors-bg-neutral-hover)'
const brandRule = '1px solid var(--colors-bg-brand-active)'

// "이 설문을 하는 이유"의 배치. 넓은 화면은 그래프를 왼쪽에, 제목과 이유를 오른쪽에 둔다. 좁으면 제목, 그래프, 이유 순서로 쌓는다.
const WHY_CSS = `
.why { display: grid; grid-template: 'head' 'chart' 'reasons' / minmax(0, 1fr); gap: var(--spacing-32) var(--spacing-48); }
@media (min-width: 960px) { .why { grid-template: 'chart head' auto 'chart reasons' 1fr / minmax(0, 1fr) minmax(0, 1fr); } }
`

// 다른 나라(보라)와 가장 뚜렷하게 갈리는 주황
const KOREA_FILL = LIKERT[0]

const REASONS = [
  {
    title: '한국 개발자를 꾸준히 조사하는 곳이 없어요',
    body: '몇 번 시도는 있었지만 대부분 한두 번에 그쳤고, 가장 컸던 설문도 2023년을 끝으로 멈췄어요. 그래서 한국 개발자가 쓰는 기술이나 업계 동향을 파악하기가 어려워졌어요.',
  },
  {
    title: '한국 소프트웨어 개발 현실에 맞는 질문을 해요',
    body: 'SI와 SM, 원청과 하청 구조, 파견 근무, 신입 공채, 원화 연봉처럼 글로벌 설문조사에서는 묻지 않는 것들이에요. 연공서열 중심의 조직 문화, OECD에서 손꼽히게 긴 근무 시간처럼 한국 개발자가 일하는 환경도 함께 살펴봐요.',
  },
]

const PROMISES: { icon: IconName; title: string; body: string }[] = [
  { icon: 'eyeOff', title: '익명으로 답해요', body: '이름, 이메일, 로그인 정보를 수집하지 않아요. 연봉처럼 답하기 망설여지는 질문은 건너뛰어도 돼요.' },
  { icon: 'globe', title: '결과는 모두 공개해요', body: '응답이 마감되면 결과를 누구나 볼 수 있게 공개하고, 분석한 인사이트도 함께 나눠요.' },
  { icon: 'heartHandshake', title: '통계에만 써요', body: '집계된 응답은 분석과 통계를 내는 데만 쓰고, 영리 목적으로는 쓰지 않아요.' },
]

function Landing() {
  // 지금 응답을 받는 회차. 없으면 결과로 안내한다.
  const open = openEditions()[0]
  // 응답을 받는 회차가 없으면 가장 최근에 공개한 결과로 안내한다
  const latest = EDITIONS.find((e) => publishedResult(e.id))
  return (
    <div style={{ background: 'var(--colors-app-bg)', color: 'var(--colors-fg-neutral)' }}>
      <SiteHeader />

      <section style={{ ...wrap, padding: '40px 24px 96px', display: 'flex', flexDirection: 'column', gap: 32, alignItems: 'center' }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: 16, alignItems: 'center', textAlign: 'center' }}>
          <Heading level={1} wordBreak="cjk" style={heroTitle}>
            {/* 좁은 화면에서는 두 덩어리 사이에서 줄을 바꾼다 */}
            <span style={{ display: 'inline-block' }}>
              한국 개발자의 <span style={gradientText}>오늘</span>을
            </span>{' '}
            <span style={{ display: 'inline-block' }}>함께 기록해요</span>
          </Heading>
          <Text size="lg" style={{ maxWidth: 640, lineHeight: 1.65 }}>
            국내외 어디에 있든 한국 개발자가 어떻게 일하고 성장하는지, 그 이야기를 함께 모아요. 응답 하나하나가 모여 한국 개발자 생태계를 읽는 인사이트가 돼요.
          </Text>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--spacing-12)', alignItems: 'center', justifyContent: 'center', marginTop: 8 }}>
            {open ? (
              <Link to="/$edition" params={{ edition: open.id }} style={ctaLink}>
                {open.title.replace(' 달레 스터디 개발자 설문조사', ' 설문조사')} 참여하기 <Icon name="chevronRight" size="sm" />
              </Link>
            ) : latest ? (
              <Link to="/$edition/results" params={{ edition: latest.id }} style={ctaLink}>
                {latest.id} 결과 보기 <Icon name="chevronRight" size="sm" />
              </Link>
            ) : (
              <Link to="/results" style={ctaLink}>
                결과 보기
              </Link>
            )}
            <a href="#why" style={{ display: 'inline-flex', alignItems: 'center', minHeight: 56, padding: '0 20px', color: 'inherit', fontSize: '1.0625rem', fontWeight: 500, textDecoration: 'none' }}>
              왜 하나요?
            </a>
          </div>
          {/* 참여할 사람에게 알릴 것이라 응답을 받는 동안에만 둔다 */}
          {open && (
            <ul
              style={{
                listStyle: 'none',
                margin: 0,
                padding: 0,
                display: 'flex',
                flexWrap: 'wrap',
                justifyContent: 'center',
                gap: 'var(--spacing-8) var(--spacing-24)',
                fontSize: '0.9375rem',
                color: 'var(--colors-fg-neutral-placeholder)',
              }}
            >
              {open.opensAt && <Fact icon="calendar">{koDate(open.opensAt)}부터</Fact>}
              <Fact icon="clock">10분 안팎</Fact>
              <Fact icon="eyeOff">로그인·이메일 없이 익명</Fact>
              <Fact icon="globe">결과는 모두 공개</Fact>
            </ul>
          )}
        </div>
        <figure style={heroBelow(450)}>
          <img src="/types/home.jpg" alt="" width={1200} height={630} style={heroImage} />
        </figure>
      </section>

      <section id="why" aria-labelledby="why-title" style={{ borderTop: rule }}>
        <div style={section}>
          <style>{WHY_CSS}</style>
          <div className="why">
            <div style={{ gridArea: 'head', minWidth: 0, display: 'flex', flexDirection: 'column', gap: 'var(--spacing-16)' }}>
              <p style={eyebrow}>이 설문을 하는 이유</p>
              <Heading level={2} wordBreak="cjk" id="why-title" style={sectionTitle}>
                Stack Overflow 설문에서 나라를 밝힌 {ANSWERED.toLocaleString()}명 중 한국 개발자는 {KOREA}명이었어요
              </Heading>
              <Text size="lg" style={{ lineHeight: 1.7 }}>
                글로벌 설문으로는 한국 개발자를 알 수 없어요.
              </Text>
            </div>
            <div
              style={{
                gridArea: 'chart',
                minWidth: 0,
                boxSizing: 'border-box',
                display: 'flex',
                flexDirection: 'column',
                gap: 'var(--spacing-20)',
                padding: 36,
                borderRadius: 'var(--radii-lg)',
                background: 'var(--colors-bg-brand)',
                border: brandRule,
              }}
            >
              <p style={{ margin: 0, fontSize: '0.9375rem', fontWeight: 600 }}>Stack Overflow 2025 설문조사에서 나라를 밝힌 개발자</p>
              <p style={{ margin: 0, display: 'flex', flexWrap: 'wrap', alignItems: 'baseline', gap: 'var(--spacing-12)' }}>
                <span style={{ fontSize: '5rem', lineHeight: 1, fontWeight: 800, letterSpacing: '-0.04em', color: KOREA_FILL }}>
                  {KOREA}
                  <span style={{ fontSize: '2.25rem' }}>명</span>
                </span>
                <span style={{ fontSize: '1.25rem' }}>/ {ANSWERED.toLocaleString()}명</span>
              </p>
              {/* 오른쪽 글과 높이를 맞추느라 카드가 늘어나면 막대 사이를 고르게 벌린다 */}
              <ul style={{ flex: 1, listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', justifyContent: 'space-between', gap: 'var(--spacing-12)' }}>
                {COUNTRIES.map((c) => {
                  const korea = c.name === '한국'
                  return (
                    <li key={c.name} style={{ display: 'grid', gridTemplateColumns: '3.25rem minmax(0, 1fr)', gap: 'var(--spacing-12)', alignItems: 'center', fontSize: '0.9375rem', fontWeight: korea ? 700 : 400, color: korea ? 'var(--colors-fg-neutral-active)' : undefined }}>
                      <span>{c.name}</span>
                      <span style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                        {/* 가장 긴 막대 옆에도 숫자가 들어가게 그 자리를 빼고 길이를 잡는다. 한국은 실제 비율로는 보이지 않을 만큼 가늘어서 최소 폭을 둔다 */}
                        <span aria-hidden="true" style={{ flex: 'none', width: `calc((100% - 3.5rem) * ${c.percent / COUNTRIES[0].percent})`, minWidth: 5, height: 16, borderRadius: 3, background: korea ? KOREA_FILL : BRAND_SOFT }} />
                        <span style={{ fontVariantNumeric: 'tabular-nums' }}>{c.percent.toFixed(1)}%</span>
                      </span>
                    </li>
                  )
                })}
              </ul>
            </div>
            <ul style={{ gridArea: 'reasons', listStyle: 'none', margin: 0, padding: 0, display: 'flex', flexDirection: 'column', gap: 'var(--spacing-24)' }}>
              {REASONS.map((r) => (
                <li key={r.title} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--spacing-8)', paddingTop: 'var(--spacing-24)', borderTop: rule }}>
                  <Heading level={3} size={5} wordBreak="cjk">
                    {r.title}
                  </Heading>
                  <Text style={{ lineHeight: 1.7, textWrap: 'pretty' }}>{r.body}</Text>
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section id="promise" aria-labelledby="promise-title" style={{ background: 'var(--colors-bg-brand)', borderTop: brandRule, borderBottom: brandRule }}>
        <div style={section}>
          <Heading level={2} wordBreak="cjk" id="promise-title" style={sectionTitle}>
            커뮤니티 설문조사라서 안심할 수 있어요
          </Heading>
          <ul style={{ listStyle: 'none', margin: 0, padding: 0, display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 280px), 1fr))', gap: 'var(--spacing-20)' }}>
            {PROMISES.map((p) => (
              <li
                key={p.title}
                style={{
                  display: 'flex',
                  flexDirection: 'column',
                  gap: 'var(--spacing-16)',
                  padding: 28,
                  borderRadius: 'var(--radii-lg)',
                  background: 'var(--colors-app-bg)',
                  border: brandRule,
                }}
              >
                <span
                  style={{
                    display: 'inline-flex',
                    width: 48,
                    height: 48,
                    alignItems: 'center',
                    justifyContent: 'center',
                    borderRadius: 12,
                    background: 'var(--colors-bg-brand-active)',
                  }}
                >
                  <Icon name={p.icon} tone="brand" />
                </span>
                <Heading level={3} size={5} wordBreak="cjk">
                  {p.title}
                </Heading>
                <Text style={{ lineHeight: 1.7 }}>{p.body}</Text>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section id="results" aria-labelledby="results-title">
        <div style={{ ...section, gap: 'var(--spacing-32)' }}>
          <Heading level={2} size={3} wordBreak="cjk" id="results-title">
            해마다 기록해요
          </Heading>
          <EditionTimeline />
        </div>
      </section>

      {open && (
        <section style={{ padding: '0 24px 96px' }}>
          <div
            style={{
              maxWidth: 1072,
              margin: '0 auto',
              padding: 'clamp(32px, 5vw, 56px)',
              boxSizing: 'border-box',
              borderRadius: 24,
              background: gradientBanner,
              color: '#ffffff',
              display: 'flex',
              flexWrap: 'wrap',
              gap: 'var(--spacing-24)',
              alignItems: 'center',
              justifyContent: 'space-between',
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 10, maxWidth: 600 }}>
              <h2 style={{ ...sectionTitle, fontSize: 'clamp(1.625rem, 2vw + 0.75rem, 2.125rem)', color: 'inherit' }}>10분이면 참여할 수 있어요</h2>
              <p style={{ margin: 0, fontSize: '1.125rem', lineHeight: 1.6 }}>주변 개발자에게도 알려 주세요. 다양한 사람이 답할수록 결과가 더 의미 있어져요.</p>
            </div>
            <Link to="/$edition" params={{ edition: open.id }} style={{ ...ctaLink, background: '#ffffff', color: '#32228d', fontWeight: 700 }}>
              참여하기
            </Link>
          </div>
        </section>
      )}

      <SiteFooter />
    </div>
  )
}

function Fact({ icon, children }: { icon: IconName; children: React.ReactNode }) {
  return (
    <li style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
      <Icon name={icon} size="sm" />
      {children}
    </li>
  )
}
