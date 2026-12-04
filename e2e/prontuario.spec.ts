import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";

test.describe("Prontuário Diário MVP — Fluxos Críticos E2E", () => {
  test("1. Navegação em /, healthcheck e seleção/troca de perfil em /login", async ({
    page,
    request,
  }) => {
    const healthResponse = await request.get("/api/health");
    expect(healthResponse.status()).toBe(200);
    const healthJson = (await healthResponse.json()) as {
      status: string;
      project: string;
      mode: string;
      timestamp: string;
    };
    expect(healthJson.status).toBe("ok");
    expect(healthJson.project).toBe("prontuario-diario-mvp");
    expect(healthJson.mode).toBe("demo_vitrine");
    expect(Number.isNaN(Date.parse(healthJson.timestamp))).toBe(false);

    await page.goto("/");
    await expect(
      page.getByRole("heading", {
        name: /Prontuário diário organizado, auditável e acessível/i,
      }),
    ).toBeVisible();
    await expect(page.getByText("demo_vitrine").first()).toBeVisible();

    await page.getByRole("link", { name: /Selecionar Perfil/i }).click();
    await expect(page).toHaveURL(/\/login$/);
    await expect(
      page.getByRole("heading", { name: /Escolha o perfil de demonstração/i }),
    ).toBeVisible();

    await page.getByLabel(/Nome do colaborador na demonstração/i).fill(
      "Enf. Beatriz Almeida",
    );
    await page.getByRole("button", { name: /Entrar como Enfermeiro\(a\)/i }).click();

    await expect(page).toHaveURL(/\/prontuario$/);
    const header = page.locator("header");
    await expect(header).toContainText("Enf. Beatriz Almeida");
    await expect(header).toContainText("Enfermeiro(a)");

    // Troca rápida de perfil para Gestor(a) com nome padrão
    await header.getByRole("link", { name: "Perfis" }).click();
    await expect(page).toHaveURL(/\/login$/);
    await page.getByRole("button", { name: /Entrar como Gestor\(a\)/i }).click();

    await expect(page).toHaveURL(/\/prontuario$/);
    await expect(page.locator("header")).toContainText("Patrícia Nogueira");
    await expect(page.locator("header")).toContainText("Gestor(a)");
  });

  test("2. Cadastro de novo residente em /residentes com persistência na listagem", async ({
    page,
  }) => {
    await page.goto("/residentes");
    await expect(
      page.getByRole("heading", { name: "Residentes", exact: true }),
    ).toBeVisible();

    await page.getByLabel(/Avatar 3/i).click();
    await page.getByLabel(/Nome completo/i).fill("Benedito Augusto da Silva");
    await page.getByLabel(/Nome social \/ apelido/i).fill("Seu Benedito");
    await page.getByLabel(/Quarto \/ Ala/i).fill("Quarto 115 • Leito A");
    await page.getByLabel(/^Idade/i).fill("85");
    await page.getByLabel(/Nível de cuidado/i).selectOption("Grau II");
    await page.getByLabel(/Alergias conhecidas/i).fill("Penicilina");
    await page
      .getByLabel(/Condição clínica \/ observações base/i)
      .fill("Hipertensão leve; acompanha fisioterapia matinal.");

    await page.getByRole("button", { name: "Cadastrar residente" }).click();

    await expect(page.getByRole("status")).toContainText(
      /Residente .*Benedito Augusto da Silva.* cadastrado\(a\) com sucesso!/,
    );

    const residentCard = page
      .locator("li")
      .filter({ hasText: "Benedito Augusto da Silva" })
      .first();
    await expect(residentCard).toBeVisible();
    await expect(residentCard).toContainText("Quarto 115 • Leito A");
    await expect(residentCard).toContainText("Alergias: Penicilina");

    const prontuarioLink = residentCard.getByRole("link", {
      name: /Abrir prontuário/i,
    });
    await expect(prontuarioLink).toHaveAttribute(
      "href",
      /\/prontuario\?residentId=res-/,
    );

    // Garante persistência no localStorage após recarregar a página
    await page.reload();
    await expect(
      page.getByRole("heading", { name: "Benedito Augusto da Silva" }),
    ).toBeVisible();
  });

  test("3. Preenchimento de prontuário diário em /prontuario e fluxo Salvar e avançar para o próximo residente", async ({
    page,
  }) => {
    await page.goto("/login");
    await page.getByLabel(/Nome do colaborador na demonstração/i).fill(
      "Cuid. Rafael Costa",
    );
    await page.getByRole("button", { name: /Entrar como Cuidador\(a\)/i }).click();
    await expect(page).toHaveURL(/\/prontuario$/);

    await expect(
      page.getByRole("heading", { name: "Maria Helena Vasconcelos" }),
    ).toBeVisible();

    // Seleciona turno Noite para criar um registro novo sem colidir com seed
    await page.getByRole("button", { name: "Noite", exact: true }).click();

    // Checklist de rotina
    await page.getByLabel("Banho realizado").check();
    await page.getByLabel(/Ingestão hídrica estimada/i).fill("950");

    // Controle ágil de fraldas (+3)
    const incrementButton = page.getByRole("button", {
      name: "Aumentar contagem de fraldas",
    });
    await incrementButton.click();
    await incrementButton.click();
    await incrementButton.click();
    await expect(page.getByLabel("Quantidade de fraldas utilizadas")).toHaveValue(
      "3",
    );
    await page
      .getByLabel(/Observações sobre trocas/i)
      .fill("Três trocas no plantão noturno com pele íntegra.");

    // Intercorrência e observações gerais
    await page.getByLabel("Sinalizar intercorrência neste turno").check();
    await page.getByRole("button", { name: "Moderada", exact: true }).click();
    await page
      .getByLabel(/Descrição da intercorrência e conduta adotada/i)
      .fill("Agitação breve às 23h; acolhida pela equipe sem queda.");
    await page
      .getByLabel(/Observações gerais da evolução/i)
      .fill("Retomou o sono tranquilo após hidratação leve.");

    // Salva e avança para o próximo residente
    await page
      .getByRole("button", {
        name: /Salvar e avançar para o próximo residente/i,
      })
      .click();

    const statusBanner = page.getByRole("status");
    await expect(statusBanner).toContainText(
      "Prontuário de Dona Maria Helena salvo com sucesso!",
    );
    await expect(statusBanner).toContainText("Cuid. Rafael Costa");
    await expect(statusBanner).toContainText("Avançado para Seu Antônio");

    // Verifica que avançou automaticamente para o próximo residente
    await expect(page).toHaveURL(/residentId=res-antonio-carlos/);
    await expect(
      page.getByRole("heading", { name: "Antônio Carlos Figueiredo" }),
    ).toBeVisible();

    // Volta para a residente anterior e valida rastreabilidade gravada
    await page.getByRole("button", { name: /Anterior/i }).click();
    await expect(
      page.getByRole("heading", { name: "Maria Helena Vasconcelos" }),
    ).toBeVisible();
    await expect(page.getByText("Registro salvo (edição)")).toBeVisible();
    await expect(
      page.getByText(/Cuid\. Rafael Costa \(Cuidador\(a\)\)/).first(),
    ).toBeVisible();
    await expect(page.getByText(/Trilha de auditoria \(1 evento\(s\)\)/)).toBeVisible();
  });

  test("4. Visualização em /historico, filtro de intercorrência e exportação do relatório PDF", async ({
    page,
  }) => {
    await page.goto("/historico");
    await expect(
      page.getByRole("heading", { name: "Histórico e Relatório Mensal" }),
    ).toBeVisible();

    // Seleciona Maria Helena (possui registros seed no mês atual com e sem intercorrência)
    await page
      .getByLabel("Residente", { exact: true })
      .selectOption("res-maria-helena");

    await expect(page.getByText("Evoluções no mês")).toBeVisible();
    await expect(page.getByText("Fraldas utilizadas")).toBeVisible();
    await expect(page.getByText("Hidratação (total / média)")).toBeVisible();
    await expect(page.getByText("Intercorrências", { exact: true })).toBeVisible();

    // Filtra apenas registros com intercorrência
    const onlyIncidentsCheckbox = page.getByLabel(
      "Apenas registros com intercorrência",
    );
    await onlyIncidentsCheckbox.check();
    await expect(page.getByText(/Intercorrência: Leve/)).toBeVisible();
    await expect(page.getByText("Sem intercorrência")).toHaveCount(0);

    // Desmarca filtro para exportar o mês completo
    await onlyIncidentsCheckbox.uncheck();
    await expect(page.getByText("Sem intercorrência").first()).toBeVisible();

    // Dispara exportação em PDF e valida arquivo baixado
    const downloadPromise = page.waitForEvent("download");
    await page
      .getByRole("button", { name: "Exportar relatório em PDF" })
      .click();
    const download = await downloadPromise;

    const suggestedFilename = download.suggestedFilename();
    expect(suggestedFilename).toMatch(
      /^prontuario-maria-helena-vasconcelos-\d{4}-\d{2}\.pdf$/,
    );

    const downloadPath = await download.path();
    expect(downloadPath).toBeTruthy();
    if (downloadPath) {
      const pdfBytes = await readFile(downloadPath);
      expect(pdfBytes.byteLength).toBeGreaterThan(1000);
      expect(pdfBytes.subarray(0, 5).toString("ascii")).toBe("%PDF-");
    }

    await expect(page.getByRole("status")).toContainText(
      `Relatório PDF gerado e baixado: ${suggestedFilename}`,
    );
  });
});
