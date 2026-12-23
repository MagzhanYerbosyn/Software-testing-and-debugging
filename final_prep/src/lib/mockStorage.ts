import type { MockState } from './mock'

const key = (userId: string) => `mock:${userId}`

export function loadMock(userId: string): MockState | null {
  try {
    const stored = JSON.parse(localStorage.getItem(key(userId)) ?? 'null') as MockState | null
    return stored?.questionIds && stored.deadline ? stored : null
  } catch {
    return null
  }
}

export function storeMock(userId: string, state: MockState): void {
  try {
    localStorage.setItem(key(userId), JSON.stringify(state))
  } catch {
    // Storage is full or blocked: the exam still works, it just cannot survive a reload.
  }
}

export function clearMock(userId: string): void {
  localStorage.removeItem(key(userId))
}
