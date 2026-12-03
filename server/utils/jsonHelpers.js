export const stripTrailingCommasOutsideStrings = (input) => {
  let out = ''
  let inString = false
  let escaped = false

  for (let i = 0; i < input.length; i++) {
    const ch = input[i]

    if (inString) {
      out += ch
      if (escaped) {
        escaped = false
      } else if (ch === '\\') {
        escaped = true
      } else if (ch === '"') {
        inString = false
      }
      continue
    }

    if (ch === '"') {
      inString = true
      out += ch
      continue
    }

    if (ch === ',') {
      let j = i + 1
      while (j < input.length && /\s/.test(input[j])) j++
      if (j < input.length && (input[j] === '}' || input[j] === ']')) {
        continue
      }
    }

    out += ch
  }

  return out
}

export const extractBalancedObject = (input) => {
  const start = input.indexOf('{')
  if (start === -1) return null

  let depth = 0
  let inString = false
  let escaped = false

  for (let i = start; i < input.length; i++) {
    const ch = input[i]

    if (inString) {
      if (escaped) {
        escaped = false
      } else if (ch === '\\') {
        escaped = true
      } else if (ch === '"') {
        inString = false
      }
      continue
    }

    if (ch === '"') {
      inString = true
    } else if (ch === '{') {
      depth++
    } else if (ch === '}') {
      depth--
      if (depth === 0) {
        return input.slice(start, i + 1)
      }
    }
  }

  return null
}

export const parseJSON = (text) => {
  if (typeof text !== 'string' || !text.trim()) {
    throw new Error('Failed to parse AI response: empty response')
  }

  // 1. Direct parse on raw text
  try {
    return JSON.parse(text)
  } catch { /* try stripped */ }

  // 2. Strip markdown code fences
  const stripped = text
    .replace(/```(?:json)?\s*/gi, '')
    .replace(/```\s*/g, '')
    .trim()

  try {
    return JSON.parse(stripped)
  } catch { /* try extracting balanced object */ }

  // 3. Extract first balanced {...}
  const extracted = extractBalancedObject(stripped)
  if (extracted) {
    try {
      return JSON.parse(extracted)
    } catch { /* try trailing comma cleanup */ }

    // 4. Last resort: strip trailing commas outside strings
    const cleanedExtracted = stripTrailingCommasOutsideStrings(extracted)
    try {
      return JSON.parse(cleanedExtracted)
    } catch (err) {
      throw new Error(`Failed to parse AI response: ${err.message}`)
    }
  }

  const cleanedStripped = stripTrailingCommasOutsideStrings(stripped)
  try {
    return JSON.parse(cleanedStripped)
  } catch (err) {
    throw new Error(`Failed to parse AI response: ${err.message}`)
  }
}
