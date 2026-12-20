// 회차 목록. 회차와 키 규칙: docs/data-model.md
export interface Edition {
  // 주소와 DB 에 쓰는 ID: 2026(연례), 2027-h1(반기), 2027-frontend(트랙)
  id: string
  title: string
  // 응답을 받는 회차인지. 문항 파일 questions/<id>.yaml 이 있어야 한다.
  survey: boolean
  // 날짜는 ISO 8601, 한국 시간. 회차 페이지와 설문 화면의 안내 문구가 이 값을 쓴다.
  opensAt?: string
  // 응답 마감. 이 시각부터 화면과 서버가 응답을 막는다.
  closesAt?: string
  resultsAt?: string
  // 응답자를 모은 곳. 결과 화면의 조사 방법에 기간과 함께 적는다(AAPOR 공개 기준). "…에 공유해 모집했어요" 앞에 들어간다.
  recruitedVia?: string
  // 원본 응답을 지우는 날. 동의 화면과 처리방침에 공개한 약속이다.
  deleteAt?: string
  // 완료 화면에서 개발자 유형을 보여 주는지
  devTypes: boolean
  // 결과 화면을 시험하려고 만든 예시 데이터. 실제 설문이 아니다. 개발 서버(bun run dev)에서만 보인다.
  sample?: boolean
}

export const EDITIONS: Edition[] = ([
  {
    id: '2026',
    title: '2026 달레 스터디 개발자 설문조사',
    survey: true,
    opensAt: '2026-11-16',
    closesAt: '2026-12-13T23:59:59+09:00',
    resultsAt: '2026-12-21',
    // 공지한 곳: 달레 스터디 Discord, LinkedIn·Threads·X·Bluesky·Facebook, GeekNews·OKKY, 참여자들의 사내 메신저와 단톡방
    recruitedVia: '달레 스터디 Discord, 운영진과 참여자의 SNS, 개발자 커뮤니티',
    deleteAt: '2027-12-31',
    devTypes: true,
  },
  {
    id: '2025',
    title: '2025 달레 스터디 개발자 설문조사',
    survey: false,
    devTypes: false,
    sample: true,
  },
] satisfies Edition[]).filter((e) => !e.sample || import.meta.env.DEV)

export function findEdition(id: string): Edition | undefined {
  return EDITIONS.find((e) => e.id === id)
}

export function isClosed(edition: Edition, now: Date = new Date()): boolean {
  return edition.closesAt !== undefined && now.getTime() >= new Date(edition.closesAt).getTime()
}

// 시작일 전에 받는 응답은 베타다. 베타 동안에는 같은 브라우저에서 다시 답할 수 있게 하고,
// 설문으로 들어가는 링크는 페이지를 새로 불러 Cloudflare Access 가 로그인을 먼저 받게 한다.
export function isBeta(edition: Edition, now: Date = new Date()): boolean {
  return edition.opensAt !== undefined && now.getTime() < new Date(`${edition.opensAt}T00:00:00+09:00`).getTime()
}

// 응답 완료 표시를 두는 localStorage 키. 베타 응답은 시작할 때 지우므로,
// 베타 때 남긴 표시가 시작 뒤까지 이어지지 않게 기간마다 키를 따로 쓴다.
export function doneKey(edition: Edition, now: Date = new Date()): string {
  return `survey-${edition.id}-${isBeta(edition, now) ? 'beta' : 'open'}-done`
}

// 결과 화면과 공유 미리보기에 쓰는 이름. 처음 보는 사람에게는 누가 했는지보다 누구의 이야기인지를 먼저 알린다.
export const resultsTitle = (edition: Edition) => edition.title.replace('달레 스터디', '한국')

// 결과 공개일(resultsAt, 한국 시간 0시)이 지났는지. 집계를 미리 머지해 두어도 화면에는 이때부터 나온다.
// 공개일이 없으면(예시 회차) 바로 보인다.
export function isPublished(edition: Edition, now: Date = new Date()): boolean {
  return edition.resultsAt === undefined || now.getTime() >= new Date(`${edition.resultsAt}T00:00:00+09:00`).getTime()
}

// 지금 응답을 받는 회차들. /survey 짧은 주소가 본다.
export function openEditions(now: Date = new Date()): Edition[] {
  return EDITIONS.filter((e) => e.survey && !isClosed(e, now))
}

// 다음 회차의 해. 응답을 받는 회차가 없을 때 결과 화면의 다음 회차 자리에 적는다.
// 아직 날짜가 없어서 가장 최근 회차의 다음 해로 두고, 다음 회차를 EDITIONS 에 더하면 그 회차가 자리를 대신한다. 예시 회차는 세지 않는다.
export function nextEditionYear(editions: Edition[] = EDITIONS): number {
  return Math.max(...editions.filter((e) => !e.sample).map((e) => Number.parseInt(e.id, 10))) + 1
}
