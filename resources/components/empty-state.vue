<template>
  <!-- Why there's nothing to edit, as Sketch says it in its Prototyping panel
       and its Components view: a grey line icon, a semibold title and a
       hint, centered, in one grey -->
  <div
    class="c-emptyState u-position-cover"
    role="status"
  >
    <!-- An ease curve with hollow ends, drawn like the icons of Sketch's
         own empty states: 40 pt, a round 2.6 pt stroke -->
    <svg
      class="c-emptyState-icon"
      width="40"
      height="40"
      viewBox="0 0 40 40"
      aria-hidden="true"
    >
      <path d="M9.5 31C21 31 19 9 30.5 9" />
      <circle cx="6.5" cy="31" r="2.6" />
      <circle cx="33.5" cy="9" r="2.6" />
    </svg>
    <div class="c-emptyState-title">{{ title }}</div>
    <div class="c-emptyState-hint">{{ hint }}</div>
  </div>
</template>

<script>
export default {
  props: {
    title: { type: String, required: true },
    hint: { type: String, required: true },
  },
}
</script>

<style>
.c-emptyState {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 0 15px;
  text-align: center;
  color: var(--color-empty-text);
}

.c-emptyState-icon {
  margin-bottom: 14px;
  fill: none;
  stroke: var(--color-label);
  stroke-width: 2.6;
  opacity: var(--opacity-empty-icon);
  stroke-linecap: round;
}

/* Sketch's empty-state type: a 13 pt semibold title over a 12 pt hint */
.c-emptyState-title {
  font: 600 13px/16px -apple-system;
}

/* Lines of even length, so no word is left alone on the last one */
.c-emptyState-hint {
  margin-top: 3px;
  font: 400 12px/15px -apple-system;
  text-wrap: balance;
}
</style>
