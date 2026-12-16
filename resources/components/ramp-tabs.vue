<template>
  <!-- Gradient, Fade and Layer Blur: which of the layer's three ramps the
       panel edits. A segmented control of icons in the header, apart from
       the easing tabs by its look: a white pill on the fields' color, where
       the easing tabs fill with the accent color. A ramp the layer lacks is
       dimmed but can still be picked, to see why it's empty. -->
  <div
    class="c-rampTabs"
    role="radiogroup"
    aria-label="Edit the gradient, Fade or Layer Blur"
  >
    <button
      v-for="tab in tabs"
      :key="tab.value"
      class="c-rampTabs-tab"
      :class="{
        'is-selected': tab.value === selected,
        'is-missing': isMissing(tab.value),
      }"
      role="radio"
      :aria-checked="tab.value === selected ? 'true' : 'false'"
      :aria-label="tab.title"
      :title="tab.title"
      :tabindex="tab.value === selected ? 0 : -1"
      @click="choose(tab.value)"
      @keydown.left.prevent="move(-1)"
      @keydown.right.prevent="move(1)"
    >
      <!-- Sketch's own icons: static, from our own file -->
      <span
        class="c-rampTabs-icon"
        aria-hidden="true"
        v-html="tab.icon"
      />
    </button>
  </div>
</template>

<script>
import { RAMPS } from './helpers/ramps'
import icons from './helpers/ramp-icons'

const titles = { gradient: 'Gradient', fade: 'Fade', blur: 'Layer Blur' }
const tabs = RAMPS.map(value => ({
  value,
  title: titles[value],
  icon: icons[value],
}))

export default {
  data() {
    return { tabs }
  },
  computed: {
    selected() {
      return this.$store.state.ramp
    },
  },
  methods: {
    // With no layer all three are dimmed. A uniform blur isn't: it is
    // there, it just has no ramp to edit.
    isMissing(ramp) {
      const state = this.$store.state
      if (state.empty) return true
      return !state.ramps[ramp] && !(ramp === 'blur' && state.blurUniform)
    },
    choose(ramp) {
      this.$store.commit('setRamp', ramp)
    },
    // Arrow keys move the choice, as in a group of radio buttons
    move(dir) {
      const tabs = this.tabs
      const index = tabs.findIndex(tab => tab.value === this.selected)
      this.choose(tabs[(index + dir + tabs.length) % tabs.length].value)
      this.$nextTick(() => {
        this.$el.querySelector('.is-selected').focus()
      })
    },
  },
}
</script>

<style>
/* A 24 pt track of three tabs, the chosen one a pill inset 2 pt */
.c-rampTabs {
  display: grid;
  grid-template-columns: repeat(3, 1fr);
  box-sizing: border-box;
  width: 135px;
  height: 24px;
  padding: 2px;
  border-radius: 8px;
  background: var(--color-field);
}

.c-rampTabs-tab {
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 0;
  padding: 0;
  border: none;
  border-radius: 6px;
  background: none;
  color: var(--color-icon);
  outline: none;
}

.c-rampTabs-icon {
  display: flex;
}

.c-rampTabs-tab.is-selected {
  background: #fff;
  box-shadow: 0 0 0 0.5px rgba(0, 0, 0, 0.12), 0 1px 2px rgba(0, 0, 0, 0.16);
  color: var(--color-label);
}

/* Not there for this layer: dimmed, but still a button */
.c-rampTabs-tab.is-missing {
  opacity: 0.3;
}

/* Held down, a tab you haven't picked darkens; it's picked when you let
   go */
.c-rampTabs-tab:not(.is-selected):active {
  background: var(--color-segment-pressed);
}

/* A ring only for keyboard focus: Sketch shows none when you click */
.c-rampTabs-tab:focus-visible {
  box-shadow: 0 0 0 2px var(--color-focus);
}

.c-rampTabs-tab.is-selected:focus-visible {
  box-shadow: 0 0 0 0.5px rgba(0, 0, 0, 0.12), 0 1px 2px rgba(0, 0, 0, 0.16),
    0 0 0 2px var(--color-focus);
}

/* Dark mode: the pill is a lighter grey on the track, not white. Not
   measured in Sketch yet. */
@media (prefers-color-scheme: dark) {
  .c-rampTabs-tab.is-selected {
    background: rgba(255, 255, 255, 0.2);
    box-shadow: 0 0 0 0.5px rgba(0, 0, 0, 0.3), 0 1px 2px rgba(0, 0, 0, 0.3);
  }
}

/* While another window is active, the chosen tab turns grey, as the
   easing tabs do: the same variables, so both follow dark mode alike */
.is-panelInactive .c-rampTabs-tab.is-selected {
  background: var(--color-segment-inactive);
  color: var(--color-segment-inactive-icon);
}
</style>
