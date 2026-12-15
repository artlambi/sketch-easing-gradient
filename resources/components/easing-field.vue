<template>
  <!-- The easing as CSS writes it, on every tab: its name, and the numbers
       it stands for. Type or paste an easing to set it, such as
       cubic-bezier(.4, 0, .2, 1), ease-out, steps(4) or just four numbers;
       the panel switches to that easing's tab. -->
  <div class="c-easingField">
    <input
      ref="input"
      class="u-input c-easingField-input"
      :class="{ 'is-editing': editing }"
      type="text"
      aria-label="Easing"
      spellcheck="false"
      autocomplete="off"
      :value="editing ? text.css : ''"
      @mousedown="clicked = !editing"
      @focus="edit"
      @mouseup="keepSelection"
      @blur="commit"
      @keydown.enter.prevent="$event.target.blur()"
      @keydown.esc.prevent="cancel"
    />
    <div
      v-if="!editing"
      class="c-easingField-display"
      aria-hidden="true"
    >
      <span class="c-easingField-name">{{ text.name }}</span>
      <span class="c-easingField-numbers">{{ text.numbers }}</span>
    </div>
  </div>
</template>

<script>
import { easingText, parseTiming } from './helpers/timing'

export default {
  data() {
    return { editing: false, cancelled: false, clicked: false }
  },
  computed: {
    text() {
      return easingText(this.$store.state)
    },
  },
  methods: {
    // All of it selected, so what you type or paste replaces it
    edit() {
      this.editing = true
      this.cancelled = false
      this.$nextTick(() => this.$refs.input.select())
    },
    // The click that focused the field would put the caret where it let go
    keepSelection(event) {
      if (!this.clicked) return
      this.clicked = false
      event.preventDefault()
      this.$refs.input.select()
    },
    // Sets what was typed, if it's an easing; otherwise the field goes back
    // to the current one
    commit(event) {
      const { value } = event.target
      this.editing = false
      this.clicked = false
      if (this.cancelled || value === this.text.css) return
      const timing = parseTiming(value)
      if (timing) this.$store.commit('setTiming', timing)
    },
    cancel() {
      this.cancelled = true
      this.$refs.input.blur()
    },
  },
}
</script>

<style>
.c-easingField {
  position: relative;
}

.c-easingField .c-easingField-input {
  padding: 0 8px;
  color: transparent;
  cursor: text;
  font-variant-numeric: tabular-nums;
}

.c-easingField .c-easingField-input.is-editing {
  color: var(--color-label);
}

.c-easingField-display {
  position: absolute;
  top: 0;
  right: 8px;
  left: 8px;
  display: flex;
  justify-content: space-between;
  gap: 8px;
  overflow: hidden;
  font: 11px/25px -apple-system;
  font-variant-numeric: tabular-nums;
  white-space: nowrap;
  pointer-events: none;
}

.c-easingField-name {
  color: var(--color-label);
}

.c-easingField-numbers {
  color: var(--color-label-secondary);
}
</style>
