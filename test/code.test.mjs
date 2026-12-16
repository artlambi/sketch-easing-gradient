import test from 'node:test'
import assert from 'node:assert/strict'
import { fadeCss } from '../resources/components/helpers/code.js'

const stops = [
  { position: 0, color: [0, 0, 0, 1] },
  { position: 0.5, color: [0, 0, 0, 0.25] },
  { position: 1, color: [0, 0, 0, 0] },
]

test('fadeCss writes the alpha of each stop as a mask', () => {
  const out = fadeCss({ stops, shape: { type: 'Linear', from: { x: 0.5, y: 0 }, to: { x: 0.5, y: 1 }, width: 100, height: 100 } })
  assert.equal(
    out,
    'mask-image: linear-gradient(\n  180deg,\n  rgb(0 0 0 / 1) 0%,\n  rgb(0 0 0 / 0.25) 50%,\n  rgb(0 0 0 / 0) 100%\n);'
  )
})

test('fadeCss notes a radial Fade', () => {
  const out = fadeCss({ stops, shape: { type: 'Radial' } })
  assert.match(out, /^\/\* Sketch's gradient is radial/)
  assert.match(out, /mask-image: linear-gradient/)
})
