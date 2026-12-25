import { test, expect, type Page } from "@playwright/test";
import fixtures from "../../contracts/fixtures.json" with { type: "json" };

const origin = `http://127.0.0.1:${process.env.E2E_API_PORT || "5184"}`;
const fixture = (name: string) =>
  structuredClone(fixtures.exemplos.find((x) => x.nome === name)!.valor) as any;
const LOT = "00000000-0000-4000-8000-000000000012";
const group = (quantidade: number, nominal: string) => ({
  quantidade,
  nominal,
});
function richPanel() {
  const p = fixture("painel_cedente");
  const fund = p.fundos[0];
  const months = Array.from({ length: 14 }, (_, i) => ({
    mes: `${2026 + Math.floor((9 + i) / 12)}-${String(((9 + i) % 12) + 1).padStart(2, "0")}`,
    ...group(i === 3 ? 0 : 20, i === 3 ? "0.00" : "150000.00"),
    percentual_aprovado: i === 3 ? "0.00" : i === 0 ? "31.50" : "5.71",
  }));
  return {
    ...p,
    lote_status: "BLOQUEADO",
    cedente: { ...p.cedente, notas: 4023 },
    resumo: {
      ...p.resumo,
      definitivo: false,
      enviadas: group(4023, "9876543.21"),
      aprovadas: group(2100, "4876543.21"),
      recusadas: group(900, "2000000.00"),
      aguardando_regras: group(1000, "2900000.00"),
      dados_invalidos: group(23, "100000.00"),
      total_desconto: "276543.21",
      total_liquido: "4600000.00",
      taxa_aprovacao: "70.00",
    },
    fundos: [
      { ...fund, aprovadas: group(2100, "4876543.21") },
      {
        ...fund,
        fundo: {
          ...fixture("pendencias").itens[0].fundo,
          id: "00000000-0000-4000-8000-000000000030",
        },
        aprovadas: group(0, "0.00"),
        aguardando_regras: group(1000, "2900000.00"),
        total_liquido: "0.00",
        taxa_aprovacao: null,
      },
    ],
    motivos: [
      {
        codigo: "CONCENTRACAO_MAXIMA_SACADO",
        ...group(500, "1500000.00"),
        percentual_recusado: "75.00",
      },
      {
        codigo: "TIPO_RECEBIVEL",
        ...group(450, "700000.00"),
        percentual_recusado: "35.00",
      },
    ],
    vencimentos: months,
    sacados: [
      {
        ...p.sacados[0],
        percentual_aprovado: "42.10",
        recusadas_concentracao: group(500, "1500000.00"),
      },
      {
        ...p.sacados[0],
        raiz_cnpj: "11111111",
        nome: "Comércio de Exemplo com um Nome Bastante Comprido Ltda",
        percentual_aprovado: "8.00",
      },
    ],
    total_sacados: 207,
  };
}
async function serve(page: Page, requests: string[] = []) {
  await page.route("**/api/v1/**", (r) => {
    const url = new URL(r.request().url());
    const path = url.pathname.replace("/api/v1", "") + url.search;
    requests.push(path);
    if (url.pathname.endsWith("/painel"))
      return r.fulfill({
        json: { ...richPanel(), fundo_id: url.searchParams.get("fundo_id") },
      });
    if (url.pathname.endsWith("/notas"))
      return r.fulfill({ json: fixture("notas_cedente") });
    if (url.pathname.endsWith("/cedentes"))
      return r.fulfill({ json: fixture("cedentes") });
    return r.fulfill({
      json: {
        itens: [
          {
            id: LOT,
            nome: "Lote de dezembro",
            status: "BLOQUEADO",
            criado_em: "2026-12-01T12:00:00Z",
            atualizado_em: "2026-12-01T12:00:00Z",
            arquivos_total: 1,
            linhas_processadas: 4023,
            total_liquido: "4600000.00",
          },
        ],
        proximo_cursor: null,
        limit: 50,
      },
    });
  });
}

