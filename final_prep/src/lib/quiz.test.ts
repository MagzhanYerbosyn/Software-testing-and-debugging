import { expect, it } from 'vitest'
import { mcq, open } from './fixtures'
import { optionOrder, possiblePoints, shuffle } from './quiz'

it('shuffle keeps every item and does not mutate', () => {
  const items = [1, 2, 3, 4, 5]
  const result = shuffle(items, () => 0)
  expect(items).toEqual([1, 2, 3, 4, 5])
  expect(result).not.toEqual(items)
  expect([...result].sort()).toEqual(items)
})

it('optionOrder is a permutation of 0..3', () => {
  expect([...optionOrder(mcq('q'))].sort()).toEqual([0, 1, 2, 3])
})

it('possiblePoints is 1 for mcq and the sum of parts for open', () => {
  expect(possiblePoints(mcq('q'))).toBe(1)
  expect(possiblePoints(open('o'))).toBe(5)
})
