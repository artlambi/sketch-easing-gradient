// The rules for the panel's Gradient / Fade / Blur tabs, kept free of Vue
// and Vuex (and of imports) so they can be tested on their own.

export const RAMPS = ['gradient', 'fade', 'blur']

// Which tab the panel shows. A reload of the same layer keeps the tab the
// user is on, even if the layer lacks it, so the panel doesn't jump while
// they edit. A different layer shows the tab they last clicked if the layer
// has it, else the first it has, else Gradient. A uniform Layer Blur has no
// ramp but still counts, because there is something to tell the user about.
export function rampToShow({
  ramps,
  blurUniform,
  current,
  lastClicked,
  layerChanged,
}) {
  if (!layerChanged) return current
  const has = ramp => !!ramps[ramp] || (ramp === 'blur' && !!blurUniform)
  if (has(lastClicked)) return lastClicked
  return RAMPS.find(has) || 'gradient'
}

// What the panel says when the tab it shows has nothing to edit, or null
// when the layer has that ramp.
export function missingMessage(ramp, ramps, blurUniform) {
  if (ramps[ramp]) return null
  if (ramp === 'fade') return 'This layer has no Fade'
  if (ramp === 'blur') {
    return blurUniform
      ? 'This Layer Blur is uniform'
      : 'This layer has no Layer Blur'
  }
  return 'This layer has no gradient fill'
}

// The settings a ramp's part of the layer name keeps: easing;color space;stops.
// Fade and Blur have no color space, so theirs is easing;stops. Steps have no
// stops count, since the steps are the stops. xyxy is the curve's four numbers
// as "x1, y1, x2, y2".
export function nameSettings({
  ramp,
  timingFunction,
  timingFunctionAdvanced,
  xyxy,
  colorSpace,
  colorStops,
  steps,
}) {
  // Only a gradient has a color space to name
  const space = ramp === 'gradient' ? `;${colorSpace}` : ''
  if (
    timingFunction.includes('cubic-bezier') ||
    (timingFunction.includes('ease-') && timingFunctionAdvanced)
  ) {
    return `cubic-bezier(${xyxy})${space};${colorStops}`
  }
  if (timingFunction.includes('ease') || timingFunction.includes('linear')) {
    return `${timingFunction}${space};${colorStops}`
  }
  if (timingFunction.includes('steps')) {
    return `${timingFunction}(${steps.number}, ${steps.skip})${space}`
  }
  return null
}
