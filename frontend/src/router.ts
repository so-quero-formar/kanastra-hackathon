import { createRouter, createWebHistory } from "vue-router";
export const router = createRouter({
  history: createWebHistory(),
  routes: [
    {
      path: "/",
      component: () => import("./pages/HomePage.vue"),
      meta: { title: "Análise de recebíveis por fundo" },
    },
    {
      path: "/",
      component: () => import("./layouts/AppLayout.vue"),
      children: [
        {
          path: "visao-geral",
          component: () => import("./pages/HistoryPage.vue"),
          meta: { title: "Visão geral" },
        },
        {
          path: "painel",
          component: () => import("./pages/SellerDashboardPage.vue"),
          meta: { title: "Painel do cedente" },
        },
        {
          path: "novo",
          component: () => import("./pages/UploadPage.vue"),
          meta: { title: "Importar recebíveis" },
        },
        {
          path: "lotes/:id",
          component: () => import("./pages/LotPage.vue"),
          meta: { title: "Lote" },
        },
        {
          path: "fundos",
          component: () => import("./pages/FundsPage.vue"),
          meta: { title: "Fundos e regras" },
        },
      ],
    },
    { path: "/:pathMatch(.*)*", redirect: "/" },
  ],
  scrollBehavior(to, from, saved) {
    if (saved) return saved;
    if (to.hash) return { el: to.hash, top: 72 };
    // Filters live in the query: keep the position while the screen is the same.
    return to.path === from.path ? false : { top: 0 };
  },
});
router.afterEach((to) => {
  document.title = `Antecipe · ${to.meta.title}`;
});
