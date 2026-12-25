<script setup lang="ts">
import "@fontsource/syne/700.css";
import {
  computed,
  onBeforeUnmount,
  onMounted,
  ref,
  type ObjectDirective,
} from "vue";
import AnalysisScene from "../components/home/AnalysisScene.vue";
import HowItWorks from "../components/home/HowItWorks.vue";
import RulesExplorer from "../components/home/RulesExplorer.vue";
import StepArt from "../components/home/StepArt.vue";
import { audiences, trust } from "../homeContent";

const links = [
  ["#como-funciona", "Como funciona"],
  ["#para-quem", "Para quem é"],
  ["#regras", "Regras"],
  ["#confianca", "Confiança"],
];
const menu = ref(false);
const chosen = ref<(typeof audiences)[number]["key"]>("gestoras");
const audience = computed(
  () => audiences.find((a) => a.key === chosen.value) ?? audiences[0],
);

// Only blocks still below the window are hidden, so nothing depends on this.
const observers = new WeakMap<Element, IntersectionObserver>();
const vReveal: ObjectDirective<HTMLElement> = {
  mounted(el) {
    if (
      matchMedia("(prefers-reduced-motion: reduce)").matches ||
      el.getBoundingClientRect().top < innerHeight
    )
      return;
    el.classList.add("reveal", "waiting");
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (!entry?.isIntersecting) return;
        el.classList.remove("waiting");
        observer.disconnect();
      },
      { rootMargin: "0px 0px -8% 0px" },
    );
    observer.observe(el);
    observers.set(el, observer);
  },
  unmounted: (el) => observers.get(el)?.disconnect(),
};
const root = document.documentElement;
onMounted(() => root.classList.add("smooth-scroll"));
onBeforeUnmount(() => root.classList.remove("smooth-scroll"));
</script>
<template>
  <div class="home" @keydown.esc="menu = false">
    <header class="top">
      <div class="bounds top-row">
        <router-link to="/" class="logo">
          <span>a</span>
          antecipe.
        </router-link>
        <nav
          id="menu-home"
          :class="{ open: menu }"
          aria-label="Seções da página"
        >
          <a
            v-for="[href, text] in links"
            :key="href"
            :href="href"
            @click="menu = false"
          >
            {{ text }}
          </a>
        </nav>
        <router-link to="/visao-geral" class="button small">
          Acessar o sistema
        </router-link>
        <button
          type="button"
          class="menu-toggle"
          :aria-label="menu ? 'Fechar menu' : 'Abrir menu'"
          :aria-expanded="menu"
          aria-controls="menu-home"
          @click="menu = !menu"
        >
          <q-icon :name="menu ? 'close' : 'menu'" />
        </button>
      </div>
    </header>

    <main>
      <section class="opening">
        <div class="bounds opening-row">
          <div>
            <h1>Cada nota analisada. Cada decisão explicada.</h1>
            <p class="lead">
              O Antecipe analisa recebíveis pelas regras de cada fundo, mostra
              por que uma nota foi recusada e calcula quanto a empresa vai
              receber.
            </p>
            <div class="buttons">
              <router-link to="/visao-geral" class="button">
                Acessar o sistema
              </router-link>
              <a href="#como-funciona" class="button ghost">
                Ver como funciona
              </a>
            </div>
          </div>
          <AnalysisScene />
        </div>
      </section>

      <section id="como-funciona" class="band lime">
        <div class="bounds">
          <h2 v-reveal>Do arquivo ao valor líquido, em quatro passos</h2>
          <HowItWorks />
        </div>
      </section>

      <section id="para-quem" class="band cream">
        <div class="bounds">
          <div v-reveal class="heading-row">
            <h2>Uma análise, dois pontos de vista</h2>
            <div class="switch" role="group" aria-label="Escolha seu perfil">
              <button
                v-for="a in audiences"
                :key="a.key"
                type="button"
                :aria-pressed="a.key === chosen"
                @click="chosen = a.key"
              >
                {{ a.label }}
              </button>
            </div>
          </div>
          <div v-reveal class="audience">
            <div :key="audience.key" class="audience-text">
              <h3>{{ audience.title }}</h3>
              <ul>
                <li v-for="[icon, title, text] in audience.items" :key="title">
                  <q-icon :name="icon" />
                  <div>
                    <b>{{ title }}</b>
                    <p>{{ text }}</p>
                  </div>
                </li>
              </ul>
              <router-link :to="audience.to" class="button dark">
                {{ audience.action }}
              </router-link>
            </div>
            <div class="audience-art">
              <StepArt
                :key="audience.key"
                :step="audience.key === 'gestoras' ? 4 : 5"
              />
              <small>Exemplo ilustrativo</small>
            </div>
          </div>
        </div>
      </section>

      <section id="regras" class="band green">
        <div class="bounds">
          <div v-reveal class="heading-row">
            <h2>As regras que decidem</h2>
            <p>
              Nove critérios que cada fundo liga, desliga e ajusta. A décima
              regra, contra notas duplicadas, vale para todos.
            </p>
          </div>
          <RulesExplorer v-reveal />
        </div>
      </section>

      <section class="band white">
        <div class="bounds price">
          <div v-reveal>
            <h2>O desconto, sem mistério</h2>
            <p>
              Cada fundo define sua taxa. Neste exemplo, 2% ao mês em desconto
              simples, para uma nota que vence em 30 dias.
            </p>
            <small>Exemplo ilustrativo</small>
          </div>
          <div v-reveal class="equation">
            <dl>
              <div>
                <dt>Valor da nota</dt>
                <dd>R$ 10.000,00</dd>
              </div>
              <div>
                <dt>Desconto de 2%</dt>
                <dd class="minus">− R$ 200,00</dd>
              </div>
              <div class="net">
                <dt>A empresa recebe</dt>
                <dd>R$ 9.800,00</dd>
              </div>
            </dl>
            <div class="bar" aria-hidden="true">
              <i />
              <u />
            </div>
          </div>
        </div>
      </section>

      <section id="confianca" class="band lime">
        <div class="bounds trust">
          <div v-reveal class="measure">
            <h2>Feito para lotes grandes</h2>
            <strong>500 mil</strong>
            <p>notas processadas em 12 minutos e 20 segundos.</p>
            <small>
              Ensaio sintético local, com um processador de análise e sem contar
              o envio dos arquivos. Não é garantia de prazo.
            </small>
          </div>
          <dl v-reveal>
            <div v-for="[title, text] in trust" :key="title">
              <dt>{{ title }}</dt>
              <dd>{{ text }}</dd>
            </div>
          </dl>
        </div>
      </section>

      <section class="band green closing">
        <div v-reveal class="bounds">
          <h2>Veja a decisão por trás de cada nota.</h2>
          <div class="buttons">
            <router-link to="/visao-geral" class="button">
              Acessar o sistema
            </router-link>
            <router-link to="/novo" class="button ghost">
              Importar recebíveis
            </router-link>
          </div>
        </div>
      </section>
    </main>

    <footer class="bottom">
      <div class="bounds bottom-row">
        <router-link to="/" class="logo">
          <span>a</span>
          antecipe.
        </router-link>
        <nav aria-label="Telas do sistema">
          <router-link to="/visao-geral">Visão geral</router-link>
          <router-link to="/painel">Painel do cedente</router-link>
          <router-link to="/novo">Importar recebíveis</router-link>
          <router-link to="/fundos">Fundos e regras</router-link>
        </nav>
        <p>Projeto do Hackathon Kanastra</p>
      </div>
    </footer>
  </div>
