import * as helpers from './helpers'
import { parseLayerName } from './layer-name'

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

// What the page loads a layer with: each ramp's params, or null when the
// layer has none. A Layer Blur that's the same everywhere has no ramp to edit,
// so it's null with blurUniform set, for the page to say so.
export function layerRamps(layer, document) {
  const names = parseLayerName(layer.name)
  const fill = helpers.getGradientFillMaybe(layer)
  const fade = findFade(layer)
  const blur = findLayerBlur(layer)
  const blurGradient = blur && blur.gradient
  return {
    ramps: {
      gradient: fill
        ? helpers.rampParams(
            layer,
            'gradient',
            fill.gradient,
            names.gradient,
            document,
            fill
          )
        : null,
      fade: fade
        ? helpers.rampParams(layer, 'fade', fade, names.fade, document)
        : null,
      blur: blurGradient
        ? helpers.rampParams(layer, 'blur', blurGradient, names.blur, document)
        : null,
    },
    blurUniform: !!blur && !blurGradient,
  }
}
