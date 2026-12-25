<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from "vue";
import { refusalLabels } from "../../analysisStatus";
import { sceneChecks, sceneNotes } from "../../homeContent";
import { money } from "../../utils";

// Each tick moves every note one slot: 0 hidden, 1 queue, 2 rules, 3+ decided.
const LAST = sceneNotes.length - 1;
const root = ref<HTMLElement>();
const tick = ref(LAST);
const paused = ref(false);
const still = ref(false);
const slotOf = (index: number, at = tick.value) =>
  (((at - index) % sceneNotes.length) + sceneNotes.length) % sceneNotes.length;

const cards = computed(() =>
  sceneNotes.map((note, index) => {
    const slot = slotOf(index);
    const side = note.refusal ? "refused" : "approved";
    const depth = sceneNotes.filter(
      (other, i) =>
        !!other.refusal === !!note.refusal && slotOf(i) > 2 && slotOf(i) < slot,
    ).length;
    return {
      note,
      place:
        slot === 0
          ? "hidden"
          : slot === 1
            ? "queue"
            : slot === 2
              ? "gate"
              : side,
      side,
      depth,
    };
  }),
);
const current = computed(() => sceneNotes[slotOf(2)]!);
const failedAt = computed(() =>
  sceneChecks.findIndex((c) =>
    current.value.refusal ? c.codes.includes(current.value.refusal) : false,
  ),
);

let timer = 0;
let visible = true;
let observer: IntersectionObserver | undefined;
function sync() {
  clearInterval(timer);
  timer = 0;
  if (!paused.value && !still.value && visible && !document.hidden)
    timer = window.setInterval(() => tick.value++, 2600);
}
function toggle() {
  paused.value = !paused.value;
  sync();
}
onMounted(() => {
  still.value = matchMedia("(prefers-reduced-motion: reduce)").matches;
  observer = new IntersectionObserver(([entry]) => {
    visible = !!entry?.isIntersecting;
    sync();
  });
  observer.observe(root.value!);
  document.addEventListener("visibilitychange", sync);
});
onBeforeUnmount(() => {
  clearInterval(timer);
  observer?.disconnect();
  document.removeEventListener("visibilitychange", sync);
});
</script>
<template>
  <div ref="root" class="scene-wrap" :data-tick="tick">
    <p class="sr-only">
      Exemplo ilustrativo: notas passam pelas regras do fundo. As aprovadas
      mostram o valor líquido a receber e as recusadas mostram o motivo.
    </p>
    <div class="scene" aria-hidden="true">
      <svg class="rails" viewBox="0 0 100 100" preserveAspectRatio="none">
        <path d="M50 0V45M50 45C50 62 25 56 25 74M50 45C50 62 75 56 75 74" />
      </svg>
      <div class="tray tray-approved"><b>Aprovadas</b></div>
      <div class="tray tray-refused"><b>Recusadas</b></div>
      <div class="gate">
        <strong>Regras do fundo</strong>
        <div :key="tick" class="checks">
          <span
            v-for="(check, i) in sceneChecks"
            :key="check.label"
            :class="{ failed: i === failedAt }"
            :style="{ animationDelay: `${650 + i * 170}ms` }"
          >
            <q-icon :name="i === failedAt ? 'close' : 'check'" />
            {{ check.label }}
          </span>
        </div>
      </div>
      <article
        v-for="(card, i) in cards"
        :key="i"
        class="note"
        :class="[`at-${card.place}`, `is-${card.side}`]"
        :style="{ '--depth': card.depth, zIndex: 9 - card.depth }"
      >
        <header>
          <span>{{ card.note.type }}</span>
          <span>{{ card.note.days }} dias</span>
        </header>
        <strong>{{ money(card.note.nominal) }}</strong>
        <footer>
          <span v-if="card.note.net">
            Recebe
            <b>{{ money(card.note.net) }}</b>
          </span>
          <span v-else-if="card.note.refusal">
            {{ refusalLabels[card.note.refusal] }}
          </span>
        </footer>
      </article>
    </div>
    <div class="scene-foot">
      <span>Exemplo ilustrativo</span>
      <button v-if="!still" type="button" @click="toggle">
        <q-icon :name="paused ? 'play_arrow' : 'pause'" />
        {{ paused ? "Continuar animação" : "Pausar animação" }}
      </button>
    </div>
  </div>