</template>
<style>
@media (prefers-reduced-motion: no-preference) {
  .smooth-scroll {
    scroll-behavior: smooth;
  }
}
</style>
<style scoped>
.home {
  --green: #193c32;
  --lime: #cfe59f;
  --cream: #f8f1e0;
  color: var(--green);
  background: var(--green);
  font-size: 17px;
  line-height: 1.6;
  overflow-x: clip;
}
.bounds {
  width: min(1240px, 100% - 2 * clamp(16px, 4vw, 48px));
  margin-inline: auto;
}
h1,
h2 {
  margin: 0;
  font-weight: 700;
  line-height: 1.04;
  letter-spacing: -0.035em;
  text-wrap: balance;
}
h1 {
  font-size: clamp(38px, 5.2vw, 72px);
}
h2 {
  font-size: clamp(32px, 4.2vw, 56px);
  max-width: 16ch;
}
p {
  margin: 0;
}
small {
  font-size: 13px;
  line-height: 1.5;
}
.top {
  position: sticky;
  z-index: 20;
  top: 0;
  background: var(--green);
  color: var(--cream);
}
.top-row {
  height: 72px;
  display: flex;
  align-items: center;
  gap: 28px;
}
.logo {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  min-height: 44px;
  font:
    600 27px/1 Syne,
    sans-serif;
  letter-spacing: -1.2px;
}
.logo span {
  display: grid;
  place-items: center;
  width: 34px;
  height: 34px;
  padding-bottom: 4px;
  border: 1.5px solid var(--lime);
  border-radius: 50%;
}
.top nav {
  display: flex;
  gap: 26px;
  margin-left: auto;
  font-size: 15px;
}
.top nav a,
.bottom nav a {
  display: inline-flex;
  align-items: center;
  min-height: 44px;
}
.top nav a:hover,
.bottom nav a:hover {
  color: var(--lime);
}
.menu-toggle {
  display: none;
  width: 44px;
  height: 44px;
  border: 0;
  background: none;
  color: inherit;
  font-size: 26px;
}
.button {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-height: 52px;
  padding: 0 26px;
  border: 1.5px solid var(--lime);
  border-radius: 99px;
  background: var(--lime);
  color: var(--green);
  font-size: 16px;
  font-weight: 600;
  white-space: nowrap;
  transition:
    background 0.2s,
    color 0.2s,
    transform 0.2s;
}
.button:hover {
  background: #e2f2bd;
  transform: translateY(-2px);
}
.small {
  min-height: 44px;
  padding: 0 20px;
  font-size: 15px;
}
.ghost {
  background: none;
  color: var(--cream);
  border-color: #7f9c89;
}
.ghost:hover {
  background: #2b5a4b;
}
.dark {
  background: var(--green);
  border-color: var(--green);
  color: #fff;
}
.dark:hover {
  background: #2b5a4b;
}
.buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-top: 34px;
}
.opening {
  color: var(--cream);
}
.opening-row {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 0.92fr);
  align-items: center;
  gap: clamp(32px, 5vw, 80px);
  min-height: min(780px, 100vh - 72px);
  padding-block: 20px 40px;
}
.lead {
  max-width: 34em;
  margin-top: 26px;
  font-size: clamp(17px, 1.5vw, 20px);
  color: #d5e0d2;
}
.band {
  padding-block: clamp(72px, 9vw, 132px);
}
.lime {
  background: var(--lime);
}
.cream {
  background: var(--cream);
}
.white {
  background: #fffdf7;
}
.green {
  background: var(--green);
  color: var(--cream);
}
#como-funciona h2 {
  margin-bottom: 40px;
}
.heading-row {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: flex-end;
  gap: 24px 48px;
  margin-bottom: clamp(32px, 4vw, 56px);
}
.heading-row p {
  max-width: 44ch;
}
.switch {
  display: flex;
  padding: 5px;
  border-radius: 99px;
  background: #e2dfc8;
}
.switch button {
  min-height: 46px;
  padding: 0 20px;
  border: 0;
  border-radius: 99px;
  background: none;
  color: inherit;
  font:
    600 16px/1 Inter,
    sans-serif;
  cursor: pointer;
  transition: background 0.2s;
}
.switch [aria-pressed="true"] {
  background: var(--green);
  color: #fff;
}
.audience {
  display: grid;
  grid-template-columns: minmax(0, 1.1fr) minmax(0, 1fr);
  align-items: center;
  gap: clamp(32px, 6vw, 88px);
}
.audience-text {
  animation: enter 0.4s ease-out;
}
.audience h3 {
  margin: 0 0 26px;
  font-size: clamp(23px, 2.3vw, 31px);
  line-height: 1.2;
  letter-spacing: -0.6px;
}
.audience ul {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 26px 28px;
  margin: 0 0 34px;
  padding: 0;
  list-style: none;
}
.audience li .q-icon {
  margin-bottom: 8px;
  font-size: 30px;
  color: #14735a;
}
.audience li p {
  font-size: 16px;
  line-height: 1.5;
  color: #3f594d;
}
.audience-art small {
  display: block;
  margin-top: 22px;
}
.price {
  display: grid;
  grid-template-columns: minmax(0, 0.8fr) minmax(0, 1fr);
  align-items: center;
  gap: clamp(36px, 6vw, 96px);
}
.price p {
  max-width: 40ch;
  margin: 22px 0 14px;
}
.equation dl {
  margin: 0;
}
.equation dl > div {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  align-items: baseline;
  gap: 0 20px;
  padding: 16px 0;
  border-bottom: 1px solid #193c3226;
}
.equation dd {
  margin: 0;
  font:
    600 clamp(24px, 3vw, 38px) / 1.1 Syne,
    sans-serif;
  letter-spacing: -1px;
}
.equation .minus {
  color: #a13a1e;
}
.equation .net {
  border: 0;
}
.net dt {
  font-weight: 600;
}
.net dd {
  font-size: clamp(36px, 5.4vw, 70px);
  font-weight: 700;
}
.bar {
  display: flex;
  gap: 3px;
  height: 30px;
  margin-top: 10px;
}
.bar i {
  flex: 98;
  border-radius: 6px 2px 2px 6px;
  background: #14735a;
}
.bar u {
  flex: 2;
  border-radius: 2px 6px 6px 2px;
  background: #d9673f;
}
.trust {
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  gap: clamp(36px, 6vw, 96px);
}
.measure strong {
  display: block;
  margin-top: 32px;
  font:
    700 clamp(72px, 11vw, 158px) / 0.95 Syne,
    sans-serif;
  letter-spacing: -0.06em;
  white-space: nowrap;
}
.measure p {
  margin: 12px 0 14px;
  font-size: 20px;
}
.measure small {
  display: block;
  max-width: 48ch;
}
.trust dl {
  align-self: end;
  margin: 0;
}
.trust dl > div {
  padding: 22px 0;
  border-top: 1px solid #193c3240;
}
.trust dt {
  font:
    600 22px/1.25 Syne,
    sans-serif;
}
.trust dd {
  margin: 6px 0 0;
}
.closing h2 {
  font-size: clamp(38px, 6.4vw, 88px);
}
.bottom {
  display: block;
  margin: 0;
  padding: 26px 0;
  border: 0;
  background: #0d261f;
  color: var(--cream);
  font-size: 15px;
}
.bottom-row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px 32px;
}
.bottom nav {
  display: flex;
  flex-wrap: wrap;
  gap: 0 24px;
}
.reveal {
  transition:
    opacity 0.7s ease-out,
    transform 0.7s ease-out;
}
.waiting {
  opacity: 0;
  transform: translateY(34px);
}
@keyframes enter {
  from {
    opacity: 0;
    transform: translateY(14px);
  }
}
@media (max-width: 960px) {
  .opening-row,
  .audience,
  .price,
  .trust {
    grid-template-columns: minmax(0, 1fr);
  }
  .opening-row {
    padding-block: 36px 48px;
  }
  .menu-toggle {
    display: block;
  }
  .top-row {
    gap: 8px;
  }
  .top-row .button {
    margin-left: auto;
  }
  .top nav {
    display: none;
    position: absolute;
    top: 72px;
    left: 0;
    right: 0;
    margin: 0;
    padding: 8px clamp(16px, 4vw, 48px) 20px;
    background: #0d261f;
    font-size: 18px;
  }
  .top nav.open {
    display: grid;
    gap: 0;
  }
  .top nav a {
    min-height: 52px;
  }
}
@media (max-width: 480px) {
  .logo {
    font-size: 22px;
    gap: 7px;
  }
  .small {
    padding: 0 14px;
    font-size: 14px;
  }
  .audience ul {
    grid-template-columns: minmax(0, 1fr);
    gap: 20px;
  }
  .switch {
    width: 100%;
  }
  .switch button {
    flex: 1;
    padding: 0 8px;
  }
}
@media (max-width: 400px) {
  .logo {
    font-size: 19px;
  }
  .logo span {
    width: 28px;
    height: 28px;
  }
  .top-row {
    gap: 4px;
  }
  .small {
    padding: 0 12px;
  }
}
@media (prefers-reduced-motion: reduce) {
  .audience-text {
    animation: none;
  }
  .button,
  .button:hover {
    transition: none;
    transform: none;
  }
}
</style>
