<script setup lang="ts">
defineProps<{ step: number }>();
const lots = [
  ["Estoque de março", "Concluído", "good", "Todas as notas analisadas."],
  ["Estoque de abril", "Aguardando", "wait", "Um fundo ainda sem regras."],
  ["Estoque de maio", "Em análise", "wait", "Resultados parciais disponíveis."],
] as const;
const reasons = [
  ["Prazo acima do máximo", 12, "100%"],
  ["Valor abaixo do mínimo", 7, "58%"],
  ["Nota duplicada", 3, "25%"],
] as const;
const bars = [38, 62, 100, 74, 48, 30];
</script>
<template>
  <!-- Decorative drawing of each screen: the step text says the same. -->
  <div class="art" aria-hidden="true">
    <template v-if="step === 0">
      <h4>Importar recebíveis</h4>
      <div class="file">
        <q-icon name="table_view" />
        <p>
          estoque.xlsx
          <i><u style="width: 100%" /></i>
        </p>
        <q-icon name="check_circle" class="ok" />
      </div>
      <div class="file">
        <q-icon name="description" />
        <p>
          estoque-complementar.csv
          <i><u class="fill" style="width: 72%" /></i>
        </p>
        <span>72%</span>
      </div>
      <div class="action">Iniciar análise</div>
    </template>
    <template v-else-if="step === 1">
      <h4>Regras do fundo</h4>
      <div class="line">
        Valor mínimo
        <b>R$ 100,00</b>
        <em class="on" />
      </div>
      <div class="line">
        Prazo máximo
        <b>180 dias</b>
        <em class="on" />
      </div>
      <div class="line">
        Concentração por sacado
        <b>10%</b>
        <em class="on" />
      </div>
      <div class="line off">
        Prazo mínimo
        <b>30 dias</b>
        <em />
      </div>
      <div class="line total">
        Taxa de desconto
        <b>2% ao mês</b>
      </div>
    </template>
    <template v-else-if="step === 2">
      <h4>Resultados da análise</h4>
      <div class="result">
        <b>R$ 10.000,00</b>
        <span class="tag good">Aprovado</span>
        <p>Líquido de R$ 9.800,00</p>
      </div>
      <div class="result">
        <b>R$ 7.200,00</b>
        <span class="tag bad">Recusado</span>
        <p>Vence em 210 dias; o limite do fundo é 180.</p>
      </div>
      <div class="result">
        <b>R$ 80,00</b>
        <span class="tag bad">Recusado</span>
        <p>O valor mínimo do fundo é R$ 100,00.</p>
      </div>
    </template>
    <template v-else-if="step === 4">
      <h4>Histórico de lotes</h4>
      <div v-for="lot in lots" :key="lot[0]" class="result">
        <b>{{ lot[0] }}</b>
        <span class="tag" :class="lot[2]">{{ lot[1] }}</span>
        <p>{{ lot[3] }}</p>
      </div>
    </template>
    <template v-else-if="step === 5">
      <h4>Por que foram recusadas</h4>
      <div v-for="reason in reasons" :key="reason[0]" class="reason">
        <p>
          {{ reason[0] }}
          <b>{{ reason[1] }} notas</b>
        </p>
        <i><u class="fill" :style="{ width: reason[2] }" /></i>
      </div>
    </template>
    <template v-else>
      <h4>Quanto vou receber</h4>
      <div class="big">R$ 27.728,00</div>
      <p class="sub">R$ 1.172,00 de desconto em 4 notas aprovadas</p>
      <div class="cols">
        <i
          v-for="(h, i) in bars"
          :key="i"
          :style="{ height: h + '%', animationDelay: i * 70 + 'ms' }"
        />
      </div>
      <p class="sub">Vencimentos por mês</p>
    </template>
  </div>
</template>
<style scoped>
.art {
  width: 100%;
  min-height: 390px;
  padding: clamp(20px, 3vw, 36px);
  border-radius: 20px;
  background: #fffdf7;
  color: #193c32;
  font-size: 15px;
  box-shadow: 0 18px 0 -8px #0d261f40;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 12px;
}
h4 {
  margin: 0 0 8px;
  font:
    600 22px/1.2 Syne,
    sans-serif;
}
p {
  margin: 0;
}
.file,
.line,
.result {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px 16px;
  border-radius: 12px;
  background: #eef2e2;
}
.file p {
  flex: 1;
  min-width: 0;
  overflow-wrap: anywhere;
}
.file .q-icon {
  font-size: 26px;
}
.file p i,
.reason i {
  display: block;
  height: 6px;
  margin-top: 8px;
  border-radius: 6px;
  background: #cfdac3;
  overflow: hidden;
}
.file u,
.reason u {
  display: block;
  height: 100%;
  background: #14735a;
}
.fill {
  transform-origin: left;
  animation: grow-x 1.2s ease-out;
}
.ok {
  color: #14735a;
}
.action {
  align-self: flex-start;
  margin-top: 8px;
  padding: 12px 20px;
  border-radius: 8px;
  background: #193c32;
  color: #fff;
  font-weight: 600;
}
.line b {
  margin-left: auto;
  white-space: nowrap;
}
.line em {
  flex: none;
  width: 38px;
  height: 22px;
  border-radius: 22px;
  background: #b9c4b3;
  position: relative;
}
.line em::after {
  content: "";
  position: absolute;
  inset: 3px auto 3px 3px;
  width: 16px;
  border-radius: 50%;
  background: #fff;
}
.line .on {
  background: #14735a;
}
.line .on::after {
  transform: translateX(16px);
}
.off {
  color: #66776c;
}
.total {
  background: #193c32;
  color: #fff;
}
.result {
  flex-wrap: wrap;
  justify-content: space-between;
}
.result p {
  width: 100%;
  margin-top: -6px;
  color: #4b6156;
}
.tag {
  padding: 3px 10px;
  border-radius: 6px;
  font-size: 13px;
  font-weight: 600;
}
.good {
  background: #cfe59f;
}
.wait {
  background: #ffe08a;
}
.reason p {
  display: flex;
  justify-content: space-between;
  gap: 16px;
}
.reason i {
  height: 18px;
  margin-bottom: 14px;
}
.bad {
  background: #f0b49c;
  color: #4d1c10;
}
.big {
  font:
    600 clamp(34px, 4.4vw, 52px) / 1.05 Syne,
    sans-serif;
  letter-spacing: -1.5px;
}
.sub {
  color: #4b6156;
}
.cols {
  display: flex;
  align-items: flex-end;
  gap: 8px;
  height: 130px;
  margin-top: 12px;
}
.cols i {
  flex: 1;
  border-radius: 5px 5px 0 0;
  background: #14735a;
  transform-origin: bottom;
  animation: grow-y 0.7s ease-out backwards;
}
@keyframes grow-x {
  from {
    transform: scaleX(0);
  }
}
@keyframes grow-y {
  from {
    transform: scaleY(0);
  }
}
@media (prefers-reduced-motion: reduce) {
  .fill,
  .cols i {
    animation: none;
  }
}
</style>
