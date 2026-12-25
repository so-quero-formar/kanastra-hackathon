<script setup lang="ts">
import { computed, ref } from "vue";
import type { DTO } from "../api/client";
import { count, money, monthLabel, percent } from "../utils";
const props = defineProps<{ months: DTO<"VencimentoCedenteDTO">[] }>();
const LIMIT = 12;
const all = ref(false);
const visible = computed(() =>
  all.value ? props.months : props.months.slice(0, LIMIT),
);
// Shares come ready from the API; Number() only scales the drawing.
const top = computed(() =>
  Math.max(...visible.value.map((m) => Number(m.percentual_aprovado ?? 0)), 0),
);
const height = (m: DTO<"VencimentoCedenteDTO">) =>
  top.value
    ? `${Math.max(0, Number(m.percentual_aprovado ?? 0) / top.value) * 100}%`
    : "0";
const cap = (v: string | null) => {
  const share = Number(v ?? 0);
  return share > 0 && share < 1 ? "<1%" : `${Math.round(share)}%`;
};
const summary = (m: DTO<"VencimentoCedenteDTO">) =>
  `${monthLabel(m.mes)}: ${money(m.nominal)}, ${count(m.quantidade, "nota", "notas")}, ${percent(m.percentual_aprovado)} do aprovado`;
</script>
<template>
  <div class="q-pa-lg">
    <div class="chart" role="list" aria-label="Valor aprovado por mês">
      <div
        v-for="m in visible"
        :key="m.mes"
        class="slot"
        role="listitem"
        tabindex="0"
        :aria-label="summary(m)"
      >
        <div class="plot">
          <span v-if="m.quantidade" class="cap">
            {{ cap(m.percentual_aprovado) }}
          </span>
          <div class="column" :style="{ height: height(m) }" />
        </div>
        <span class="month">{{ monthLabel(m.mes) }}</span>
        <q-tooltip>
          <strong>{{ money(m.nominal) }}</strong>
          <br />
          {{ monthLabel(m.mes) }} ·
          {{ count(m.quantidade, "nota", "notas") }}
        </q-tooltip>
      </div>
    </div>
    <q-btn
      v-if="months.length > LIMIT"
      flat
      dense
      class="q-mt-sm"
      :label="all ? 'Ver só 12 meses' : `Ver todos os ${months.length} meses`"
      @click="all = !all"
    />
    <details class="q-mt-md">
      <summary>Ver valores em tabela</summary>
      <q-markup-table flat dense>
        <thead>
          <tr>
            <th class="text-left">Vencimento</th>
            <th class="text-right">Notas</th>
            <th class="text-right">Valor nominal</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="m in months" :key="m.mes">
            <td>{{ monthLabel(m.mes) }}</td>
            <td class="text-right">
              {{ m.quantidade.toLocaleString("pt-BR") }}
            </td>
            <td class="text-right">{{ money(m.nominal) }}</td>
          </tr>
        </tbody>
      </q-markup-table>
    </details>
  </div>
</template>
<style scoped>
.chart {
  display: flex;
  overflow-x: auto;
}
.slot {
  flex: 1 0 38px;
  border-radius: 6px;
  text-align: center;
}
.slot:hover,
.slot:focus-visible {
  background: #f1f6f1;
}
.slot:focus-visible {
  outline: 2px solid #14735a;
  outline-offset: -2px;
}
.plot {
  height: 170px;
  padding-top: 22px;
  display: flex;
  flex-direction: column;
  justify-content: flex-end;
  align-items: center;
  border-bottom: 1px solid #dfe5dc;
}
.column {
  width: 22px;
  background: #14735a;
  border-radius: 4px 4px 0 0;
  flex-shrink: 1;
}
.cap {
  font-size: 11px;
  color: #3d5147;
  margin-bottom: 4px;
}
.month {
  display: block;
  padding: 8px 0;
  font-size: 10px;
  color: #667267;
}
summary {
  cursor: pointer;
  font-size: 12px;
  color: #1e5546;
}
</style>
