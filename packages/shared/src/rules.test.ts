import { expect, test } from 'vitest';
import { ExperimentSchema } from './experiment';
import { ruleProblem, samePage, urlRuleProblem } from './rules';

test('regra de URL: regex inválida e valor vazio', () => {
  expect(urlRuleProblem({ match: 'regex', value: '([' })).toContain('inválida');
  expect(urlRuleProblem({ match: 'regex', value: '^https://a/(b|c)' })).toBe('');
  expect(urlRuleProblem({ match: 'contains', value: '([' })).toBe('');
  expect(urlRuleProblem({ match: 'contains', value: ' ' })).toContain('vazia');
});

test('mesma página ignora barra final, parâmetros e #', () => {
  expect(samePage('https://a.com/loja/', 'https://a.com/loja?x=1#y')).toBe(true);
  expect(samePage('https://a.com/loja/', 'https://a.com/loja-nova/')).toBe(false);
  expect(samePage('x', 'x')).toBe(false);
});

test('URL dividida para a própria página é recusada', () => {
  const exp = (url: string) =>
    ExperimentSchema.parse({
      id: 'e',
      key: 'e',
      name: 'E',
      type: 'split',
      segmentation: { urls: [{ match: 'exact', value: 'https://a.com/loja/' }] },
      variations: [
        { id: 'c', key: 'c', name: 'Controle', weight: 50 },
        { id: 'v', key: 'v', name: 'Variação 1', weight: 50, redirect: { url, preserveQuery: true } },
      ],
    });
  expect(ruleProblem(exp('https://a.com/loja'))).toContain('Variação 1');
  expect(ruleProblem(exp('https://a.com/nova/'))).toBe('');
});
