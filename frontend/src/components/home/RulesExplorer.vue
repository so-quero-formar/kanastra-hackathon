<script setup lang="ts">
import { shallowRef } from "vue";
import { refusalLabels } from "../../analysisStatus";
import { rules, type Rule } from "../../homeContent";

const selected = shallowRef<Rule>(rules[7]!);
</script>
<template>
  <div class="explorer">
    <div class="grid" role="group" aria-label="Escolha uma regra">
      <button
        v-for="rule in rules"
        :key="rule.code"
        type="button"
        :aria-pressed="rule === selected"
        @click="selected = rule"
      >
        <q-icon :name="rule.icon" />
        {{ rule.name }}
      </button>
    </div>
    <div class="detail" aria-live="polite">
      <div :key="selected.code" class="body">
        <h3>{{ selected.name }}</h3>
        <p>{{ selected.text }}</p>
        <dl>
          <div>
            <dt>
              <q-icon name="check" />
              Passa
            </dt>
            <dd>{{ selected.pass }}</dd>
          </div>
          <div class="fail">
            <dt>
              <q-icon name="close" />
              É recusada
            </dt>
            <dd>
              {{ selected.fail }}
              <span>Motivo: {{ refusalLabels[selected.code] }}</span>
            </dd>
          </div>
        </dl>
      </div>
    </div>
  </div>
</template>
<style scoped>
.explorer {
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
  gap: 20px;
}
.grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}
.grid button {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 76px;
  padding: 12px 16px;
  border: 1px solid #54756280;
  border-radius: 14px;
  background: #21493d;
  color: #f8f1e0;
  text-align: left;
  font:
    500 16px/1.3 Inter,
    sans-serif;
  cursor: pointer;
  transition:
    background 0.2s,
    transform 0.2s;
}
.grid button:hover {
  background: #2b5a4b;
  transform: translateY(-2px);
}
.grid button[aria-pressed="true"] {
  background: #cfe59f;
  color: #193c32;
}
.grid .q-icon {
  flex: none;
  font-size: 24px;
}
.detail {
  min-height: 440px;
  padding: clamp(24px, 3vw, 40px);
  border-radius: 20px;
  background: #f8f1e0;
  color: #193c32;
  display: flex;
  align-items: center;
}
.body {
  width: 100%;
  animation: show 0.35s ease-out;
}
h3 {
  margin: 0 0 14px;
  font-size: clamp(26px, 3vw, 38px);
  line-height: 1.1;
  letter-spacing: -1px;
}
p {
  margin: 0 0 24px;
  font-size: 17px;
  line-height: 1.6;
}
dl {
  margin: 0;
  display: grid;
  gap: 10px;
}
dl > div {
  padding: 16px 18px;
  border-radius: 12px;
  background: #d9e8b4;
}
dl .fail {
  background: #f3c4b0;
  color: #4d1c10;
}
dt {
  font-weight: 600;
}
dd {
  margin: 4px 0 0;
  line-height: 1.5;
}
dd span {
  display: block;
  font-size: 14px;
}
@keyframes show {
  from {
    opacity: 0;
    transform: translateY(14px);
  }
}
@media (max-width: 860px) {
  .explorer {
    grid-template-columns: minmax(0, 1fr);
  }
  .detail {
    min-height: 0;
  }
}
@media (max-width: 480px) {
  .grid {
    gap: 8px;
  }
  .grid button {
    padding: 10px 12px;
    gap: 9px;
    font-size: 14px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .body {
    animation: none;
  }
  .grid button {
    transition: none;
  }
}
</style>
