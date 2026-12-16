<template>
  <div id="vue" class="c-gradientEditor">
    <title-bar />
    <div v-if="emptyMessage" class="c-gradientEditor-empty">
      {{ emptyMessage }}
    </div>
    <!-- A Sketch panel, 247 pt wide: under the header and its tabs, the
         section title, the easing tabs, the curve, the easing, then what
         every tab shares. Rows 8 pt apart, as in Sketch's own panels. Every
         tab has the title and the easing tabs, so the curve doesn't move
         when you switch. -->
    <div class="c-gradientEditor-rows" :class="{ 'is-inactive': emptyMessage }">
      <section-title />
      <easing-tabs />
      <div class="c-gradientEditor-curve u-aspect--1-1">
        <easing-preview />
        <easing-edit />
      </div>
      <!-- On Steps, the count is all the easing field would show -->
      <slider-field
        v-if="tab === 'steps'"
        title="Steps"
        :value="Number($store.state.gradient.steps.number)"
        :min="minSteps"
        :max="maxSteps"
        @change="$store.commit('setSteps', $event)"
      />
      <easing-field v-else />
      <!-- On Fade and Blur, the strip shows what the curve does, where the
           color space would be: they have no colors to mix -->
      <ramp-preview v-if="$store.state.ramp !== 'gradient'" />
      <select-color-space v-else />
      <!-- Steps set their own stops, two per step: as in the original, the
           stops slider is only on Linear and Curve -->
      <slider-field
        v-if="tab !== 'steps'"
        :title="$store.state.ramp === 'gradient' ? 'Color Stops' : 'Stops'"
        :value="Number($store.state.colorStops)"
        :min="3"
        :max="25"
        @change="setColorStops"
      />
    </div>
  </div>
</template>

<script>
import pluginCall from 'sketch-module-web-view/client'
import { whileMuted, tabOf, loadParams } from './store'
import { startCurveMotion } from './store/motion'

import sectionTitle from './components/section-title.vue'
import rampPreview from './components/ramp-preview.vue'
import selectColorSpace from './components/select-color-space.vue'
import easingEdit from './components/easing-edit.vue'
import easingPreview from './components/easing-preview.vue'
import easingTabs from './components/easing-tabs.vue'
import easingField from './components/easing-field.vue'
import sliderField from './components/slider-field.vue'
import titleBar from './components/title-bar.vue'
import { minSteps, maxSteps } from './components/helpers/timing'
import { RAMPS, rampToShow, withShape } from './components/helpers/ramps'

export default {
  name: 'app',
  components: {
    sectionTitle,
    rampPreview,
    selectColorSpace,
    easingEdit,
    easingPreview,
    easingTabs,
    easingField,
    sliderField,
    titleBar,
  },
  data() {
    return { minSteps, maxSteps, height: 0 }
  },
  created() {
    // The curve moves to the shape the store has
    startCurveMotion(this.$store)
    // The plugin shows the selected layer with setLayer, or says why
    // there's none with showEmpty
    window.showEmpty = reason => {
      this.$store.state.targetId = null
      this.$store.state.empty = reason
    }
    // The tab last clicked in this Sketch session, sent before the first
    // setLayer
    window.setLastRamp = ramp => {
      this.$store.state.lastRamp = ramp
    }
    // The layer's ramps. A reload of the same layer keeps the tab; another
    // layer picks one (see rampToShow).
    window.setLayer = (json, layerId) => {
      const state = this.$store.state
      const { ramps, blurUniform } = JSON.parse(json)
      const layerChanged = layerId !== state.targetId
      state.targetId = layerId
      state.empty = null
      state.ramps = ramps
      state.blurUniform = !!blurUniform
      state.ramp = rampToShow({
        ramps,
        blurUniform: state.blurUniform,
        current: state.ramp,
        lastClicked: state.lastRamp,
        layerChanged,
      })
      // A ramp the layer lacks has nothing to load: the editor is dimmed
      if (ramps[state.ramp]) {
        whileMuted(() => this.loadParams(ramps[state.ramp]))
      }
    }
    // Only the layer's size or gradient direction changed: that's only what
    // the copy menu writes, so the editor isn't reloaded
    window.setRampShapes = shapes => {
      const state = this.$store.state
      state.shape = shapes[state.ramp] || null
      // So that a tab you come back to has the new shape too
      RAMPS.forEach(ramp => {
        state.ramps[ramp] = withShape(state.ramps[ramp], shapes[ramp])
      })
    }
    // The plugin says when the panel stops or starts being the active
    // window. As in Sketch's panels, every accent turns grey while it isn't,
    // and a field being typed in stays so, marked for its grey ring. Back
    // to active, the fields hear panelactive, to finish an edit that lost
    // its focus meanwhile.
    window.setPanelActive = active => {
      document.documentElement.classList.toggle('is-panelInactive', !active)
      document.querySelectorAll('.is-focusInactive').forEach(el => {
        el.classList.remove('is-focusInactive')
      })
      const field = document.activeElement
      if (!active && field && field.tagName === 'INPUT') {
        field.classList.add('is-focusInactive')
      }
      if (active) window.dispatchEvent(new Event('panelactive'))
    }
  },
  // The window is as tall as the panel: its height changes with the tab
  mounted() {
    this.fitWindow()
  },
  updated() {
    this.fitWindow()
  },
  computed: {
    tab() {
      return tabOf(this.$store.state)
    },
    emptyMessage() {
      return (
        {
          none: 'Select a layer with a gradient fill',
          multiple: 'Select a single layer',
        }[this.$store.state.empty] || this.$store.getters.missing
      )
    },
  },
  methods: {
    fitWindow() {
      const height = Math.ceil(this.$el.getBoundingClientRect().height)
      if (height !== this.height) {
        this.height = height
        pluginCall('setHeight', height)
      }
    },
    setColorStops(stops) {
      this.$store.state.colorStops = stops
      this.$store.commit('updateLayerName')
    },
    loadParams(paramsAsString) {
      loadParams(this.$store.state, paramsAsString)
    },
  },
}
</script>

<style>
.c-gradientEditor {
  /* As tall as its content: the window follows it */
  width: 100vw;
  /* Sketch's panels inset their content 15 pt */
  padding: 0 15px 15px;
  position: relative;
}

/* With no gradient layer to edit: dim the controls and say why */
.is-inactive {
  opacity: 0.3;
  pointer-events: none;
}

.c-gradientEditor-empty {
  position: absolute;
  top: 46px;
  right: 0;
  bottom: 0;
  left: 0;
  z-index: 1;
  display: flex;
  align-items: center;
  justify-content: center;
  color: var(--color-label);
  font: 600 13px -apple-system;
}

.c-gradientEditor-rows {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

/* The easing tabs are 135 pt wide on their own; here they span the row */
.c-gradientEditor-rows > .c-easingTabs {
  width: 100%;
}

/* The curve fills the panel's width; 4 pt more space under it sets it
   apart from the settings it shares with every tab */
.c-gradientEditor-curve {
  position: relative;
  margin-bottom: 4px;
}
</style>
