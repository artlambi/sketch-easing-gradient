import * as helpers from './helpers'
import { parseLayerName } from './layer-name'
import { blurRamp } from './ramp-rules'

const sketch = require('sketch') // eslint-disable-line import/no-unresolved

// The layer's Fade, or null. Sketch versions without Fade have no such
// property, so it reads as none there.
export function findFade(layer) {
  return layer?.style?.progressiveAlpha || null
}

// The Layer Blur the plugin edits: the first blur that's on and is a plain
// (Gaussian) Layer Blur. Motion, Zoom, Background and Glass blurs aren't ramps.
export function findLayerBlur(layer) {
  const blurs = layer?.style?.blurs
  if (!blurs) return null
  return (
    blurs.find(
      blur => blur.enabled && blur.blurType === sketch.Style.BlurType.Gaussian
    ) || null
  )
}

// One ramp's params, with the settings its group of the layer's name keeps.
// fill is the gradient fill, for the gradient only.
export function rampParamsOf(layer, ramp, gradient, fill, document) {
  const settings = parseLayerName(layer.name)[ramp]
  return helpers.rampParams(layer, ramp, gradient, settings, document, fill)
}

// What the page loads a layer with: each ramp's params, or null when the
// layer has none. A Layer Blur that's the same everywhere has no ramp to edit,
// so it's null with blurUniform set, for the page to say so.
export function layerRamps(layer, document) {
  const fill = helpers.getGradientFillMaybe(layer)
  const fade = findFade(layer)
  const blur = findLayerBlur(layer)
  const blurGradient = blurRamp(blur)
  return {
    ramps: {
      gradient: fill
        ? rampParamsOf(layer, 'gradient', fill.gradient, fill, document)
        : null,
      fade: fade
        ? rampParamsOf(layer, 'fade', fade, undefined, document)
        : null,
      blur: blurGradient
        ? rampParamsOf(layer, 'blur', blurGradient, undefined, document)
        : null,
    },
    blurUniform: !!blur && !blurGradient,
  }
}
