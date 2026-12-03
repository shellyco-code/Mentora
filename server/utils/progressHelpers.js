const DATE_RE = /^\d{4}-\d{2}-\d{2}$/
const MS_PER_DAY = 24 * 60 * 60 * 1000

const toUtcDateString = (date) => date.toISOString().slice(0, 10)

const prevUtcDateString = (dateStr) => {
  const [y, m, d] = dateStr.split('-').map(Number)
  const utcMs = Date.UTC(y, m - 1, d) - MS_PER_DAY
  return toUtcDateString(new Date(utcMs))
}

export const calculateStreak = (activityDates, referenceDate = new Date()) => {
  if (!Array.isArray(activityDates) || activityDates.length === 0) {
    return 0
  }

  const dateSet = new Set(
    activityDates
      .filter(d => typeof d === 'string' && DATE_RE.test(d.trim()))
      .map(d => d.trim())
  )

  if (dateSet.size === 0) return 0

  const today = toUtcDateString(referenceDate)
  const yesterday = prevUtcDateString(today)

  let cursor = null
  if (dateSet.has(today)) {
    cursor = today
  } else if (dateSet.has(yesterday)) {
    cursor = yesterday
  } else {
    return 0
  }

  let streak = 0
  while (dateSet.has(cursor)) {
    streak += 1
    cursor = prevUtcDateString(cursor)
  }

  return streak
}
