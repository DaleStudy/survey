import { describe, expect, test } from 'bun:test'
import { keepTogether } from './text'

const WJ = '\u2060'

describe('keepTogether', () => {
  test('joins a percent to the particle after it', () => {
    expect(keepTogether('36%였어요')).toBe(`36%${WJ}였어요`)
    expect(keepTogether('(60%)를')).toBe(`(60%)${WJ}를`)
  })

  test('joins a word to the parenthesis after it', () => {
    expect(keepTogether('연봉(35%)을')).toBe(`연봉${WJ}(35%)${WJ}을`)
    expect(keepTogether('만족한다(4~5점)는')).toBe(`만족한다${WJ}(4~5점)${WJ}는`)
  })

  test('leaves a parenthesis after a space alone', () => {
    expect(keepTogether('주로 맡은 (또는')).toBe('주로 맡은 (또는')
  })

  test('keeps an amount of money on one line', () => {
    expect(keepTogether('5천만 원')).toBe('5천만\u00a0원')
  })
})
