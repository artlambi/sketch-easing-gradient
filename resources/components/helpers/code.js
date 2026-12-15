import chroma from 'chroma-js'
import { colorSpacesWithoutPostcss } from './color-spaces'

// The gradient as code, for the copy menu: CSS, PostCSS, SwiftUI, UIKit in
// Swift and Objective-C, and Jetpack Compose.
//
// stops: [{ position, color: [r, g, b, a] }] with r, g, b from 0 to 255,
// as the editor mixed them. shape: the layer's gradient, from Sketch:
// { type, from, to, width, height, p3 }, with from and to in Sketch's 0 to
// 1 points over the layer, y down. The stops' numbers are in the document's
// color profile, as Sketch reads them, so a P3 document's colors are
// written as P3 rather than converted.

const num = (value, digits = 3) => {
  const n = +value.toFixed(digits)
  return Object.is(n, -0) ? '0' : String(n)
}
const channels = ([r, g, b]) => [r, g, b].map(c => num(c / 255))
const opaque = color => color[3] === undefined || color[3] >= 1

// Gradients other than linear aren't written yet: say so in the code
function note(shape, comment) {
  if (!shape || !shape.type || shape.type === 'Linear') return ''
  return `${comment} Sketch's gradient is ${shape.type.toLowerCase()}; this is the same stops as a linear gradient.\n`
}

function points(shape) {
  const fallback = { from: { x: 0.5, y: 0 }, to: { x: 0.5, y: 1 } }
  const { from, to } = shape && shape.from && shape.to ? shape : fallback
  return { from, to }
}

// CSS has no start and end points: it takes an angle, and runs the
// gradient through the box's center, from corner to corner. So the angle
// comes from the points in the layer's own size, and the stops move to
// where Sketch's start and end fall on CSS's line.
function cssLine(shape) {
  const { from, to } = points(shape)
  const width = (shape && shape.width) || 1
  const height = (shape && shape.height) || 1
  const dx = (to.x - from.x) * width
  const dy = (to.y - from.y) * height
  if (dx === 0 && dy === 0) return { angle: 180, at: p => p }
  const angle = Math.atan2(dx, -dy)
  const ux = Math.sin(angle)
  const uy = -Math.cos(angle)
  const length = Math.abs(width * ux) + Math.abs(height * uy)
  const along = point =>
    ((point.x * width - width / 2) * ux + (point.y * height - height / 2) * uy) /
      length +
    0.5
  const start = along(from)
  const end = along(to)
  const degrees = ((angle * 180) / Math.PI + 360) % 360
  return { angle: +degrees.toFixed(1), at: p => start + p * (end - start) }
}

function cssColor(color, p3) {
  if (p3) {
    const alpha = opaque(color) ? '' : ` / ${num(color[3])}`
    return `color(display-p3 ${channels(color).join(' ')}${alpha})`
  }
  return chroma(color).hex(opaque(color) ? 'rgb' : 'rgba')
}

const percent = value => `${num(value * 100, 2)}%`

function css({ stops, shape }) {
  const line = cssLine(shape)
  const p3 = shape && shape.p3
  const list = stops.map(
    stop => `  ${cssColor(stop.color, p3)} ${percent(line.at(stop.position))}`
  )
  return `${note(shape, '/*').replace(/\n$/, ' */\n')}background-image: linear-gradient(
  ${line.angle}deg,
${list.join(',\n')}
);`
}

// For postcss-easing-gradients: the two colors and the easing, which the
// plugin turns into stops at build time, then the stops themselves for
// where it isn't used. As the plugin wrote it before, with the direction.
function postcss(state) {
  const { stops, shape, colorSpace, colorStops, timingString } = state
  const line = cssLine(shape)
  const fallback = `.forNow {
  background-image: linear-gradient(
    ${line.angle}deg,
${stops
  .map(stop => `    ${chroma(stop.color).css('hsl')} ${percent(line.at(stop.position))}`)
  .join(',\n')}
  );
}`
  if (colorSpacesWithoutPostcss.includes(colorSpace)) {
    return `/*
 * postcss-easing-gradients doesn't support the ${colorSpace} color space,
 * so use these color stops (mixed in ${colorSpace})
 */
${fallback}`
  }
  return `/*
 * Use with postcss-easing-gradients, set to colorMode: '${colorSpace}'
 * and colorStops: ${colorStops}
 */
.future {
  background-image: linear-gradient(
    ${line.angle}deg,
    ${chroma(state.startColor).css('hsl')},
    ${timingString},
    ${chroma(state.stopColor).css('hsl')}
  );
}

/*
 * Without the plugin
 */
${fallback}`
}

// SwiftUI's start and end are the same 0 to 1 points as Sketch's, top left
// first, so they carry over as they are
const unitNames = {
  '0,0': '.topLeading',
  '0.5,0': '.top',
  '1,0': '.topTrailing',
  '0,0.5': '.leading',
  '0.5,0.5': '.center',
  '1,0.5': '.trailing',
  '0,1': '.bottomLeading',
  '0.5,1': '.bottom',
  '1,1': '.bottomTrailing',
}
const unitPoint = ({ x, y }) =>
  unitNames[`${num(x)},${num(y)}`] || `UnitPoint(x: ${num(x)}, y: ${num(y)})`

function swiftUIColor(color, p3) {
  const [r, g, b] = channels(color)
  const space = p3 ? '.displayP3, ' : ''
  const alpha = opaque(color) ? '' : `, opacity: ${num(color[3])}`
  return `Color(${space}red: ${r}, green: ${g}, blue: ${b}${alpha})`
}

