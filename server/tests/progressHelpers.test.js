import test from 'node:test'
import assert from 'node:assert/strict'
import { calculateStreak } from '../utils/progressHelpers.js'

test('calculateStreak returns 0 for empty or missing activityDates', () => {
  const ref = new Date('2026-12-03T12:00:00Z')
  assert.equal(calculateStreak([], ref), 0)
  assert.equal(calculateStreak(null, ref), 0)
})

test('calculateStreak counts consecutive days ending today (with duplicates and unsorted dates)', () => {
  const ref = new Date('2026-12-03T12:00:00Z')
  const dates = ['2026-12-01', '2026-12-03', '2026-12-02', '2026-12-02', '2026-11-28']
  assert.equal(calculateStreak(dates, ref), 3)
})

test('calculateStreak counts consecutive days ending yesterday', () => {
  const ref = new Date('2026-12-03T12:00:00Z')
  const dates = ['2026-12-02', '2026-12-01']
  assert.equal(calculateStreak(dates, ref), 2)
})

test('calculateStreak returns 0 when last activity was 2+ days ago', () => {
  const ref = new Date('2026-12-03T12:00:00Z')
  const dates = ['2026-12-01', '2026-11-30']
  assert.equal(calculateStreak(dates, ref), 0)
})
