<script setup lang="ts">
import { computed, nextTick, onMounted, ref, shallowRef } from "vue";
import { useRoute, useRouter } from "vue-router";
import { api, ApiError, storagePrefix, type DTO } from "../api/client";
import { cnpj, count, money, percent } from "../utils";
import { refusalLabels } from "../analysisStatus";
import StatusBadge from "../components/StatusBadge.vue";
import ErrorNotice from "../components/ErrorNotice.vue";
import BarList from "../components/BarList.vue";
import MonthColumns from "../components/MonthColumns.vue";
import SellerNotesTable from "../components/SellerNotesTable.vue";
const route = useRoute(),
  router = useRouter(),
  sellerKey = `${storagePrefix}cedente`;
const param = (v: unknown) => (typeof v === "string" && v ? v : undefined);
const lotId = ref(param(route.query.lote)),
  sellerId = ref(param(route.query.cedente)),
  fundId = ref<string>(),
  motivo = ref<DTO<"CodigoRecusa">>(),
  lots = shallowRef<DTO<"LoteResumoDTO">[]>([]),
  sellers = shallowRef<DTO<"CedenteDTO">[]>([]),
  panel = shallowRef<DTO<"PainelCedenteResponse">>(),
  error = shallowRef<unknown>(null),
  loading = ref(true),
  missing = ref(false),
  revision = ref(0),
  notesSection = ref<HTMLElement>();
