<script setup lang="ts">
import type { DTO } from "../api/client";
import { refusalLabels, resultStatus } from "../analysisStatus";
import { label, money } from "../utils";
import StatusBadge from "./StatusBadge.vue";
defineProps<{ result?: DTO<"ResultadoDTO"> }>();
defineEmits<{ close: [] }>();
</script>
<template>
  <q-dialog :model-value="!!result" @update:model-value="$emit('close')">
    <q-card v-if="result" style="width: 680px; max-width: 95vw">
      <q-card-section class="row items-center">
        <h2>Detalhe do recebível</h2>
        <q-space />
        <q-btn
          flat
          round
          icon="close"
          v-close-popup
          aria-label="Fechar detalhe"
        />
      </q-card-section>
      <q-card-section>
        <StatusBadge :status="resultStatus(result)" />
        <p class="q-mt-md">
          Linha {{ result.linha }} · sequência {{ result.sequencia }}
        </p>
        <h3 v-if="result.motivos.length">
          Requisitos não atendidos ({{ result.motivos.length }})
        </h3>
        <div v-for="m in result.motivos" :key="m.codigo" class="q-mb-md">
          <strong>{{ refusalLabels[m.codigo] }}</strong>
          <p>{{ m.mensagem }}</p>
          <small>
            Observado: {{ m.valor_observado ?? "—" }} · Limite:
            {{ m.limite_aplicado ?? "—" }}
          </small>
        </div>
        <p
          v-for="(e, i) in result.erros_dados"
          :key="i"
          :class="{ 'text-negative': e.codigo === 'FUNDO_SEM_REGRAS' }"
        >
          {{ e.campo }}: {{ e.mensagem }}
        </p>
        <div class="detail-grid">
          <div>
            <dt>Desconto</dt>
            <dd>{{ money(result.desconto) }}</dd>
          </div>
          <div>
            <dt>Valor líquido</dt>
            <dd>{{ money(result.valor_liquido) }}</dd>
          </div>
        </div>
        <h3 class="q-mt-lg">Dados originais</h3>
        <dl class="detail-grid">
          <div v-for="(value, key) in result.dados_originais" :key="key">
            <dt>{{ label(key) }}</dt>
            <dd>{{ value ?? "—" }}</dd>
          </div>
        </dl>
      </q-card-section>
    </q-card>
  </q-dialog>
</template>
