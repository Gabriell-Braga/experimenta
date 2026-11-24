import { expect, test } from '@playwright/test';
import { createExperiment, EDITOR, login, nav, openEditor } from '../editor';

// Fase 23: itens do relatório "Rodada 4 · 23/11".
const uniq = () => Math.random().toString(36).slice(2, 7);
const back = async (page: import('@playwright/test').Page) => {
  await page.goto(EDITOR);
  await expect(page.getByTestId('experiment-list')).toBeVisible();
};

test('lista: arquivar pelo menu, Esc devolve o foco, busca sem acento, ordenação e ações nomeadas', async ({
  page,
}) => {
  const tag = uniq();
  const name = `Título com Benefício ${tag}`;
  await login(page);
  await createExperiment(page, name);
  await back(page);

  await page.getByLabel('Buscar').fill(`  titulo   com beneficio ${tag} `);
  const row = page.getByTestId('experiment-row');
  await expect(row).toHaveCount(1);

  const actions = row.getByRole('button', { name: `Ações de ${name}` });
  await expect(row.getByRole('button', { name: `Relatório de ${name}` })).toBeVisible();
  await actions.click();
  await expect(page.getByRole('menu')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('menu')).toHaveCount(0);
  await expect(actions).toBeFocused();

  // O PATCH passa pelo preflight do navegador (faltava no CORS).
  await actions.click();
  await page.getByRole('menuitem', { name: 'Arquivar' }).click();
  await expect(page.getByTestId('notice')).toContainText('Experimento arquivado.');
  await expect(row).toHaveCount(0);
  await page.getByRole('tab', { name: /Arquivados/ }).click();
  await expect(row).toHaveCount(1);

  await page.getByRole('tab', { name: /Ativos/ }).click();
  await page.getByLabel('Buscar').fill('');
  await page.getByTestId('sort-name').click();
  await expect(page.getByRole('columnheader', { name: 'Experimento' })).toHaveAttribute(
    'aria-sort',
    'ascending',
  );
  const names = () => row.locator('td:first-child > button').allInnerTexts();
  const asc = await names();
  expect(asc).toEqual([...asc].sort((a, b) => a.localeCompare(b)));
  await page.getByTestId('sort-name').click();
  expect(await names()).toEqual([...asc].reverse());
});

test('modal de exclusão mostra o aviso inteiro', async ({ page }) => {
  await login(page);
  await createExperiment(page);
  await back(page);
  await page.getByTestId('row-actions').first().click();
  await page.getByRole('menuitem', { name: 'Excluir…' }).click();
  const dialog = page.locator('dialog[open]');
  await expect(dialog).toContainText('prefira Arquivar');
  expect(await dialog.evaluate((d) => d.scrollWidth - d.clientWidth)).toBeLessThanOrEqual(0);
});

test('URL dividida com a mesma página no controle e na variação é barrada na criação', async ({ page }) => {
  await login(page);
  await page.getByTestId('new-experiment').click();
  await page.getByTestId('type-split').click();
  await page.getByTestId('create-name').fill(`Split ${uniq()}`);
  await page.getByTestId('create-url').fill('http://localhost:5180/loja/');
  await page.getByTestId('create-split-url').fill('http://localhost:5180/loja');
  await page.getByTestId('create-submit').click();
  await expect(page.getByTestId('create-error')).toContainText('mesma do controle');
});

test('configurações: regex e seletor inválidos, meta duplicada e Esc fecha devolvendo o foco', async ({
  page,
}) => {
  await openEditor(page);
  await page.getByTestId('open-settings').click();
  await page.getByTestId('hypothesis').fill('Se X, então Y');
  await page.getByTestId('hypothesis').blur();
  await page.getByTestId('add-url-rule').click();
  const rule = page.getByLabel('URL da regra').last();
  await page.getByLabel('Tipo de regra').last().selectOption('regex');
  await rule.fill('([');
  await expect(page.getByTestId('rule-error')).toContainText('inválida');
  await rule.blur();
  await expect(page.getByTestId('settings-next')).toBeDisabled();
  await rule.fill('/loja/.*');
  await rule.blur();
  await expect(page.getByTestId('settings-next')).toBeEnabled();

  await page.getByTestId('settings-step-goals').click();
  const add = async (sel: string) => {
    await page.getByTestId('goal-value').fill(sel);
    await page.getByTestId('goal-add').click();
  };
  await add('div:has(>');
  await expect(page.getByTestId('goal-error')).toContainText('inválido');
  await add('[data-testid=hero-cta]');
  await expect(page.getByTestId('goal')).toHaveCount(1);
  await add('[data-testid=hero-cta]');
  await expect(page.getByTestId('goal-error')).toContainText('já existe');
  await expect(page.getByTestId('goal')).toHaveCount(1);

  await page.keyboard.press('Escape');
  await expect(page.getByTestId('settings-modal')).toHaveCount(0);
  await expect(page.getByTestId('open-settings')).toBeFocused();
});

