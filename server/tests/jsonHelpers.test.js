import test from 'node:test'
import assert from 'node:assert/strict'
import { parseJSON } from '../utils/jsonHelpers.js'

test('parseJSON parses fenced JSON blocks', () => {
  const input = 'Here is the result:\n```json\n{"summary": "Strong backend skills", "skills": ["Node.js"]}\n```'
  const parsed = parseJSON(input)
  assert.equal(parsed.summary, 'Strong backend skills')
  assert.deepEqual(parsed.skills, ['Node.js'])
})

test('parseJSON strips trailing commas outside strings without corrupting commas inside strings', () => {
  const input = `{
    "note": "Keep this trailing comma, }",
    "items": ["a", "b",],
  }`
  const parsed = parseJSON(input)
  assert.equal(parsed.note, 'Keep this trailing comma, }')
  assert.deepEqual(parsed.items, ['a', 'b'])
})

test('parseJSON preserves escaped newlines inside string values', () => {
  const input = '{"description": "Line 1\\nLine 2\\nLine 3"}'
  const parsed = parseJSON(input)
  assert.equal(parsed.description, 'Line 1\nLine 2\nLine 3')
})
