<script setup lang="ts">
export interface BarItem {
  key: string;
  label: string;
  value: string;
  note: string;
  /** Decimal string from the API; only sets the bar width. */
  percent: string | null;
}
defineProps<{ items: BarItem[]; selectable?: boolean; active?: string }>();
defineEmits<{ select: [key: string] }>();
const width = (v: string | null) =>
  `${Math.min(100, Math.max(0, Number(v ?? 0)))}%`;
</script>
<template>
  <ul class="bar-list">
    <li v-for="item in items" :key="item.key">
      <component
        :is="selectable ? 'button' : 'div'"
        class="bar-row"
        :class="{ 'bar-active': active === item.key }"
        :type="selectable ? 'button' : undefined"
        :aria-pressed="selectable ? active === item.key : undefined"
        @click="selectable && $emit('select', item.key)"
      >
        <span class="bar-head">
          <span class="bar-label">{{ item.label }}</span>
          <strong>{{ item.value }}</strong>
        </span>
        <span class="bar-track" aria-hidden="true">
          <span class="bar-fill" :style="{ width: width(item.percent) }" />
        </span>
        <span class="bar-note">{{ item.note }}</span>
      </component>
    </li>
  </ul>
</template>
<style scoped>
.bar-list {
  list-style: none;
  margin: 0;
  padding: 12px;
}
.bar-row {
  display: block;
  width: 100%;
  padding: 10px 12px;
  border: 0;
  border-radius: 8px;
  background: none;
  font: inherit;
  color: inherit;
  text-align: left;
}
button.bar-row {
  cursor: pointer;
}
button.bar-row:hover,
.bar-active {
  background: #f1f6f1;
}
.bar-row:focus-visible {
  outline: 2px solid #14735a;
}
.bar-head {
  display: flex;
  justify-content: space-between;
  gap: 16px;
  font-size: 13px;
}
.bar-head strong {
  white-space: nowrap;
  font-weight: 600;
  color: #193c32;
}
.bar-label {
  overflow-wrap: anywhere;
}
.bar-track {
  display: block;
  height: 8px;
  margin: 8px 0 6px;
  background: #e6efe9;
  border-radius: 0 4px 4px 0;
}
.bar-fill {
  display: block;
  height: 100%;
  background: #14735a;
  border-radius: 0 4px 4px 0;
}
.bar-note {
  font-size: 11px;
  color: #667267;
}
</style>
