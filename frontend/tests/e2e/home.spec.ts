import { test, expect, type Page } from "@playwright/test";

const apiPort = process.env.E2E_API_PORT || "5184";
const origin = `http://127.0.0.1:${apiPort}`;
const overflow = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth - innerWidth);

test("abre sem chamar a API e leva ao sistema", async ({ page }) => {
  const errors: string[] = [];
  const api: string[] = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.on("console", (m) => m.type() === "error" && errors.push(m.text()));
  page.on("request", (r) => {
    if (new URL(r.url()).pathname.startsWith("/api")) api.push(r.url());
  });
  // The integration server has no backend here: the home must open anyway.
  await page.goto(`${origin}/`);
  await expect(page).toHaveTitle("Antecipe · Análise de recebíveis por fundo");
  await expect(
    page.getByRole("heading", {
      name: "Cada nota analisada. Cada decisão explicada.",
    }),
  ).toBeVisible();
  await page.getByRole("link", { name: "Confiança" }).click();
  await expect(page.getByText("500 mil")).toBeInViewport();
  expect(api).toEqual([]);
  expect(errors).toEqual([]);

  await page.goto("/");
  await page
    .getByRole("main")
    .getByRole("link", { name: "Acessar o sistema" })
    .last()
    .click();
  await expect(page).toHaveURL(/\/visao-geral$/);
  await expect(page).toHaveTitle("Antecipe · Visão geral");
  await expect(
    page.getByRole("heading", { name: "Recebíveis, sob controle." }),
  ).toBeInViewport();
  await page.getByRole("link", { name: "antecipe" }).click();
  await expect(page).toHaveURL(/:\d+\/$/);
});

test("endereço desconhecido leva à home e âncora direta abre a seção", async ({
  page,
}) => {
  await page.goto("/nao-existe");
  await expect(page).toHaveURL(/:\d+\/$/);
  await page.goto("/#regras");
  await expect(
    page.getByRole("heading", { name: "As regras que decidem" }),
  ).toBeInViewport();
});

test("passos, perfil e regras respondem ao teclado e ao clique", async ({
  page,
}) => {
  await page.goto("/");
  const step = page.getByRole("button", { name: "Entenda cada decisão" });
  await step.click();
  await expect(step).toHaveAttribute("aria-current", "step");
  await expect(
    page.locator(".stage").getByText("Resultados da análise"),
  ).toBeVisible();

  const sellers = page.getByRole("button", { name: "Para cedentes" });
  await sellers.focus();
  await page.keyboard.press("Enter");
  await expect(sellers).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.getByRole("link", { name: "Abrir painel do cedente" }),
  ).toHaveAttribute("href", "/painel");

  const rule = page.getByRole("button", { name: "Nota duplicada" });
  await rule.focus();
  await page.keyboard.press("Space");
  await expect(rule).toHaveAttribute("aria-pressed", "true");
  await expect(
    page.getByRole("button", { name: "Concentração por sacado" }),
  ).toHaveAttribute("aria-pressed", "false");
  await expect(page.getByText("Motivo: Nota duplicada")).toBeVisible();
});

test("a cena avança e pode ser pausada", async ({ page }) => {
  await page.goto("/");
  const scene = page.locator("[data-tick]");
  const first = await scene.getAttribute("data-tick");
  await expect(scene).not.toHaveAttribute("data-tick", first!);
  await page.getByRole("button", { name: "Pausar animação" }).click();
  const stopped = await scene.getAttribute("data-tick");
  await page.waitForTimeout(3200);
  await expect(scene).toHaveAttribute("data-tick", stopped!);
  await page.getByRole("button", { name: "Continuar animação" }).click();
  await expect(scene).not.toHaveAttribute("data-tick", stopped!);
});

test("movimento reduzido mostra a cena parada e todo o conteúdo", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const scene = page.locator("[data-tick]");
  const tick = await scene.getAttribute("data-tick");
  await expect(scene.getByText("R$ 4.320,00")).toBeVisible();
  await expect(page.getByRole("button", { name: /animação/ })).toHaveCount(0);
  await expect(page.locator(".waiting")).toHaveCount(0);
  await page.waitForTimeout(3000);
  await expect(scene).toHaveAttribute("data-tick", tick!);
});

for (const width of [360, 390, 768])
  test(`sem rolagem lateral em ${width} px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(await overflow(page)).toBeLessThanOrEqual(0);
    const toggle = page.getByRole("button", { name: "Abrir menu" });
    expect((await toggle.boundingBox())!.y).toBeLessThan(30);
    await toggle.click();
    await page.getByRole("link", { name: "Regras", exact: true }).click();
    await expect(
      page.getByRole("button", { name: "Abrir menu" }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: "As regras que decidem" }),
    ).toBeInViewport();
    expect(await overflow(page)).toBeLessThanOrEqual(0);
  });
