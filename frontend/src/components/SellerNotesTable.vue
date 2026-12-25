<script setup lang="ts">
import { ref, watch } from "vue";
import { api, type DTO } from "../api/client";
import { useCursor } from "../composables/useCursor";
import { money } from "../utils";
import {
  missingRules,
  refusalLabels,
  resultMessage,
  resultStatus,
} from "../analysisStatus";
import StatusBadge from "./StatusBadge.vue";
import ErrorNotice from "./ErrorNotice.vue";
import CursorNav from "./CursorNav.vue";
import ResultDetailDialog from "./ResultDetailDialog.vue";
const props = defineProps<{
  loteId: string;
  documento: string;
  fundoId?: string;
  revision: number;
}>();
const motivo = defineModel<DTO<"CodigoRecusa">>("motivo");
const situacao = ref<DTO<"SituacaoNota">>();
const selected = ref<DTO<"ResultadoDTO">>();
const { rows, loading, error, next, history, load, forward, back } = useCursor(
  (cursor) =>
    api.notasCedente(props.loteId, props.documento, {
      cursor,
      limit: 20,
      fundo_id: props.fundoId,
      situacao: situacao.value,
      motivo: motivo.value,
    }),
);
// A reason only exists on refused notes, so the two filters move together.
watch(motivo, (value) => {
  if (value) situacao.value = "RECUSADA";
});
watch(situacao, (value) => {
  if (value !== "RECUSADA") motivo.value = undefined;
});
watch(
  () => [props.fundoId, props.revision, situacao.value, motivo.value],
  () => load(true),
  { immediate: true },
);
const situations = [
  { label: "Aprovadas", value: "APROVADA" },
  { label: "Recusadas", value: "RECUSADA" },
  { label: "Aguardando regras do fundo", value: "AGUARDANDO_REGRAS" },
  { label: "Dados inválidos", value: "DADOS_INVALIDOS" },
];
const reasons = Object.entries(refusalLabels).map(([value, label]) => ({
  value,
  label,
}));
const date = (v?: string | null) => v?.split("-").reverse().join("/");
const columns = [
  {
    name: "documento",
    label: "Documento / sacado",
    field: "id",
    align: "left" as const,
  },
  { name: "status", label: "Decisão", field: "id", align: "left" as const },
  {
    name: "vencimento",
    label: "Vencimento",
    field: "id",
    align: "left" as const,
  },
  { name: "nominal", label: "Valor nominal", field: "id" },
  { name: "liquido", label: "Valor líquido", field: "id" },
  { name: "motivos", label: "Motivo", field: "id", align: "left" as const },
  { name: "action", label: "", field: "id" },
];
</script>
<template>
  <section class="surface section-space">
    <div class="surface-head">
      <div>
        <h2>Suas notas</h2>
        <p class="subtitle">Decisão e motivo de cada nota enviada.</p>
      </div>
    </div>
    <div class="filters">
      <q-select
        v-model="situacao"
        outlined
        dense
        clearable
        emit-value
        map-options
        :options="situations"
        label="Situação"
        @clear="situacao = undefined"
      />
      <q-select
        v-model="motivo"
        outlined
        dense
        clearable
        emit-value
        map-options
        :options="reasons"
        label="Motivo de recusa"
        @clear="motivo = undefined"
      />
    </div>
    <ErrorNotice :error="error">
      <q-btn flat label="Tentar novamente" @click="load(true)" />
    </ErrorNotice>
    <q-table
      flat
      :rows="rows"
      :columns="columns"
      row-key="id"
      :loading="loading"
      hide-bottom
      :pagination="{ rowsPerPage: 0 }"
    >
      <template #no-data>
        <div class="empty full-width" role="status">
          {{
            loading
              ? "Carregando notas…"
              : error
                ? "Não foi possível carregar as notas."
                : "Nenhuma nota corresponde aos filtros selecionados."
          }}
        </div>
      </template>
      <template #body-cell-documento="p">
        <q-td :props="p">
          <div class="table-primary">
            {{ p.row.dados_originais.NU_DOCUMENTO ?? "Não informado" }}
          </div>
          <div class="table-secondary">
            {{ p.row.dados_originais.NOME_SACADO }}
          </div>
        </q-td>
      </template>
      <template #body-cell-status="p">
        <q-td :props="p"><StatusBadge :status="resultStatus(p.row)" /></q-td>
      </template>
      <template #body-cell-vencimento="p">
        <q-td :props="p">
          {{
            date(p.row.titulo?.data_vencimento_original) ??
            p.row.dados_originais.DATA_VENCIMENTO_ORIGINAL ??
            "—"
          }}
        </q-td>
      </template>
      <template #body-cell-nominal="p">
        <q-td :props="p">
          {{
            p.row.titulo
              ? money(p.row.titulo.valor_nominal)
              : (p.row.dados_originais.VALOR_NOMINAL ?? "—")
          }}
        </q-td>
      </template>
      <template #body-cell-liquido="p">
        <q-td :props="p" class="table-primary">
          {{ p.row.status === "APROVADO" ? money(p.row.valor_liquido) : "—" }}
        </q-td>
      </template>
      <template #body-cell-motivos="p">
        <q-td :props="p" class="reason-cell">
          <template v-if="p.row.motivos.length">
            <div v-for="m in p.row.motivos" :key="m.codigo">
              {{ refusalLabels[m.codigo as DTO<"CodigoRecusa">] }}
            </div>
          </template>
          <template v-else-if="missingRules(p.row)">
            Aguardando as regras do fundo
          </template>
          <template v-else-if="p.row.status !== 'APROVADO'">
            {{ resultMessage(p.row) }}
          </template>
          <template v-else>—</template>
        </q-td>
      </template>
      <template #body-cell-action="p">
        <q-td :props="p">
          <q-btn
            flat
            round
            icon="open_in_new"
            :aria-label="`Detalhar nota ${p.row.dados_originais.NU_DOCUMENTO ?? p.row.linha}`"
            @click="selected = p.row"
          />
        </q-td>
      </template>
    </q-table>
    <CursorNav
      :next="next"
      :depth="history.length"
      :loading="loading"
      @back="back"
      @next="forward"
    />
  </section>
  <ResultDetailDialog :result="selected" @close="selected = undefined" />
</template>
<style scoped>
.reason-cell {
  white-space: normal;
  min-width: 220px;
}
</style>
