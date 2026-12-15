<template>
  <div>
    <label class="u-input-label" for="color-stops">
      Color Stops
    </label>
    <!-- A number field with a stepper, as Sketch's inspector fields have
         (MSInlineUpDownController): the stepper shows while the pointer is
         over the field, in its rightmost 13 pt -->
    <div
      class="c-stepperField"
      @mouseenter="hover = true"
      @mouseleave="hover = false"
    >
      <input
        id="color-stops"
        ref="input"
        class="u-input c-stepperField-input"
        type="text"
        inputmode="numeric"
        :value="stops"
        @change="type($event.target)"
        @keydown.enter="$event.target.blur()"
        @keydown.up.prevent="step(1, $event)"
        @keydown.down.prevent="step(-1, $event)"
      />
      <div v-show="hover || pressed" class="c-stepper">
        <button
          v-for="dir of [1, -1]"
          :key="dir"
          tabindex="-1"
          :aria-label="dir > 0 ? 'More color stops' : 'Fewer color stops'"
          class="c-stepper-button"
          :class="[
            dir > 0 ? 'c-stepper-button--up' : 'c-stepper-button--down',
            { 'is-pressed': pressed === dir },
          ]"
          @mousedown.prevent="press(dir, $event)"
        >
          <svg width="13" height="11" viewBox="0 0 13 11">
            <path :d="dir > 0 ? 'M6.5 4.04 8.5 7h-4z' : 'M4.5 4h4l-2 2.96z'" />
          </svg>
        </button>
      </div>
    </div>
  </div>
</template>

<script>
// The range the slider had
const min = 3
const max = 25

// Sketch's stepper repeats a held step after 0.5 s, then every 0.1 s
const repeatDelay = 500
const repeatInterval = 100

export default {
  data() {
    return { hover: false, pressed: 0 }
  },
  computed: {
    stops() {
      return Number(this.$store.state.colorStops)
    },
  },
  methods: {
    set(value) {
      const stops = Math.min(max, Math.max(min, Math.round(value)))
      if (stops !== this.stops) {
        this.$store.state.colorStops = stops
        this.$store.commit('updateLayerName')
      }
      // Show the clamped value even when the store didn't change
      this.$refs.input.value = stops
    },
    // As in Sketch, Shift steps by 10
    step(dir, event) {
      this.set(this.stops + dir * (event.shiftKey ? 10 : 1))
    },
    type(input) {
      const value = parseFloat(input.value)
      if (Number.isNaN(value)) input.value = this.stops
      else this.set(value)
    },
    press(dir, event) {
      this.pressed = dir
      this.step(dir, event)
      let repeat = setTimeout(() => {
        repeat = setInterval(() => this.step(dir, event), repeatInterval)
      }, repeatDelay)
      const release = () => {
        clearTimeout(repeat)
        clearInterval(repeat)
        this.pressed = 0
        window.removeEventListener('mouseup', release)
      }
      window.addEventListener('mouseup', release)
    },
  },
}
</script>

<style>
.c-stepperField {
  position: relative;
  /* As wide as the menus above it */
  width: 112px;
}

.c-stepperField-input {
  padding-right: 19px;
  cursor: text;
}

/* Sketch's stepper images (img-ctrl-accessory-stepper-*-13), drawn here:
   two 13 x 11 pt halves, the up one at the top of the field and the down
   one at its bottom. Each is an 11 x 9 pt box, inset 1 pt, with 1.5 pt
   corners and a 5 pt one at the field's own corner, holding a rounded
   5 x 4 pt triangle. */
.c-stepper {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  width: 13px;
}

.c-stepper-button {
  position: absolute;
  left: 0;
  display: block;
  width: 13px;
  height: 11px;
  margin: 0;
  padding: 0;
  border: none;
  background: none;
  color: var(--color-stepper-arrow);
  outline: none;
}

.c-stepper-button::before {
  content: '';
  position: absolute;
  top: 1px;
  left: 1px;
  width: 11px;
  height: 9px;
  border-radius: 1.5px;
  background: var(--color-stepper);
}

.c-stepper-button--up {
  top: 0;
}

.c-stepper-button--up::before {
  border-top-right-radius: 5px;
}

/* Sketch puts it at the floor of the field's height less 11 pt */
.c-stepper-button--down {
  top: 14px;
}

.c-stepper-button--down::before {
  border-bottom-right-radius: 5px;
}

.c-stepper-button svg {
  position: relative;
  display: block;
  fill: currentColor;
  stroke: currentColor;
  stroke-linejoin: round;
}

.c-stepper-button.is-pressed {
  color: var(--color-stepper-arrow-pressed);
}

.c-stepper-button.is-pressed::before {
  background: var(--color-stepper-pressed);
}
</style>
