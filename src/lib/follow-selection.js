import * as helpers from './helpers'
import { findFade, findLayerBlur, layerRamps, rampParamsOf } from './ramps'

const dom = require('sketch/dom') // eslint-disable-line import/no-unresolved

// What the editor should show for the document's selection: the one selected
// layer, or why there isn't one. The page shows which of its ramps the layer
// lacks.
export function findTarget(document) {
  const selection = document ? document.selectedLayers : null
  if (!selection || selection.length === 0) return { reason: 'none' }
  if (selection.length > 1) return { reason: 'multiple' }
  return { layer: selection.layers[0] }
}

// The layer and the ramp's gradient, looked up again for each edit so an edit
// can only reach the layer it was made for. fill is the gradient fill, for
// the gradient ramp only. Null when the layer or the ramp is gone, or a Layer
// Blur is no longer progressive. With its document, which takes Sketch a
// while to find: look it up once and pass it along.
export function findLayer(layerId, ramp) {
  const document = dom.getSelectedDocument()
  const layer = document ? document.getLayerWithID(layerId) : null
  if (!layer) return null
  let fill
  let gradient
  if (ramp === 'gradient') {
    fill = helpers.getGradientFillMaybe(layer)
    gradient = fill && fill.gradient
  } else if (ramp === 'fade') {
    gradient = findFade(layer)
  } else if (ramp === 'blur') {
    const blur = findLayerBlur(layer)
    gradient = blur && blur.gradient
  }
  return gradient ? { layer, gradient, fill, document } : null
}

const RAMPS = ['gradient', 'fade', 'blur']

// Each ramp's params without the gradient's shape, the last of them
function settingsOf(ramps) {
  const settings = {}
  RAMPS.forEach(ramp => {
    settings[ramp] = ramps[ramp] && JSON.parse(ramps[ramp]).slice(0, 5)
  })
  return JSON.stringify(settings)
}

// Each ramp's shape, or null for a ramp the layer lacks
function shapesOf(ramps) {
  const shapes = {}
  RAMPS.forEach(ramp => {
    shapes[ramp] = ramps[ramp] ? JSON.parse(ramps[ramp])[5] : null
  })
  return shapes
}

// Keep the editor on the selection, like Sketch's inspector: show the
// selected layer, and reload it when it changes outside the editor (a new
// selection, or its colors edited in Sketch). Polls, since a plugin can't
// safely listen for Sketch's selection changes from a window.
// onCheck runs on every check too, with the selected document, so the
// panel has one poll
export function followSelection(browserWindow, onCheck, onTarget) {
  let shown = null
  const check = () => {
    if (browserWindow.isDestroyed()) return
    // The next check is scheduled even if this one throws (Sketch can fail
    // on a layer mid-change), or the editor would stop following for good
    try {
      poll()
    } finally {
      if (!browserWindow.isDestroyed()) setTimeout(check, 250)
    }
  }
  const poll = () => {
    const document = dom.getSelectedDocument()
    onCheck(document)
    if (browserWindow.isDestroyed()) return
    const target = findTarget(document)
    if (target.layer) {
      const loaded = layerRamps(target.layer, document)
      const params = JSON.stringify(loaded)
      if (!shown || shown.id !== target.layer.id || shown.params !== params) {
        // The same layer with the same colors and settings in every ramp, as
        // last shown or edited: only a ramp's shape changed (the layer's size,
        // or where its gradient, Fade or Layer Blur starts and ends)
        const shapeOnly =
          shown &&
          shown.id === target.layer.id &&
          shown.loaded !== undefined &&
          settingsOf(shown.loaded.ramps) === settingsOf(loaded.ramps) &&
          shown.loaded.blurUniform === loaded.blurUniform
        shown = { id: target.layer.id, params, loaded }
        if (shapeOnly) {
          onTarget({ id: target.layer.id, shapes: shapesOf(loaded.ramps) })
        } else {
          onTarget({
            id: target.layer.id,
            ramps: loaded.ramps,
            blurUniform: loaded.blurUniform,
          })
        }
      }
    } else if (!shown || shown.reason !== target.reason) {
      shown = { reason: target.reason }
      onTarget({ reason: target.reason })
    }
  }
  check()
  // The editor's own edits change the layer too: record them as seen. Takes
  // what findLayer found for the edit, and its ramp. Only that ramp is read
  // again: a drag sends an edit per mouse move.
  return function edited(layerId, found, ramp) {
    if (shown && shown.id === layerId && shown.loaded) {
      shown.loaded.ramps[ramp] = rampParamsOf(
        found.layer,
        ramp,
        found.gradient,
        found.fill,
        found.document
      )
      shown.params = JSON.stringify(shown.loaded)
    }
  }
}