function swiftUI({ stops, shape }) {
  const { from, to } = points(shape)
  const p3 = shape && shape.p3
  const list = stops.map(
    stop =>
      `    .init(color: ${swiftUIColor(stop.color, p3)}, location: ${num(
        stop.position
      )})`
  )
  return `${note(shape, '//')}LinearGradient(
  stops: [
${list.join(',\n')}
  ],
  startPoint: ${unitPoint(from)},
  endPoint: ${unitPoint(to)}
)`
}

// UIKit: a CAGradientLayer, whose start and end points are the same 0 to 1
// points too
function uiKitSwift({ stops, shape }) {
  const { from, to } = points(shape)
  const p3 = shape && shape.p3
  const init = p3 ? 'UIColor(displayP3Red:' : 'UIColor(red:'
  const colors = stops.map(stop => {
    const [r, g, b] = channels(stop.color)
    const a = opaque(stop.color) ? '1' : num(stop.color[3])
    return `  ${init} ${r}, green: ${g}, blue: ${b}, alpha: ${a}).cgColor`
  })
  return `${note(shape, '//')}let gradient = CAGradientLayer()
gradient.colors = [
${colors.join(',\n')}
]
gradient.locations = [${stops.map(s => num(s.position)).join(', ')}]
gradient.startPoint = CGPoint(x: ${num(from.x)}, y: ${num(from.y)})
gradient.endPoint = CGPoint(x: ${num(to.x)}, y: ${num(to.y)})`
}

function uiKitObjC({ stops, shape }) {
  const { from, to } = points(shape)
  const p3 = shape && shape.p3
  const init = p3 ? 'colorWithDisplayP3Red:' : 'colorWithRed:'
  const colors = stops.map(stop => {
    const [r, g, b] = channels(stop.color)
    const a = opaque(stop.color) ? '1' : num(stop.color[3])
    return `  (id)[UIColor ${init}${r} green:${g} blue:${b} alpha:${a}].CGColor`
  })
  return `${note(shape, '//')}CAGradientLayer *gradient = [CAGradientLayer layer];
gradient.colors = @[
${colors.join(',\n')}
];
gradient.locations = @[${stops.map(s => `@${num(s.position)}`).join(', ')}];
gradient.startPoint = CGPointMake(${num(from.x)}, ${num(from.y)});
gradient.endPoint = CGPointMake(${num(to.x)}, ${num(to.y)});`
}

function composeColor(color, p3) {
  if (p3) {
    const [r, g, b] = channels(color)
    const a = opaque(color) ? '1' : num(color[3])
    return `Color(red = ${r}f, green = ${g}f, blue = ${b}f, alpha = ${a}f, colorSpace = ColorSpaces.DisplayP3)`
  }
  const hex = chroma(color).hex('rgba').slice(1).toUpperCase()
  return `Color(0x${hex.slice(6)}${hex.slice(0, 6)})`
}

// Compose's gradients run between points in pixels, not 0 to 1. A gradient
// from one edge to the other, straight down or across, needs no size:
// verticalGradient or horizontalGradient. Any other takes the size from
// the shape it fills.
function compose({ stops, shape }) {
  const { from, to } = points(shape)
  const p3 = shape && shape.p3
  const pairs = flip =>
    stops.map(
      stop =>
        `  ${num(flip ? 1 - stop.position : stop.position)}f to ${composeColor(
          stop.color,
          p3
        )}`
    )
  const ordered = flip => {
    const list = pairs(flip)
    return flip ? list.reverse() : list
  }
  const head = note(shape, '//')
  const is = (a, b) => num(a) === num(b)
  if (is(from.x, to.x) && is(from.y, 0) && is(to.y, 1)) {
    return `${head}Brush.verticalGradient(\n${ordered(false).join(',\n')}\n)`
  }
  if (is(from.x, to.x) && is(from.y, 1) && is(to.y, 0)) {
    return `${head}Brush.verticalGradient(\n${ordered(true).join(',\n')}\n)`
  }
  if (is(from.y, to.y) && is(from.x, 0) && is(to.x, 1)) {
    return `${head}Brush.horizontalGradient(\n${ordered(false).join(',\n')}\n)`
  }
  if (is(from.y, to.y) && is(from.x, 1) && is(to.x, 0)) {
    return `${head}Brush.horizontalGradient(\n${ordered(true).join(',\n')}\n)`
  }
  const colors = stops.map(stop => `      ${composeColor(stop.color, p3)}`)
  return `${head}object : ShaderBrush() {
  override fun createShader(size: Size) = LinearGradientShader(
    from = Offset(size.width * ${num(from.x)}f, size.height * ${num(from.y)}f),
    to = Offset(size.width * ${num(to.x)}f, size.height * ${num(to.y)}f),
    colors = listOf(
${colors.join(',\n')}
    ),
    colorStops = listOf(${stops.map(s => `${num(s.position)}f`).join(', ')})
  )
}`
}

// The menu's items, in its order. icon: Sketch's own image for it, by
// name. A group is split from the next by a separator; an item with items
// is a submenu.
export function copyMenu(state) {
  return [
    [
      { title: 'CSS', icon: 'img-css-17', code: css(state) },
      { title: 'PostCSS', icon: 'img-plugins-17', code: postcss(state) },
    ],
    [
      { title: 'SwiftUI', icon: 'img-swift-17', code: swiftUI(state) },
      {
        title: 'UIKit',
        icon: 'img-device-phone-17',
        items: [
          { title: 'Swift', code: uiKitSwift(state), copied: 'UIKit (Swift)' },
          {
            title: 'Objective-C',
            code: uiKitObjC(state),
            copied: 'UIKit (Objective-C)',
          },
        ],
      },
    ],
    [
      {
        title: 'Jetpack Compose',
        icon: 'img-device-phone-17',
        code: compose(state),
      },
    ],
  ]
}
