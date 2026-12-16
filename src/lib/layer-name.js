// The plugin keeps its settings at the end of a layer's name, in up to three
// groups, always in this order:
//   - the gradient's, as easing;color space;stops, such as
//     "Sky ease-in-out;oklch;15", or easing;color space for steps, such as
//     "Sky steps(5, skip-none);hsl"
//   - the Fade's, as fade:easing;stops, such as "fade:ease-in;15"
//   - the Layer Blur's, as blur:easing;stops, such as "blur:ease-out;15"
// A layer can have any of them, for instance "Sky ease-in;oklch;15 blur:linear;9".
// Names from earlier versions put a rainbow before the gradient's: those
// still read, and lose the rainbow the next time the plugin writes the name.
const LEGACY_MARK = '🌈'

const easing =
  '(?:linear|ease(?:-in-out|-in|-out)?|cubic-bezier\\([^)]*\\)|steps\\([^)]*\\))'
const gradientGroup = `${easing}\\s*;\\s*[a-z]+(?:\\s*;\\s*\\d+)?`
const rampGroup = `${easing}(?:\\s*;\\s*\\d+)?`

// Each group is optional, but together they have to run to the end of the name
// and start the name or follow a space. Anything out of order stays in the base.
const groupsAtEnd = new RegExp(
  `(?:^|\\s)(?:(${gradientGroup})(?:\\s+|$))?(?:fade:(${rampGroup})(?:\\s+|$))?(?:blur:(${rampGroup})(?:\\s+|$))?$`
)

// The name without its settings, and each group without its prefix, or null
// when the name has none
export function parseLayerName(name) {
  const mark = name.indexOf(LEGACY_MARK)
  if (mark !== -1) {
    return {
      base: name.slice(0, mark).trim(),
      gradient: name.slice(mark + LEGACY_MARK.length).trim(),
      fade: null,
      blur: null,
    }
  }
  const match = name.match(groupsAtEnd)
  if (!match || !(match[1] || match[2] || match[3])) {
    return { base: name.trim(), gradient: null, fade: null, blur: null }
  }
  return {
    base: name.slice(0, match.index).trim(),
    gradient: match[1] || null,
    fade: match[2] || null,
    blur: match[3] || null,
  }
}

// Kept for callers that only know about the gradient's settings
export function splitLayerName(name) {
  const { base, gradient } = parseLayerName(name)
  return { base, settings: gradient }
}

// The name with one group set to the given settings and the others kept
export function layerName(name, ramp, settings) {
  const groups = parseLayerName(name)
  groups[ramp] = settings
  return [
    groups.base,
    groups.gradient,
    groups.fade && `fade:${groups.fade}`,
    groups.blur && `blur:${groups.blur}`,
  ]
    .filter(Boolean)
    .join(' ')
}
