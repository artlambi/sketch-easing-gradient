<template>
  <!-- The curve's frame, drawn as Sketch draws a path you edit: a tile in
       the fields' color with a dot grid and faint middle lines, circles on
       the curve's two ends, and diamonds on the two control handles, joined
       to their ends by gray lines -->
  <div
    class="c-easingEdit u-position-cover"
    @touchmove="move"
    @touchend.prevent="up"
  >
    <!-- Drawn in points, so the dots and lines keep their size -->
    <svg class="c-easingEdit-grid u-position-cover">
      <line class="c-easingEdit-middle" x1="50%" y1="0" x2="50%" y2="100%" />
      <line class="c-easingEdit-middle" x1="0" y1="50%" x2="100%" y2="50%" />
      <!-- An eighth apart, inside the edges -->
      <g class="c-easingEdit-dots">
        <template v-for="x in 7">
          <circle
            v-for="y in 7"
            :key="`${x}-${y}`"
            :cx="`${x * 12.5}%`"
            :cy="`${y * 12.5}%`"
            r="0.75"
          />
        </template>
      </g>
      <!-- Linear, for reference -->
      <line class="c-easingEdit-guide" x1="0" y1="100%" x2="100%" y2="0" />
      <g v-if="!isSteps">
        <line
          :x2="`${ease1.x * 100}%`"
          :y2="`${100 - ease1.y * 100}%`"
          class="c-easingEdit-handleLine"
          x1="0"
          y1="100%"
        />
        <line
          :x2="`${ease2.x * 100}%`"
          :y2="`${100 - ease2.y * 100}%`"
          class="c-easingEdit-handleLine"
          x1="100%"
          y1="0"
        />
      </g>
    </svg>
    <!-- Above the curve, as on Sketch's canvas -->
    <svg class="c-easingEdit-points u-position-cover">
      <circle class="c-easingEdit-point" cx="0" cy="100%" r="3" />
      <circle class="c-easingEdit-point" cx="100%" cy="0" r="3" />
    </svg>
    <div
      v-if="!isSteps"
      :style="`left: ${ease1.x * 100}%; top: ${100 - ease1.y * 100}%`"
      :class="{ 'is-pressed': $store.state.mouseElement === 'ease1' }"
      class="c-easingEdit-handle"
      @mousedown="down($event, 'ease1')"
      @touchstart.prevent="down($event, 'ease1')"
    />
    <div
      v-if="!isSteps"
      :style="`left: ${ease2.x * 100}%; top: ${100 - ease2.y * 100}%`"
      :class="{ 'is-pressed': $store.state.mouseElement === 'ease2' }"
      class="c-easingEdit-handle"
      @mousedown="down($event, 'ease2')"
      @touchstart.prevent="down($event, 'ease2')"
    />
  </div>
</template>

<script>
import mouse from './mixins/mouse'
import misc from './mixins/misc'

export default {
  mixins: [mouse, misc],
  computed: {
    ease1() {
      return this.$store.state.gradient.ease1
    },
    ease2() {
      return this.$store.state.gradient.ease2
    },
  },
}
</script>

<style>
/* The tile: the fields' color and corners */
.c-easingEdit-grid {
  z-index: -1;
  overflow: visible;
  border-radius: 7px;
  background: var(--color-field);
}

.c-easingEdit-points {
  overflow: visible;
  pointer-events: none;
}

.c-easingEdit-middle {
  stroke: var(--color-curve-grid);
  stroke-width: 1;
}

.c-easingEdit-dots {
  fill: var(--color-curve-dot);
}

.c-easingEdit-guide {
  stroke: var(--color-curve-guide);
  stroke-width: 1;
  stroke-dasharray: 2 3;
}

/* Sketch's handle lines: 1 pt and gray */
.c-easingEdit-handleLine {
  stroke: var(--color-curve-handle-line);
  stroke-width: 1;
}

/* The curve's ends, as Sketch's points: 7 pt, white in an accent ring */
.c-easingEdit-point {
  fill: #fff;
  stroke: var(--color-accent);
  stroke-width: 1.25;
}

/* A control handle, as Sketch's img-curve-adjustment-handle: an 8 pt
   diamond, white in an accent outline, filled with the accent while you
   drag it. The handle itself is 20 pt, so it's easier to grab. */
.c-easingEdit-handle {
  position: absolute;
  width: 20px;
  height: 20px;
  transform: translate(-50%, -50%);
}

.c-easingEdit-handle::before {
  content: '';
  position: absolute;
  top: 50%;
  left: 50%;
  box-sizing: border-box;
  width: 6px;
  height: 6px;
  margin: -3px 0 0 -3px;
  transform: rotate(45deg);
  border: 1.25px solid var(--color-accent);
  border-radius: 1px;
  background: #fff;
}

.c-easingEdit-handle.is-pressed::before {
  border-color: #fff;
  background: var(--color-accent);
}
</style>
