<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from "vue";
import { steps } from "../../homeContent";
import StepArt from "./StepArt.vue";

const active = ref(0);
const items = ref<HTMLElement[]>([]);
let observer: IntersectionObserver | undefined;
onMounted(() => {
  // Only the step that crosses the middle of the window becomes active.
  observer = new IntersectionObserver(
    (entries) => {
      const hit = entries.find((e) => e.isIntersecting);
      if (hit) active.value = items.value.indexOf(hit.target as HTMLElement);
    },
    { rootMargin: "-50% 0px -50% 0px" },
  );
  items.value.forEach((el) => observer!.observe(el));
});
onBeforeUnmount(() => observer?.disconnect());
function select(index: number) {
  active.value = index;
  items.value[index]?.scrollIntoView({ block: "center" });
}
</script>
<template>
  <div class="how">
    <ol>
      <li
        v-for="(step, i) in steps"
        :key="step.title"
        ref="items"
        :class="{ active: i === active }"
      >
        <button
          type="button"
          :aria-current="i === active ? 'step' : undefined"
          @click="select(i)"
        >
          {{ step.title }}
        </button>
        <p>{{ step.text }}</p>
        <StepArt class="inline-art" :step="i" />
      </li>
    </ol>
    <div class="stage">
      <Transition name="swap" mode="out-in">
        <StepArt :key="active" :step="active" />
      </Transition>
      <small>Exemplo ilustrativo</small>
    </div>
  </div>
</template>
<style scoped>
.how {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: clamp(32px, 6vw, 96px);
}
ol {
  list-style: none;
  margin: 0;
  padding: 0;
}
li {
  min-height: 300px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  border-top: 1px solid #193c3233;
  transition: opacity 0.3s;
}
li:not(.active) {
  opacity: 0.72;
}
li button {
  padding: 10px 0;
  border: 0;
  background: none;
  color: inherit;
  text-align: left;
  font:
    600 clamp(24px, 2.6vw, 34px) / 1.15 Syne,
    sans-serif;
  letter-spacing: -0.8px;
  cursor: pointer;
}
li p {
  max-width: 46ch;
  margin: 6px 0 0;
  font-size: 17px;
  line-height: 1.6;
}
.stage {
  position: sticky;
  top: calc(50vh - 230px);
  align-self: start;
  margin-block: 40px;
}
.stage small {
  display: block;
  margin-top: 22px;
  font-size: 13px;
}
.inline-art {
  display: none;
}
.swap-enter-active,
.swap-leave-active {
  transition:
    opacity 0.22s,
    transform 0.22s;
}
.swap-enter-from {
  opacity: 0;
  transform: translateY(18px);
}
.swap-leave-to {
  opacity: 0;
  transform: translateY(-12px);
}
@media (max-width: 860px) {
  .how {
    display: block;
  }
  .stage {
    display: none;
  }
  li,
  li:not(.active) {
    min-height: 0;
    padding: 24px 0 44px;
    opacity: 1;
  }
  .inline-art {
    display: flex;
    min-height: 0;
    margin-top: 22px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .swap-enter-active,
  .swap-leave-active {
    transition: none;
  }
}
</style>