test('editor: nome até 200, barra não anda e texto de volta ao original não vira alteração', async ({
  page,
}) => {
  const site = await openEditor(page);
  const x = async () => (await page.getByTestId('undo').boundingBox())!.x;
  const before = await x();
  const original = (await site.locator('#hero-title').innerText()).trim();

  // Pelo painel: muda e volta.
  await site.locator('#hero-title').click();
  await page.getByTestId('prop-text').fill('Outro título');
  await expect(site.locator('#hero-title')).toHaveText('Outro título');
  await expect(page.getByTestId('side-changes')).toContainText('(1)');
  expect(Math.abs((await x()) - before)).toBeLessThan(1);
  await page.getByTestId('prop-text').fill(original);
  await expect(page.getByTestId('side-changes')).toContainText('(0)');

  // Direto no site: muda e volta.
  const inline = async (text: string) => {
    await site.locator('#hero-title').dblclick();
    await page.keyboard.press('Control+A');
    await page.keyboard.type(text);
    await page.keyboard.press('Enter');
  };
  await inline('Pelo site');
  await expect(page.getByTestId('side-changes')).toContainText('(1)');
  await expect(site.locator('#hero-title')).toHaveText('Pelo site');
  await inline(original);
  await expect(page.getByTestId('side-changes')).toContainText('(0)');
  await expect(site.locator('#hero-title')).toHaveText(original);

  await page.getByTestId('experiment-name').click();
  // Limpa antes: o preenchimento conta o texto antigo no limite.
  await page.getByLabel('Nome do experimento').fill('');
  await page.getByLabel('Nome do experimento').fill('x'.repeat(241));
  await page.getByLabel('Nome do experimento').press('Enter');
  expect(await page.getByTestId('experiment-name').innerText()).toHaveLength(200);
  await page.getByTestId('save').click();
  await expect(page.getByTestId('notice')).toContainText('Salvo');
});

test('feature flag: chave inválida avisa e rascunho fica fora da publicação', async ({ page, request }) => {
  const key = `rascunho-${uniq()}`;
  await login(page);
  await nav(page, 'flags');
  await page.getByTestId('new-flag').click();
  await page.getByTestId('flag-key').fill('chave com espaço');
  await expect(page.getByTestId('flag-key-error')).toBeVisible();
  await page.getByTestId('flag-draft').click();
  await expect(page.getByTestId('flag-editor')).toBeVisible();
  await page.getByTestId('flag-key').fill(key);
  await expect(page.getByTestId('flag-key-error')).toHaveCount(0);
  await page.getByTestId('flag-draft').click();
  const row = page.getByTestId('flag-row').filter({ hasText: key });
  await expect(row).toContainText('Rascunho');
  await expect(row.getByRole('switch', { name: key, exact: true })).toBeVisible();

  const published = async () => {
    const r = await request.get('http://localhost:4000/cdn/demo.sdk.json');
    return r.ok() && ((await r.json()) as { flags: { key: string }[] }).flags.some((f) => f.key === key);
  };
  expect(await published()).toBe(false);
  await row.getByRole('button', { name: `Editar ${key}` }).click();
  await page.getByTestId('flag-save').click();
  await expect(row).not.toContainText('Rascunho');
  await expect.poll(published).toBe(true);
});

test('acessibilidade: controles com nome, cabeçalhos com texto, fontes >= 11 px e pular para o conteúdo', async ({
  page,
}) => {
  test.setTimeout(120_000);
  await login(page);
  await expect(page.getByTestId('user-menu')).toBeVisible();
  const items = await page
    .locator('[data-testid^="nav-"]:not([data-testid^="nav-badge"])')
    .evaluateAll((els) =>
      els.map((e) => ({ view: e.getAttribute('data-testid')!.slice(4), label: e.textContent!.trim() })),
    );
  expect(items.length).toBeGreaterThan(25);
  const problems: string[] = [];
  for (const { view, label } of items) {
    const [screen, type] = view.split(':');
    await page.goto(`${EDITOR}?view=${screen}${type ? `&type=${type}` : ''}`);
    const h1 = page.locator('h1').first();
    await expect(h1).toBeVisible();
    // Mesmo nome no menu e no título.
    if ((await h1.innerText()).trim() !== label.replace(/\d+$/, ''))
      problems.push(`${view}: título "${await h1.innerText()}" ≠ menu "${label}"`);
    await page.waitForTimeout(400);
    problems.push(
      ...(await page.evaluate((v) => {
        const out: string[] = [];
        const named = (el: Element) =>
          el.getAttribute('aria-label') ||
          el.getAttribute('aria-labelledby') ||
          el.getAttribute('title') ||
          (el as HTMLInputElement).labels?.[0]?.textContent?.trim() ||
          (el.matches('input,select,textarea') ? '' : el.textContent?.trim());
        for (const el of document.querySelectorAll('button,a[href],input:not([type=hidden]),select,textarea'))
          if (el.checkVisibility() && !named(el)) out.push(`${v}: sem nome: ${el.outerHTML.slice(0, 120)}`);
        for (const th of document.querySelectorAll('th'))
          if (!th.textContent?.trim()) out.push(`${v}: cabeçalho vazio`);
        for (const el of document.querySelectorAll('body *')) {
          const own = [...el.childNodes].some((n) => n.nodeType === 3 && n.textContent!.trim());
          if (own && el.checkVisibility() && parseFloat(getComputedStyle(el).fontSize) < 11)
            out.push(`${v}: fonte pequena: ${el.outerHTML.slice(0, 100)}`);
        }
        return out;
      }, view)),
    );
  }
  expect([...new Set(problems)]).toEqual([]);

  await page.goto(EDITOR);
  await expect(page.getByTestId('experiment-list')).toBeVisible();
  await page.keyboard.press('Tab');
  await expect(page.getByTestId('skip-link')).toBeFocused();
  await page.keyboard.press('Enter');
  await expect(page.locator('#conteudo')).toBeFocused();
});
