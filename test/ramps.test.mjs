import test from 'node:test'
import assert from 'node:assert/strict'
import {
  RAMPS,
  rampToShow,
  missingMessage,
  nameSettings,
  rampParams,
  withShape,
  fadeGradient,
  blurSegments,
} from '../resources/components/helpers/ramps.js'

const P = ['#000000ff', 'linear', '#00000000', 'rgb', 15, null]
const all = { gradient: P, fade: P, blur: P }
const none = { gradient: null, fade: null, blur: null }

test('RAMPS lists the tabs in order', () => {
  assert.deepEqual(RAMPS, ['gradient', 'fade', 'blur'])
})

test('rampToShow keeps the current ramp on a reload of the same layer', () => {
  assert.equal(
    rampToShow({
      ramps: { gradient: P, fade: null, blur: null },
      current: 'fade',
      lastClicked: 'fade',
      layerChanged: false,
    }),
    'fade'
  )
})

test('rampToShow picks the last clicked ramp on a new layer if it has it', () => {
  assert.equal(
    rampToShow({
      ramps: all,
      current: 'gradient',
      lastClicked: 'blur',
      layerChanged: true,
    }),
    'blur'
  )
})

test('rampToShow otherwise picks the first ramp the layer has', () => {
  assert.equal(
    rampToShow({
      ramps: { gradient: null, fade: P, blur: P },
      current: 'gradient',
      lastClicked: 'gradient',
      layerChanged: true,
    }),
    'fade'
  )
})

test('rampToShow counts a uniform blur as having Blur', () => {
  assert.equal(
    rampToShow({
      ramps: none,
      blurUniform: true,
      current: 'gradient',
      lastClicked: 'fade',
      layerChanged: true,
    }),
    'blur'
  )
})

test('rampToShow falls back to Gradient when the layer has none', () => {
  assert.equal(
    rampToShow({
      ramps: none,
      current: 'blur',
      lastClicked: 'blur',
      layerChanged: true,
    }),
    'gradient'
  )
})

test('missingMessage says what the layer lacks', () => {
  assert.equal(
    missingMessage('gradient', { gradient: null }, false),
    'This layer has no gradient fill'
  )
  assert.equal(
    missingMessage('fade', { fade: null }, false),
    'This layer has no Fade'
  )
  assert.equal(
    missingMessage('blur', { blur: null }, false),
    'This layer has no Layer Blur'
  )
  assert.equal(
    missingMessage('blur', { blur: null }, true),
    'This Layer Blur is uniform'
  )
})

test('missingMessage is null when the layer has the ramp', () => {
  assert.equal(missingMessage('fade', { fade: P }, false), null)
})

test('nameSettings keeps the color space for a gradient', () => {
  assert.equal(
    nameSettings({
      ramp: 'gradient',
      timingFunction: 'ease-in',
      colorSpace: 'lrgb',
      colorStops: 15,
    }),
    'ease-in;lrgb;15'
  )
})

test('nameSettings drops the color space for Fade and Blur', () => {
  assert.equal(
    nameSettings({
      ramp: 'fade',
      timingFunction: 'ease-in',
      colorSpace: 'rgb',
      colorStops: 15,
    }),
    'ease-in;15'
  )
  assert.equal(
    nameSettings({
      ramp: 'blur',
      timingFunction: 'cubic-bezier',
      xyxy: '0.42, 0, 1, 1',
      colorStops: 9,
    }),
    'cubic-bezier(0.42, 0, 1, 1);9'
  )
})

test('nameSettings writes an advanced ease as its cubic-bezier', () => {
  assert.equal(
    nameSettings({
      ramp: 'fade',
      timingFunction: 'ease-in',
      timingFunctionAdvanced: 'cubic',
      xyxy: '0.55, 0.06, 0.68, 0.19',
      colorStops: 15,
    }),
    'cubic-bezier(0.55, 0.06, 0.68, 0.19);15'
  )
})

