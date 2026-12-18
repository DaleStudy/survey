import { Link, Outlet, createFileRoute, useNavigate } from '@tanstack/react-router'
import { Heading, Icon, Select, Tag, Text } from 'daleui'
import { Logo } from '@/components/Logo'
import { ADMIN_CSS, AdminError } from '@/components/Admin'
import { EDITIONS, findEdition, isBeta } from '@/editions'
import { adminFetch } from '@/lib/adminFetch'
import type { AdminSummary } from '@/server/admin'

const SURVEY_EDITIONS = EDITIONS.filter((e) => e.survey)

// 운영자가 응답을 확인하는 읽기 전용 화면(#10). Cloudflare Access 가 /admin 을 잠그고, 데이터는 /admin/api 가 토큰을 다시 확인한 뒤 준다.
// 서버에서 그리지 않아서(ssr: false) 페이지 HTML 에는 응답이 들어가지 않는다.
// 회차 전체 그림(요약)은 여기서 회차별로 한 번 받고, 원본 응답은 자식 라우트(/admin/raw)가 페이지별로 받는다.
export const Route = createFileRoute('/admin')({
  ssr: false,
  validateSearch: (search: Record<string, unknown>): { edition?: string } => ({
    edition: typeof search.edition === 'string' ? search.edition : undefined,
  }),
  loaderDeps: ({ search }) => ({ edition: search.edition ?? SURVEY_EDITIONS[0].id }),
  loader: async ({ deps }) => ({ edition: deps.edition, summary: await adminFetch<AdminSummary>('summary', { edition: deps.edition }) }),
  head: () => ({ meta: [{ title: '응답 확인' }, { name: 'robots', content: 'noindex' }] }),
  component: AdminLayout,
  errorComponent: ({ error }) => (
    <main style={page}>
      <div style={container}>
        <AdminError error={error} />
      </div>
    </main>
  ),
})

function AdminLayout() {
  const { edition: editionId } = Route.useLoaderData()
  const navigate = useNavigate()
  const edition = findEdition(editionId)
  return (
    <div style={page}>
      <style>{ADMIN_CSS}</style>
      <header style={{ background: 'var(--colors-app-bg)', borderBottom: '1px solid var(--colors-bg-neutral-active)' }}>
        <div style={{ ...bar, display: 'flex', flexWrap: 'wrap', gap: 'var(--spacing-12) var(--spacing-24)', alignItems: 'center', justifyContent: 'space-between', paddingTop: 'var(--spacing-12)', paddingBottom: 'var(--spacing-8)' }}>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 'var(--spacing-12)', alignItems: 'center' }}>
            <Logo />
            <Heading level={1} size={5}>
              응답 확인
            </Heading>
            {edition && isBeta(edition) && <Tag tone="warning">베타 응답</Tag>}
            <Text size="sm" muted style={{ display: 'inline-flex', gap: 6, alignItems: 'center' }}>
              <Icon name="eyeOff" size="xs" /> 운영진만 볼 수 있어요
            </Text>
          </div>
          <div style={{ width: 200 }}>
            {/* 회차를 바꾸면 보던 탭은 그대로 두고 원본 페이지는 처음으로 */}
            <Select label="회차" value={editionId} onChange={(e) => navigate({ to: '.', search: { edition: e.target.value } })}>
              {SURVEY_EDITIONS.map((e) => (
                <option key={e.id} value={e.id}>
                  {e.id}
                </option>
              ))}
            </Select>
          </div>
        </div>
        <nav aria-label="보기" style={{ ...bar, display: 'flex', gap: 'var(--spacing-4)' }}>
          <Link to="/admin" search={{ edition: editionId }} activeOptions={{ exact: true, includeSearch: false }} className="admin-tab">
            현황
          </Link>
          <Link to="/admin/questions" search={{ edition: editionId }} activeOptions={{ includeSearch: false }} className="admin-tab">
            문항별 집계
          </Link>
          <Link to="/admin/raw" search={{ edition: editionId }} activeOptions={{ includeSearch: false }} className="admin-tab">
            원본 응답
          </Link>
        </nav>
      </header>

      <main style={container}>
        <Outlet />

        <Text size="xs" muted>
          원본 응답은 공개하지 않아요. 이 화면의 데이터는 캐시되지 않아요.
        </Text>
      </main>
    </div>
  )
}

// 옅은 회색 바탕에 흰 패널을 얹어 테두리 없이 구획을 나눈다
const page: React.CSSProperties = {
  minHeight: '100vh',
  background: 'var(--colors-bg-neutral-hover)',
  color: 'var(--colors-fg-neutral)',
}

const bar: React.CSSProperties = { maxWidth: 1200, margin: '0 auto', padding: '0 var(--spacing-24)', boxSizing: 'border-box' }
const container: React.CSSProperties = { ...bar, paddingTop: 28, paddingBottom: 'var(--spacing-48)', display: 'flex', flexDirection: 'column', gap: 'var(--spacing-20)' }
