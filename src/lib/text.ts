// "90%였어요"가 % 뒤에서 나뉘지 않게 줄바꿈을 막는 글자(U+2060)를 끼운다
export const keepPercent = (text: string) => text.replace(/%(?=[가-힣])/g, '%\u2060')
