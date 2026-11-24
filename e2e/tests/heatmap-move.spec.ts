import { expect, test } from '@playwright/test';
import { openAgentHost } from '../host';

// Rodada 4: o mapa de movimento parava numa linha vertical a ~2/3 da largura. Cobre telas com escala 1,25–1,5
// e o iframe mudando de largura depois do desenho.
for (const dpr of [1, 1.25, 1.5])
  test(`mapa de movimento cobre a largura toda (escala ${dpr})`, async ({ browser }) => {
    const ctx = await browser.newContext({
      deviceScaleFactor: dpr,
      viewport: { width: 800, height: 700 },
      baseURL: 'http://localhost:5180',
    });
    const page = await ctx.newPage();
    const host = await openAgentHost(page);
    const moves = Array.from({ length: 60 }, (_, i) => [i / 59, 200]);
    await host.call('showHeatmap', {
      mode: 'move',
      moves,
      clicks: { total: 0, elements: [] },
      scroll: { pageviews: 0, reached: [] },
      frustration: [],
    });
    const painted = () =>
      host.frame.locator('body').evaluate(() => {
        const c = document.querySelector('abt-editor-overlay')!.shadowRoot!.querySelector('canvas')!;
        const r = c.getBoundingClientRect();
        const at = (f: number) =>
          c.getContext('2d')!.getImageData(Math.floor(c.width * f), Math.round(200 * devicePixelRatio), 1, 1)
            .data[3]!;
        return { width: r.width === innerWidth, alphas: [0.05, 0.5, 0.7, 0.95].every((f) => at(f) > 0) };
      });
    await expect.poll(painted).toEqual({ width: true, alphas: true });
    await page.setViewportSize({ width: 1400, height: 700 });
    await expect.poll(painted).toEqual({ width: true, alphas: true });
    await ctx.close();
  });
