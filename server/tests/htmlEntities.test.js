import test from 'node:test'
import assert from 'node:assert/strict'
import { decodeHtmlEntities } from '../utils/htmlEntities.js'

test('decodeHtmlEntities decodes named and numeric HTML entities', () => {
  assert.equal(decodeHtmlEntities('Cloud Platforms &amp; Services'), 'Cloud Platforms & Services')
  assert.equal(decodeHtmlEntities('&lt;React&gt; &quot;Hooks&quot; &amp; &#39;State&#39;'), '<React> "Hooks" & \'State\'')
  assert.equal(decodeHtmlEntities('It&#x27;s great &#8211; Node &apos;js&apos;'), "It's great – Node 'js'")
  assert.equal(decodeHtmlEntities(''), '')
  assert.equal(decodeHtmlEntities(null), '')
})