</template>
<style scoped>
.scene-wrap {
  width: 100%;
  max-width: 580px;
  margin-inline: auto;
}
.scene {
  --queue: 5cqw;
  --mid: 35cqw;
  --land: 72cqw;
  container-type: inline-size;
  position: relative;
  aspect-ratio: 1 / 1.04;
  overflow: hidden;
}
.rails {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}
.rails path {
  fill: none;
  stroke: #6f9079;
  stroke-width: 1.5;
  stroke-dasharray: 2 7;
  vector-effect: non-scaling-stroke;
}
.tray {
  position: absolute;
  bottom: 0;
  width: 48.5%;
  height: 34%;
  border-radius: 18px;
  display: flex;
  align-items: flex-end;
  justify-content: center;
  padding-bottom: 2.4cqw;
  font-size: clamp(13px, 2.8cqw, 16px);
}
.tray-approved {
  left: 0;
  background: #cfe59f;
  color: #193c32;
}
.tray-refused {
  right: 0;
  background: #f0b49c;
  color: #4d1c10;
}
.gate {
  position: absolute;
  z-index: 12;
  top: 33%;
  left: 0;
  right: 0;
  padding: 2.4cqw 3cqw;
  border-radius: 18px;
  background: #0d261f;
  border: 1px solid #547562;
  text-align: center;
}
.gate strong {
  font:
    600 clamp(14px, 3.1cqw, 18px) / 1.2 Syne,
    sans-serif;
  color: #f8f1e0;
}
.checks {
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: 6px;
  margin-top: 10px;
}
.checks span {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 4px 9px;
  border-radius: 99px;
  font-size: clamp(11px, 2.3cqw, 13px);
  font-weight: 500;
  background: #cfe59f;
  color: #193c32;
  animation: check 0.35s ease-out backwards;
}
.checks .failed {
  background: #f0b49c;
  color: #4d1c10;
}
@keyframes check {
  from {
    opacity: 0.18;
    transform: scale(0.9);
  }
}
.note {
  position: absolute;
  top: 0;
  left: 50%;
  width: 42cqw;
  margin-left: -21cqw;
  padding: 2.6cqw 3cqw;
  border-radius: 12px;
  background: #fffaf0;
  color: #193c32;
  box-shadow: 0 1.4cqw 0 -0.4cqw #0b1f1966;
  transition:
    transform 1s cubic-bezier(0.65, 0, 0.25, 1),
    opacity 0.6s;
}
.note header {
  display: flex;
  justify-content: space-between;
  font-size: clamp(11px, 2.3cqw, 13px);
  color: #52685c;
}
.note > strong {
  display: block;
  margin: 1.2cqw 0;
  font:
    600 clamp(17px, 4.6cqw, 27px) / 1.15 Syne,
    sans-serif;
  letter-spacing: -0.5px;
}
.note footer {
  all: unset;
  display: block;
  min-height: 2.6em;
  font-size: clamp(11px, 2.4cqw, 14px);
  line-height: 1.3;
  opacity: 0;
  transition: opacity 0.4s 0.5s;
}
.at-hidden {
  opacity: 0;
  transform: translateY(-24cqw) scale(0.9);
  transition: none;
}
.at-queue {
  transform: translateY(var(--queue));
}
.at-gate {
  transform: translateY(var(--mid)) scale(0.8);
}
.at-approved,
.at-refused {
  --x: -25.7cqw;
  transform: translate(var(--x), calc(var(--land) - var(--depth) * 3.6cqw))
    scale(calc(1 - var(--depth) * 0.07));
}
.at-refused {
  --x: 25.7cqw;
}
.at-approved footer,
.at-refused footer {
  opacity: 1;
}
.at-approved footer {
  color: #14593f;
}
.at-refused footer {
  color: #8c2f17;
}
.scene-foot {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-top: 10px;
  color: #b9cdbf;
  font-size: 13px;
}
.scene-foot button {
  min-height: 44px;
  padding: 0 4px;
  border: 0;
  background: none;
  color: inherit;
  font: inherit;
  cursor: pointer;
}
.scene-foot button:hover {
  color: #fff;
}
@media (max-width: 480px) {
  .scene {
    --mid: 46cqw;
    --land: 85cqw;
    aspect-ratio: 1 / 1.22;
  }
}
@media (prefers-reduced-motion: reduce) {
  .note,
  .note footer {
    transition: none;
  }
  .checks span {
    animation: none;
  }
}
</style>
