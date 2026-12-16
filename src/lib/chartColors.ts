// 차트 색. 결과 화면의 차트, 관리자 화면, 공유 미리보기 이미지(scripts/results-og.ts)가 함께 쓴다.
// 색은 dataviz 검증 스크립트로 확인한 값이다. 밝은 테마 기준.
export const BRAND = '#5333e1'
// 경력처럼 순서가 있는 집단: 보라 한 색의 밝기 단계
export const ORDINAL = ['#9d8cf0', '#5333e1', '#2a1a80']
// 강조하지 않는 막대(관리자 화면의 지난날). ORDINAL 의 가장 밝은 단계다.
export const BRAND_SOFT = ORDINAL[0]
// 순서가 없는 집단과 문항 비교의 계열: 보라, 주황, 청록, 파랑, 올리브, 진홍. 이 순서로 쓴다.
// 여섯 색 모두 서로 구별되는 것을 확인했다(색각 이상에서 올리브↔주황은 경계 수준). 청록 등 일부는 바탕 대비가 3:1 에 못 미쳐서
// 막대마다 비율 글자와 범례, 표 보기를 함께 둔다.
export const CATEGORICAL = ['#5333e1', '#eb6834', '#1baf7a', '#1f88d9', '#8a6d00', '#c2185b']
// 1~5점 척도: 주황(낮음) → 회색(보통) → 보라(높음)
export const LIKERT = ['#d9531e', '#f3a07c', '#dde3e6', '#9d8cf0', '#5333e1']
// 척도 막대 칸 안의 비율 글자. 칸 색마다 4.5:1 을 넘는 색이다(흰 글자는 진한 주황 위에서 4.0:1 이라 쓰지 않는다).
export const LIKERT_TEXT = ['#000000', '#3a1a0c', '#363c43', '#1d1147', '#fdfdff']
// 순서가 있는 선택지를 한 막대에 쌓을 때: 보라 한 색의 밝기 7단계(밝음 → 진함). 단계가 적으면 고르게 건너 쓴다(ordinalSteps).
// 밝은 끝도 바탕과 2:1 을 넘는다.
export const SEQUENTIAL = ['#9c95fe', '#877ded', '#7365dc', '#604ccb', '#4e38ae', '#3d2591', '#2d1175']
// 위 단계마다 칸 안의 비율 글자. 둘 중 대비가 높은 쪽이다(앞 세 단계는 검정 4.6:1 이상, 뒤 네 단계는 흰색 6.2:1 이상).
export const SEQUENTIAL_TEXT = ['#000000', '#000000', '#000000', '#ffffff', '#ffffff', '#ffffff', '#ffffff']
// "답하지 않을게요"처럼 순서 밖의 선택지 칸. 척도의 보통 칸과 같은 회색이다.
export const RESIDUAL_FILL = LIKERT[2]

export function ordinalSteps(n: number): { fill: string; text: string }[] {
  const at = (i: number) => (n === 1 ? SEQUENTIAL.length - 1 : Math.round((i * (SEQUENTIAL.length - 1)) / (n - 1)))
  return Array.from({ length: n }, (_, i) => ({ fill: SEQUENTIAL[at(i)], text: SEQUENTIAL_TEXT[at(i)] }))
}
// 히트맵(집단별 보기의 선택지 × 집단) 칸: 비율 구간마다 보라 한 색의 밝기 6단계(10%p 단위, 50% 이상은 한 칸).
// 0에 가까운 칸이 거의 흰색이어야 높은 칸이 눈에 들어와서, 밝은 끝은 바탕과 2:1 이 안 된다. 칸마다 비율을 적어 보충한다.
export const HEAT = ['#e6e5ff', '#c1bdff', '#9d96fe', '#7b6fe3', '#5c46c6', '#3f2895']
// 위 칸 안의 비율 글자. 앞 네 단계는 검정(5.2:1 이상), 뒤 두 단계는 흰색(6.6:1 이상)이다.
export const HEAT_TEXT = ['#000000', '#000000', '#000000', '#000000', '#ffffff', '#ffffff']