test('nameSettings writes steps without stops count', () => {
  assert.equal(
    nameSettings({
      ramp: 'fade',
      timingFunction: 'steps',
      steps: { number: 5, skip: 'skip-none' },
    }),
    'steps(5, skip-none)'
  )
  assert.equal(
    nameSettings({
      ramp: 'gradient',
      timingFunction: 'steps',
      steps: { number: 5, skip: 'skip-none' },
      colorSpace: 'hsl',
    }),
    'steps(5, skip-none);hsl'
  )
})

test('nameSettings gives null for an unknown easing', () => {
  assert.equal(nameSettings({ ramp: 'gradient', timingFunction: 'x' }), null)
})

test('rampParams turns loaded params back into the same string', () => {
  const array = [
    '#ff0000ff',
    'cubic-bezier(0.1, 0.2, 0.3, 0.4)',
    '#0000ff00',
    'lrgb',
    20,
    { x: 1 },
  ]
  const [
    startColor,
    timingString,
    stopColor,
    colorSpace,
    colorStops,
    shape,
  ] = array
  const json = JSON.stringify(array)
  assert.equal(
    rampParams({
      startColor,
      timingString,
      stopColor,
      colorSpace,
      colorStops,
      shape,
    }),
    json
  )
})

test('rampParams writes a missing shape as null', () => {
  const out = JSON.parse(
    rampParams({
      startColor: 'a',
      timingString: 'linear',
      stopColor: 'b',
      colorSpace: 'rgb',
      colorStops: 3,
    })
  )
  assert.equal(out[5], null)
})

test('withShape swaps the shape and leaves null params alone', () => {
  const json = JSON.stringify(P)
  assert.deepEqual(JSON.parse(withShape(json, { w: 2 }))[5], { w: 2 })
  assert.equal(JSON.parse(withShape(json, undefined))[5], null)
  assert.equal(withShape(null, { w: 2 }), null)
})

const stops = [
  { position: 0, color: [0, 0, 0, 1] },
  { position: 0.5, color: [0, 0, 0, 0.5] },
  { position: 1, color: [0, 0, 0, 0] },
]

test('fadeGradient puts each stop at its position, in black at its alpha', () => {
  assert.equal(
    fadeGradient(stops),
    'linear-gradient(90deg, rgba(0, 0, 0, 1) 0%, rgba(0, 0, 0, 0.5) 50%, rgba(0, 0, 0, 0) 100%)'
  )
})

test('fadeGradient rounds long positions and alphas', () => {
  const out = fadeGradient([
    { position: 1 / 3, color: [0, 0, 0, 2 / 3] },
    { position: 1, color: [0, 0, 0, 0] },
  ])
  assert.equal(out, 'linear-gradient(90deg, rgba(0, 0, 0, 0.667) 33.33%, rgba(0, 0, 0, 0) 100%)')
})

test('fadeGradient has nothing to draw with fewer than 2 stops', () => {
  assert.equal(fadeGradient([]), 'none')
  assert.equal(fadeGradient([stops[0]]), 'none')
})

test('blurSegments has one segment per stop, 2.5 px times its alpha', () => {
  assert.deepEqual(
    blurSegments(stops).map(s => s.blur),
    [2.5, 1.25, 0]
  )
  assert.deepEqual(blurSegments([]), [])
})

test('blurSegments spans each stop from midpoint to midpoint', () => {
  const uneven = [0, 0.1, 0.5, 1].map(position => ({
    position,
    color: [0, 0, 0, 1],
  }))
  assert.deepEqual(
    blurSegments(uneven).map(s => s.width),
    [5, 25, 45, 25]
  )
})

test('blurSegments widths add up to 100 and stay valid for steps pairs', () => {
  const pairs = [0, 0.5, 0.5, 1, 1].map(position => ({
    position,
    color: [0, 0, 0, 0.5],
  }))
  const widths = blurSegments(pairs).map(s => s.width)
  assert.deepEqual(widths, [25, 25, 25, 25, 0])
  assert.ok(widths.every(w => Number.isFinite(w) && w >= 0))
  assert.equal(widths.reduce((a, b) => a + b), 100)
  assert.deepEqual(blurSegments([stops[0]]).map(s => s.width), [100])
})
