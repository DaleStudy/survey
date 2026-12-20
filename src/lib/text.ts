// "90%였어요", "(60%)를", "5천만 원"이 중간에서 나뉘지 않게 줄바꿈을 막는 글자(U+2060, U+00A0)를 쓴다
export const keepTogether = (text: string) => text.replace(/(%\)?)(?=[가-힣])/g, '$1\u2060').replace(/만 원/g, '만\u00a0원')
