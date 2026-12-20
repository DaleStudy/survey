// dalestudy.com 에서 가져온 teal→violet 브랜드 그라데이션(dalestudy.com src/styles/site.css).
// 로고, 큰 제목의 강조 글자, 마지막 참여 띠에만 쓴다. 여러 곳에 쓰면 강조로 읽히지 않는다.

// 제목 안의 강조 글자. 큰 제목에만 쓴다(시작색 대비가 약 3.3:1).
export const gradientText: React.CSSProperties = {
  background: 'linear-gradient(90deg, #0e9e85, #6d51d6)',
  WebkitBackgroundClip: 'text',
  backgroundClip: 'text',
  color: 'transparent',
}

export const gradientBanner = 'linear-gradient(135deg, #0e8e7b 0%, #6d51d6 100%)'

// 홈과 회차 페이지 첫 화면의 제목. 휴대폰에서는 줄어든다.
export const heroTitle: React.CSSProperties = {
  margin: 0,
  fontSize: 'clamp(2rem, 3vw + 1rem, 3.25rem)',
  lineHeight: 1.18,
  fontWeight: 800,
  letterSpacing: '-0.03em',
  color: 'var(--colors-fg-neutral-active)',
}

// 섹션 제목과 그 위의 머리말("왜 하나요" 같은 짧은 말)
export const sectionTitle: React.CSSProperties = {
  margin: 0,
  fontSize: 'clamp(1.75rem, 2vw + 1rem, 2.5rem)',
  lineHeight: 1.3,
  fontWeight: 800,
  letterSpacing: '-0.025em',
  color: 'var(--colors-fg-neutral-active)',
  textWrap: 'balance',
}
export const eyebrow: React.CSSProperties = { margin: 0, fontSize: '0.875rem', fontWeight: 700, letterSpacing: '0.04em', color: 'var(--colors-fg-brand)' }

// 첫 화면 일러스트를 옅은 브랜드 면 위의 액자로 감싼다
export const heroFrame: React.CSSProperties = {
  boxSizing: 'border-box',
  margin: 0,
  padding: 'var(--spacing-12)',
  borderRadius: 24,
  background: 'var(--colors-bg-brand)',
  border: '1px solid var(--colors-bg-brand-active)',
}
export const heroImage: React.CSSProperties = { display: 'block', width: '100%', height: 'auto', borderRadius: 'var(--radii-lg)' }

// 홈과 회차 페이지에서 글 아래에 두는 일러스트(1200×630). 글 아래 남은 화면 높이에 다 들어가도록 폭을 정하고,
// 낮은 화면에서도 560px 아래로는 줄이지 않는다. above 는 페이지마다 다른 머리글과 글 영역의 높이(px)다.
export const heroBelow = (above: number): React.CSSProperties => ({
  ...heroFrame,
  width: `clamp(min(100%, 560px), calc((100svh - ${above}px) * 1.9), 100%)`,
})

// 주 행동 링크. 버튼처럼 보이지만 페이지를 옮기므로 <a> 다.
export const ctaLink: React.CSSProperties = {
  display: 'inline-flex',
  gap: 'var(--spacing-8)',
  alignItems: 'center',
  justifyContent: 'center',
  minHeight: 56,
  padding: '0 28px',
  borderRadius: 'var(--radii-md)',
  background: 'var(--colors-bg-solid-brand)',
  color: 'var(--colors-fg-solid-brand)',
  fontSize: '1.125rem',
  fontWeight: 600,
  textDecoration: 'none',
}

// 결과를 공개하는 일러스트(scripts/type-images.ts 의 results). 모든 회차 결과와, 제목에 맞춘 그림이 없는 결과 화면에 쓴다.
export const RESULTS_IMAGE = '/types/results.jpg'
