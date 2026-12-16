import test from 'node:test'
import assert from 'node:assert/strict'
import { RAMPS, blurRamp } from '../src/lib/ramp-rules.js'

test('RAMPS lists the tabs in order', () => {
  assert.deepEqual(RAMPS, ['gradient', 'fade', 'blur'])
})

test('blurRamp is the gradient of a progressive blur only', () => {
  const gradient = { stops: [] }
  assert.equal(blurRamp({ progressive: true, gradient }), gradient)
  // Made uniform again, a blur keeps its gradient
  assert.equal(blurRamp({ progressive: false, gradient }), null)
  // A Sketch without progressive blurs
  assert.equal(blurRamp({ gradient }), null)
  assert.equal(blurRamp({ progressive: true }), null)
  assert.equal(blurRamp(null), null)
})
