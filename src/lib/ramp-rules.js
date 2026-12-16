// The rules for reading a layer's ramps that don't call Sketch, kept free
// of its API (and of imports) so they can be tested on their own.

// The ramps the panel edits, in the order of its tabs
export const RAMPS = ['gradient', 'fade', 'blur']

// The Layer Blur's ramp: its gradient while the blur is progressive, else
// null. A blur keeps its gradient when it's made uniform again, so having
// one doesn't make it progressive. Sketch versions without progressive
// blurs have no such property, so their blurs read as uniform. The poll
// and each edit go by this, so an edit to a blur that's uniform since is
// dropped.
export function blurRamp(blur) {
  return blur && blur.progressive === true ? blur.gradient || null : null
}
