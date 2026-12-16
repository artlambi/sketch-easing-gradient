<template>
  <!-- What the Fade or the Layer Blur does, along the layer's width, as
       the curve has it: in the color space select's place on those tabs -->
  <div
    class="c-rampPreview"
    :class="{ 'is-fade': ramp === 'fade' }"
    aria-hidden="true"
  >
    <div
      v-if="ramp === 'fade'"
      class="c-rampPreview-fade"
      :style="{ backgroundImage: fade }"
    />
    <div v-else class="c-rampPreview-blur">
      <div
        v-for="(segment, i) in segments"
        :key="i"
        class="c-rampPreview-segment"
        :style="segment"
      />
    </div>
  </div>
</template>

<script>
import { fadeGradient, blurSegments } from './helpers/ramps'

export default {
  computed: {
    ramp() {
      return this.$store.state.ramp
    },
    fade() {
      return fadeGradient(this.$store.state.stops)
    },
    // One segment per stop, so the strip follows the Stops slider
    segments() {
      return blurSegments(this.$store.state.stops).map(({ blur, width }) => ({
        width: `${width}%`,
        '-webkit-backdrop-filter': `blur(${blur}px)`,
        'backdrop-filter': `blur(${blur}px)`,
      }))
    },
  },
}
</script>

<style>
.c-rampPreview {
  position: relative;
  /* As tall as the color space select it replaces (.u-input) */
  height: 25px;
  border-radius: 6px;
  overflow: hidden;
  pointer-events: none;
}

.c-rampPreview-fade,
.c-rampPreview-blur {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
}

/* An 8 pt checkerboard, which the Fade's black at each stop's alpha
   covers */
.c-rampPreview.is-fade {
  background-color: var(--color-check-a);
  background-image: linear-gradient(
      45deg,
      var(--color-check-b) 25%,
      transparent 25%,
      transparent 75%,
      var(--color-check-b) 75%
    ),
    linear-gradient(
      45deg,
      var(--color-check-b) 25%,
      transparent 25%,
      transparent 75%,
      var(--color-check-b) 75%
    );
  background-size: 16px 16px;
  background-position: 0 0, 8px 8px;
}

/* Stripes: 1.5 pt dark, 2.5 pt light, which the segments blur more or
   less, from the first stop's to the last's */
.c-rampPreview-blur {
  display: flex;
  background-image: repeating-linear-gradient(
    90deg,
    var(--color-blur-stripe) 0,
    var(--color-blur-stripe) 1.5px,
    var(--color-blur-gap) 1.5px,
    var(--color-blur-gap) 4px
  );
}

.c-rampPreview-segment {
  flex: none;
  height: 100%;
}
</style>