let generation = 0;
async function load() {
  if (!lotId.value || !sellerId.value) return;
  const run = ++generation;
  loading.value = true;
  error.value = null;
  try {
    const result = await api.painelCedente(
      lotId.value,
      sellerId.value,
      fundId.value,
    );
    if (run !== generation) return;
    panel.value = result;
    revision.value++;
    localStorage.setItem(sellerKey, sellerId.value);
  } catch (e) {
    if (run !== generation) return;
    // The remembered company may simply not be part of this lot.
    if (e instanceof ApiError && e.status === 404 && !route.query.cedente) {
      sellerId.value = undefined;
      missing.value = true;
    } else error.value = e;
  } finally {
    if (run === generation) loading.value = false;
  }
}
async function start() {
  loading.value = true;
  error.value = null;
  try {
    lots.value = (await api.lotes({ limit: 50 })).itens.filter(
      (l) => l.linhas_processadas > 0,
    );
    lotId.value ??= lots.value[0]?.id;
    sellerId.value ??= localStorage.getItem(sellerKey) ?? undefined;
    await load();
  } catch (e) {
    error.value = e;
  } finally {
    loading.value = false;
  }
}
onMounted(start);
function open(lote?: string, cedente?: string) {
  void router.replace({ path: "/painel", query: { lote, cedente } });
}
function chooseSeller(documento: string) {
  localStorage.setItem(sellerKey, documento);
  open(lotId.value, documento);
}
async function findSellers(
  search: string,
  update: (fn: () => void) => void,
  abort: () => void,
) {
  if (!lotId.value) return abort();
  try {
    const page = await api.cedentes(lotId.value, {
      busca: search.trim() || undefined,
      limit: 50,
    });
    update(() => (sellers.value = page.itens));
  } catch (e) {
    error.value = e;
    abort();
  }
}
function filterFund(id?: string) {
  fundId.value = fundId.value === id ? undefined : id;
  void load();
}
async function filterReason(code: string) {
  motivo.value =
    motivo.value === code ? undefined : (code as DTO<"CodigoRecusa">);
  await nextTick();
  if (motivo.value) notesSection.value?.scrollIntoView({ behavior: "smooth" });
}
const lotOptions = computed(() =>
  lots.value.map((l) => ({ label: l.nome, value: l.id })),
);
const sellerOptions = computed(() =>
  sellers.value.map((s) => ({
    label: s.nome,
    value: s.documento,
    note: `${cnpj(s.documento)} · ${count(s.notas, "nota", "notas")}`,
  })),
);
const fundOptions = computed(() =>
  (panel.value?.fundos ?? []).map((f) => ({
    label: f.fundo.nome,
    value: f.fundo.id,
  })),
);
const groups = computed(() => {
  const r = panel.value?.resumo;
  return r
    ? [
        { label: "Aprovadas", icon: "check_circle_outline", ...r.aprovadas },
        { label: "Recusadas", icon: "block", ...r.recusadas },
        {
          label: "Aguardando regras",
          icon: "hourglass_empty",
          ...r.aguardando_regras,
        },
        {
          label: "Dados inválidos",
          icon: "error_outline",
          ...r.dados_invalidos,
        },
      ]
    : [];
});
const reasonBars = computed(() =>
  (panel.value?.motivos ?? []).map((m) => ({
    key: m.codigo,
    label: refusalLabels[m.codigo],
    value: money(m.nominal),
    percent: m.percentual_recusado,
    note: `${count(m.quantidade, "nota", "notas")} · ${percent(m.percentual_recusado)} do valor recusado`,
  })),
);
const debtorBars = computed(() =>
  (panel.value?.sacados ?? []).map((s) => ({
    key: s.raiz_cnpj,
    label: s.nome,
    value: percent(s.percentual_aprovado),
    percent: s.percentual_aprovado,
    note:
      `Enviado ${money(s.enviadas.nominal)} · aprovado ${money(s.aprovadas.nominal)}` +
      (s.recusadas_concentracao.quantidade
        ? ` · ${money(s.recusadas_concentracao.nominal)} recusado pelo limite do sacado`
        : ""),
  })),
);
</script>
<template>
  <div class="page-heading">
    <div>
      <div class="eyebrow">CEDENTE / PAINEL</div>
      <h1>{{ panel?.cedente.nome ?? "Painel do cedente" }}</h1>
      <p class="subtitle">
        {{
          panel
            ? `CNPJ ${cnpj(panel.cedente.documento)}`
            : "Quanto você vai receber, por que notas foram recusadas e quando elas vencem."
        }}
      </p>
    </div>
    <q-btn
      v-if="panel"
      flat
      icon="refresh"
      label="Atualizar"
      :loading="loading"
      @click="load"
    />
  </div>
  <div class="surface filters">
    <q-select
      class="seller-field"
      outlined
      dense
      use-input
      hide-selected
      fill-input
      input-debounce="250"
      emit-value
      map-options
      :model-value="
        panel
          ? { label: panel.cedente.nome, value: panel.cedente.documento }
          : null
      "
      :options="sellerOptions"
      :disable="!lotId"
      label="Empresa (nome ou CNPJ)"
      @filter="findSellers"
      @update:model-value="chooseSeller"
    >
      <template #option="{ opt, itemProps }">
        <q-item v-bind="itemProps">
          <q-item-section>
            <q-item-label>{{ opt.label }}</q-item-label>
            <q-item-label caption>{{ opt.note }}</q-item-label>
          </q-item-section>
        </q-item>
      </template>
      <template #no-option>
        <q-item>
          <q-item-section>
            Nenhuma empresa encontrada neste lote.
          </q-item-section>
        </q-item>
      </template>
    </q-select>
    <q-select
      outlined
      dense
      emit-value
      map-options
      :model-value="lotId"
      :options="lotOptions"
      :display-value="
        lots.find((l) => l.id === lotId)?.nome ?? panel?.lote_nome ?? ''
      "
      label="Lote"
      @update:model-value="(id: string) => open(id, sellerId)"
    />
    <q-select
      v-if="fundOptions.length > 1"
      class="fund-field"
      outlined
      dense
      clearable
      emit-value
      map-options
      :model-value="fundId"
      :options="fundOptions"
      label="Fundo"
      @update:model-value="(id: string | null) => filterFund(id ?? fundId)"
    />
  </div>
  <p class="subtitle demo-note">
    Ambiente de demonstração, sem login: qualquer pessoa com acesso pode
    consultar qualquer empresa.
  </p>
  <ErrorNotice :error="error">
    <q-btn flat label="Tentar novamente" @click="start" />
  </ErrorNotice>
  <div
    v-if="!panel && !error"
    class="surface section-space empty"
    role="status"
  >
    <template v-if="loading">Carregando o painel…</template>
    <template v-else-if="!lotId">
      Ainda não há notas analisadas. O painel aparece depois da primeira
      análise.
    </template>
    <template v-else-if="missing">
      A última empresa consultada não tem notas neste lote. Escolha outra
      empresa ou outro lote.
    </template>
    <template v-else>Escolha sua empresa para ver o resultado.</template>
  </div>
  <div
    v-if="panel"
    class="section-space"
    :class="{ reloading: loading }"
    :aria-busy="loading"
  >
    <section class="hero receive">
      <div>
        <div class="eyebrow">QUANTO VOU RECEBER</div>
        <div class="receive-value">{{ money(panel.resumo.total_liquido) }}</div>
        <p>
          Valor líquido de
          {{
            count(
              panel.resumo.aprovadas.quantidade,
              "nota aprovada",
              "notas aprovadas",
            )
          }}, já com o desconto.
        </p>
        <StatusBadge v-if="!panel.resumo.definitivo" status="PARCIAL" />
      </div>
      <dl>
        <div>
          <dt>Nominal aprovado</dt>
          <dd>{{ money(panel.resumo.aprovadas.nominal) }}</dd>
        </div>
        <div>
          <dt>Desconto</dt>
          <dd>{{ money(panel.resumo.total_desconto) }}</dd>
        </div>
        <div>
          <dt>Taxa de aprovação</dt>
          <dd>{{ percent(panel.resumo.taxa_aprovacao) }}</dd>
        </div>
      </dl>
    </section>
    <q-banner v-if="!panel.resumo.definitivo" class="info-banner q-mb-md">
      Valores parciais: a análise deste lote ainda não terminou e os totais
      podem mudar.
    </q-banner>
    <div class="metrics">
      <div v-for="g in groups" :key="g.label" class="metric">
        <div class="metric-label">
          {{ g.label }}
          <q-icon :name="g.icon" size="17px" />
        </div>
        <div class="metric-value">
          {{ g.quantidade.toLocaleString("pt-BR") }}
        </div>
        <div class="metric-note">{{ money(g.nominal) }}</div>
      </div>
    </div>
    <div class="panel-grid">
      <section class="surface">
        <div class="surface-head">
          <div>
            <h2>Por que foi recusado</h2>
            <p class="subtitle">
              Clique em um motivo para ver as notas. Uma nota pode ter mais de
              um motivo, por isso a soma pode passar do total recusado.
            </p>
          </div>
        </div>
        <BarList
          v-if="reasonBars.length"
          :items="reasonBars"
          selectable
          :active="motivo"
          @select="filterReason"
        />
        <div v-else class="empty">Nenhuma nota recusada.</div>
      </section>
      <section class="surface">
        <div class="surface-head">
          <div>
            <h2>Quando vence</h2>
            <p class="subtitle">
              Participação de cada mês no valor nominal aprovado.
            </p>
          </div>
        </div>
        <MonthColumns
          v-if="panel.vencimentos.length"
          :months="panel.vencimentos"
        />
        <div v-else class="empty">Nenhuma nota aprovada.</div>
      </section>
    </div>
    <section class="surface section-space">
      <div class="surface-head">
        <div>
          <h2>Por fundo</h2>
          <p class="subtitle">Clique em um fundo para filtrar o painel.</p>
        </div>
      </div>
      <q-markup-table flat>
        <thead>
          <tr>
            <th class="text-left">Fundo</th>
            <th class="text-right">Enviado</th>
            <th class="text-right">Aprovado</th>
            <th class="text-right">Líquido</th>
            <th class="text-right">Aprovação</th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="f in panel.fundos"
            :key="f.fundo.id"
            :class="{ 'fund-active': fundId === f.fundo.id }"
          >
            <td class="fund-name">
              <button
                type="button"
                class="table-primary"
                :aria-pressed="fundId === f.fundo.id"
                @click="filterFund(f.fundo.id)"
              >
                {{ f.fundo.nome }}
              </button>
              <div
                v-if="f.aguardando_regras.quantidade"
                class="table-secondary"
              >
                {{
                  count(
                    f.aguardando_regras.quantidade,
                    "nota aguardando",
                    "notas aguardando",
                  )
                }}
                as regras do fundo
              </div>
            </td>
            <td class="text-right">{{ money(f.enviadas.nominal) }}</td>
            <td class="text-right">{{ money(f.aprovadas.nominal) }}</td>
            <td class="text-right table-primary">
              {{ money(f.total_liquido) }}
            </td>
            <td class="text-right">{{ percent(f.taxa_aprovacao) }}</td>
          </tr>
        </tbody>
      </q-markup-table>
    </section>
    <section class="surface section-space">
      <div class="surface-head">
        <div>
          <h2>Concentração por sacado</h2>
          <p class="subtitle">
            Participação de cada sacado no seu valor aprovado.
            {{
              panel.total_sacados > panel.sacados.length
                ? `Os ${panel.sacados.length} maiores em valor enviado, de ${panel.total_sacados}.`
                : ""
            }}
          </p>
        </div>
      </div>
      <BarList v-if="debtorBars.length" :items="debtorBars" />
      <div v-else class="empty">Nenhum sacado identificado.</div>
    </section>
    <div ref="notesSection">
      <SellerNotesTable
        v-model:motivo="motivo"
        :lote-id="panel.lote_id"
        :documento="panel.cedente.documento"
        :fundo-id="panel.fundo_id ?? undefined"
        :revision="revision"
      />
    </div>
  </div>
</template>
<style scoped>
.filters .seller-field {
  flex: 2 1 280px;
}
.filters .fund-field {
  flex: 1 1 220px;
}
.demo-note {
  margin-top: 10px;
}
.reloading {
  opacity: 0.6;
}
.receive {
  flex-wrap: wrap;
}
.receive-value {
  font-family: Syne, sans-serif;
  font-size: clamp(30px, 5vw, 48px);
  line-height: 1.15;
}
.receive dl {
  display: grid;
  gap: 14px;
  margin: 0;
}
.receive dl div {
  display: flex;
  justify-content: space-between;
  gap: 32px;
  font-size: 13px;
}
.receive dt {
  color: #b9cdbf;
}
.receive dd {
  margin: 0;
  font-weight: 600;
}
.panel-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 24px;
}
.fund-name {
  white-space: normal;
  min-width: 220px;
}
.fund-name button {
  border: 0;
  background: none;
  padding: 0;
  font: inherit;
  font-weight: 600;
  text-align: left;
  cursor: pointer;
}
.fund-name button:hover {
  text-decoration: underline;
}
.fund-active {
  background: #f1f6f1;
}
@media (max-width: 1100px) {
  .panel-grid {
    grid-template-columns: minmax(0, 1fr);
  }
}
</style>