test("demonstração: escolhe a empresa pela busca e vê o resultado", async ({
  page,
}) => {
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  await page.goto("/visao-geral");
  await page.getByText("Painel do cedente").click();
  await expect(
    page.getByText("Escolha sua empresa para ver o resultado."),
  ).toBeVisible();
  await page.getByLabel("Empresa (nome ou CNPJ)").fill("10.062");
  await page.getByText("10.062.050/0001-57 · 3 notas").click();
  await expect(
    page.getByRole("heading", { name: "Cedente de exemplo" }),
  ).toBeVisible();
  await expect(page.getByText("R$ 9.800,00").first()).toBeVisible();
  await expect(page).toHaveURL(/cedente=10062050000157/);
  await page.getByRole("button", { name: "Detalhar nota" }).first().click();
  await expect(
    page.getByRole("heading", { name: "Detalhe do recebível" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Fechar detalhe" }).click();
  // The last company is remembered when the panel is opened again.
  await page.goto("/painel");
  await expect(
    page.getByRole("heading", { name: "Cedente de exemplo" }),
  ).toBeVisible();
  expect(errors).toEqual([]);
});

test("valores parciais, filtros por motivo e por fundo", async ({ page }) => {
  const requests: string[] = [];
  await serve(page, requests);
  await page.goto(`${origin}/painel?lote=${LOT}&cedente=10062050000157`);
  await expect(page.getByText("R$ 4.600.000,00").first()).toBeVisible();
  await expect(page.getByText("Valores parciais")).toBeVisible();
  await expect(page.getByText("Aguardando regras")).toBeVisible();
  await expect(page.getByLabel("Valor aprovado por mês")).toBeVisible();
  await expect(page.getByRole("listitem", { name: /^out\/26:/ })).toBeVisible();
  await expect(page.getByRole("listitem", { name: /^nov\/27:/ })).toBeHidden();
  await page.getByRole("button", { name: "Ver todos os 14 meses" }).click();
  await expect(page.getByRole("listitem", { name: /^nov\/27:/ })).toBeVisible();

  await page
    .getByRole("button", { name: /Tipo de recebível não permitido/ })
    .click();
  await expect
    .poll(() => requests.at(-1))
    .toContain("situacao=RECUSADA&motivo=TIPO_RECEBIVEL");

  await page.getByRole("button", { name: /SAFIRA VAREJO/ }).click();
  await expect
    .poll(() => requests.some((r) => /painel\?fundo_id=.*30$/.test(r)))
    .toBe(true);
  await expect
    .poll(() => requests.at(-1))
    .toMatch(
      /notas\?limit=20&fundo_id=.*30&situacao=RECUSADA&motivo=TIPO_RECEBIVEL$/,
    );
  expect(requests.filter((r) => r.includes("/notas"))).toHaveLength(3);
});

test("empresa lembrada que não está no lote volta para a escolha", async ({
  page,
}) => {
  await serve(page);
  await page.route("**/painel", (r) =>
    r.request().url().includes("/api/v1/")
      ? r.fulfill({
          status: 404,
          json: {
            request_id: LOT,
            erro: {
              codigo: "RECURSO_NAO_ENCONTRADO",
              mensagem: "Este cedente não tem notas processadas neste lote.",
              retry_permitido: false,
              detalhes: [],
              versao_atual: null,
            },
          },
        })
      : r.continue(),
  );
  await page.addInitScript(() =>
    localStorage.setItem("antecipe./api/v1.cedente", "10062050000157"),
  );
  await page.goto(`${origin}/painel`);
  await expect(
    page.getByText("A última empresa consultada não tem notas neste lote."),
  ).toBeVisible();
});

test("painel cabe na tela do celular", async ({ page }) => {
  await serve(page);
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`${origin}/painel?lote=${LOT}&cedente=10062050000157`);
  await expect(page.getByText("R$ 4.600.000,00").first()).toBeVisible();
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= window.innerWidth,
    ),
  ).toBe(true);
  if (process.env.SHOTS) {
    await page.screenshot({
      path: `${process.env.SHOTS}/mobile.png`,
      fullPage: true,
    });
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.screenshot({
      path: `${process.env.SHOTS}/desktop.png`,
      fullPage: true,
    });
  }
});
