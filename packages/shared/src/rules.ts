import type { Experiment, UrlRule } from './experiment';

/** Problema da regra de URL em linguagem de quem edita ('' = ok). Usado pelo editor e pela API. */
export function urlRuleProblem(r: Pick<UrlRule, 'match' | 'value'>): string {
  if (!r.value.trim()) return 'Preencha ou remova a regra de URL vazia.';
  if (r.match !== 'regex') return '';
  try {
    new RegExp(r.value);
    return '';
  } catch {
    return `A regex "${r.value}" é inválida.`;
  }
}

/** Mesma página (domínio e caminho): é como o snippet decide se precisa redirecionar; barra final não conta. */
export function samePage(a: string, b: string): boolean {
  const key = (u: string) => {
    const x = new URL(u);
    return x.host + x.pathname.replace(/\/+$/, '');
  };
  try {
    return key(a) === key(b);
  } catch {
    return false;
  }
}

/** URL dividida: variação que aponta para a própria página original ('' = nenhuma). */
export function redirectProblem(e: Experiment): string {
  const pages = e.segmentation.urls.filter((r) => r.match === 'exact' && !r.exclude);
  const v = e.variations.find((x) => x.redirect && pages.some((p) => samePage(p.value, x.redirect!.url)));
  return v ? `"${v.name}" redireciona para a própria página original: use outra URL.` : '';
}

/** Regras que não podem ir ao ar: regex inválida, regra vazia e redirecionamento para a mesma página. */
export function ruleProblem(e: Experiment): string {
  for (const r of [...e.segmentation.urls, ...(e.pages ?? []).map((p) => p.match)]) {
    const p = urlRuleProblem(r);
    if (p) return p;
  }
  return redirectProblem(e);
}
