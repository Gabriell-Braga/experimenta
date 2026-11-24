import type { OperationDraft } from '@abtest/shared';
import { describe, expect, test } from 'vitest';
import {
  rebalance,
  activeVariation,
  currentPage,
  pageOperations,
  initialState,
  newExperiment,
  reducer,
  type Action,
  type EditorState,
} from './store';

const URL_ = 'http://localhost:5180/';
const draft = (value: string): OperationDraft => ({
  type: 'setText',
  target: { selector: '#t', alternates: [] },
  value,
});
const run = (s: EditorState, ...actions: Action[]) => actions.reduce(reducer, s);
const start = () => initialState(newExperiment(URL_), URL_);

describe('store do editor', () => {
  test('experimento novo: controle + variação 1, aba ativa = variação 1, segmentação na URL', () => {
    const s = start();
    expect(s.experiment.variations.map((v) => v.name)).toEqual(['Controle', 'Variação 1']);
    expect(activeVariation(s).name).toBe('Variação 1');
    expect(s.experiment.segmentation.urls).toEqual([{ match: 'exact', value: URL_, exclude: false }]);
  });

  test('revertText tira as trocas de texto do alvo e não mexe nas outras', () => {
    const hide: OperationDraft = {
      type: 'hide',
      target: { selector: '#t', alternates: [] },
    } as OperationDraft;
    const s = run(
      start(),
      { type: 'addOperation', draft: draft('a') },
      { type: 'addOperation', draft: hide },
      { type: 'revertText', target: draft('a').target },
    );
    expect(activeVariation(s).operations.map((o) => [o.type, o.order])).toEqual([['hide', 0]]);
    expect(reducer(s, { type: 'revertText', target: draft('a').target })).toBe(s);
  });

  test('operações: adicionar numera; mover reordena e renumera; remover', () => {
    let s = run(
      start(),
      { type: 'addOperation', draft: draft('a') },
      { type: 'addOperation', draft: draft('b') },
    );
    let ops = activeVariation(s).operations;
    expect(ops.map((o) => [o.order, (o as { value: string }).value])).toEqual([
      [0, 'a'],
      [1, 'b'],
    ]);
    s = reducer(s, { type: 'moveOperation', id: ops[1]!.id, to: 0 });
    ops = activeVariation(s).operations;
    expect(ops.map((o) => [o.order, (o as { value: string }).value])).toEqual([
      [0, 'b'],
      [1, 'a'],
    ]);
    s = reducer(s, { type: 'removeOperation', id: ops[0]!.id });
    expect(activeVariation(s).operations.map((o) => o.order)).toEqual([0]);
    expect(s.dirty).toBe(true);
  });

  test('desfazer/refazer; nova mudança limpa o refazer; trocar de aba não entra no histórico', () => {
    let s = run(
      start(),
      { type: 'addOperation', draft: draft('a') },
      { type: 'setCustom', field: 'customCSS', value: 'h1{}' },
    );
    s = reducer(s, { type: 'undo' });
    expect(activeVariation(s).customCSS).toBe('');
    expect(activeVariation(s).operations).toHaveLength(1);
    s = reducer(s, { type: 'redo' });
    expect(activeVariation(s).customCSS).toBe('h1{}');
    s = run(s, { type: 'undo' }, { type: 'addOperation', draft: draft('c') });
    expect(s.future).toEqual([]);
    const before = s.past.length;
    s = reducer(s, { type: 'selectVariation', id: s.experiment.variations[0]!.id });
    expect(s.past.length).toBe(before);
    expect(reducer({ ...s, past: [] }, { type: 'undo' }).experiment).toBe(s.experiment);
  });

  test('várias operações de uma vez (IA): numeradas em sequência e um passo só no desfazer', () => {
    let s = run(start(), { type: 'addOperation', draft: draft('a') });
    s = reducer(s, { type: 'addOperations', drafts: [draft('b'), draft('c')] });
    expect(activeVariation(s).operations.map((o) => [o.order, (o as { value: string }).value])).toEqual([
      [0, 'a'],
      [1, 'b'],
      [2, 'c'],
    ]);
    s = reducer(s, { type: 'undo' });
    expect(activeVariation(s).operations).toHaveLength(1);
    expect(reducer(s, { type: 'addOperations', drafts: [] })).toBe(s);
  });

  test('operações vão só para a variação ativa', () => {
    let s = start();
    const control = s.experiment.variations[0]!.id;
    s = run(s, { type: 'addOperation', draft: draft('a') }, { type: 'addVariation' });
    expect(activeVariation(s).name).toBe('Variação 2');
    s = run(s, { type: 'addOperation', draft: draft('x') }, { type: 'selectVariation', id: control });
    expect(activeVariation(s).operations).toEqual([]);
    expect(s.experiment.variations.map((v) => v.operations.length)).toEqual([0, 1, 1]);
  });

  test('updateOperation mantém id e ordem; setCustom igual não suja o histórico', () => {
    let s = reducer(start(), { type: 'addOperation', draft: draft('a') });
    const op = activeVariation(s).operations[0]!;
    s = reducer(s, { type: 'updateOperation', id: op.id, draft: draft('z') });
    expect(activeVariation(s).operations[0]).toMatchObject({ id: op.id, order: 0, value: 'z' });
    const len = s.past.length;
    s = reducer(s, { type: 'setCustom', field: 'customJS', value: '' });
    expect(s.past.length).toBe(len);
  });
});

describe('upsert (painel de propriedades)', () => {
  const style = (value: Record<string, string>): OperationDraft => ({
    type: 'setStyle',
    target: { selector: '.btn', alternates: [] },
    value,
  });

  test('setStyle no mesmo alvo faz merge numa única operação', () => {
    const s = run(
      start(),
      { type: 'upsertOperation', draft: style({ color: 'red' }) },
      { type: 'upsertOperation', draft: style({ 'font-size': '20px' }) },
      { type: 'upsertOperation', draft: style({ color: 'blue' }) },
    );
    expect(activeVariation(s).operations).toHaveLength(1);
    expect(activeVariation(s).operations[0]).toMatchObject({ value: { color: 'blue', 'font-size': '20px' } });
    expect(s.past).toHaveLength(3);
  });

  test('setAttribute por nome; alvo diferente cria outra operação', () => {
    const attr = (name: string, value: string, selector = '.btn'): OperationDraft => ({
      type: 'setAttribute',
      target: { selector, alternates: [] },
      value: { name, value },
    });
    const s = run(
      start(),
      { type: 'upsertOperation', draft: attr('href', '/a') },
      { type: 'upsertOperation', draft: attr('title', 'x') },
      { type: 'upsertOperation', draft: attr('href', '/b') },
      { type: 'upsertOperation', draft: attr('href', '/c', '#outro') },
    );
    expect(activeVariation(s).operations.map((o) => (o as { value: { value: string } }).value.value)).toEqual(
      ['/b', 'x', '/c'],
    );
  });

  test('coalesceKey junta edições seguidas numa entrada do histórico', () => {
    let s = start();
    for (const c of ['#100000', '#200000', '#300000'])
      s = reducer(s, { type: 'upsertOperation', draft: style({ color: c }), coalesceKey: 'color' });
    expect(s.past).toHaveLength(1);
    s = reducer(s, { type: 'undo' });
    expect(activeVariation(s).operations).toEqual([]);
  });
});

test('configurações: status, tráfego, metas e pesos entram no histórico', () => {
  let s = run(
    start(),
    { type: 'patchExperiment', patch: { status: 'running', traffic: 30 } },
    {
      type: 'patchExperiment',
      patch: { goals: [{ id: 'g', key: 'compra', type: 'click', selector: '.buy' }] },
    },
  );
  s = reducer(s, { type: 'setWeight', id: s.experiment.variations[0]!.id, weight: -5 });
  expect(s.experiment).toMatchObject({ status: 'running', traffic: 30, goals: [{ key: 'compra' }] });
  expect(s.experiment.variations.map((v) => v.weight)).toEqual([0, 100]);
  expect(reducer(s, { type: 'undo' }).experiment.variations[0]!.weight).toBe(50);
  // Feedback: 50 → 30 numa delas mostrava 63%/38%; agora a outra completa 100.
  s = reducer(s, { type: 'setWeight', id: s.experiment.variations[1]!.id, weight: 30 });
  expect(s.experiment.variations.map((v) => v.weight)).toEqual([70, 30]);
  s = reducer(s, { type: 'addVariation' });
  expect(s.experiment.variations.map((v) => v.weight)).toEqual([34, 33, 33]);
});

test('rebalance: os outros dividem o resto na proporção e a soma fica 100', () => {
  expect(rebalance([50, 25, 25], 0, 20)).toEqual([20, 40, 40]);
  expect(rebalance([100, 0, 0], 0, 40)).toEqual([40, 30, 30]);
  expect(rebalance([1, 1, 1, 1, 1, 1], 2, 50)).toEqual([10, 10, 50, 10, 10, 10]);
  expect(rebalance([50, 50], 1, 150)).toEqual([0, 100]);
});

test('MVT: edição vai para a opção ativa e as combinações são regeneradas', () => {
  let s = initialState(newExperiment(URL_, 'MVT', 'mvt'), URL_);
  expect(s.experiment.variations).toHaveLength(2); // 1 seção × 2 opções
  s = run(s, { type: 'addOperation', draft: draft('Título novo') });
  const opt = activeVariation(s);
  expect(opt.operations.map((o) => ('value' in o ? o.value : null))).toEqual(['Título novo']);
  const combo = s.experiment.variations.find(
    (v) => v.combination![s.experiment.sections![0]!.id] === opt.id,
  )!;
  expect(combo.operations.map((o) => ('value' in o ? o.value : null))).toEqual(['Título novo']);
  s = run(s, { type: 'addSection' }); // 2 × 2 = 4
  expect(s.experiment.variations).toHaveLength(4);
  const sec2 = s.experiment.sections![1]!.id;
  s = run(s, { type: 'addOption', sectionId: sec2 }); // 2 × 3 = 6
  expect(s.experiment.variations).toHaveLength(6);
  expect(new Set(s.experiment.variations.map((v) => v.id)).size).toBe(6);
  s = run(s, { type: 'renameMvt', id: sec2, name: 'Botão' });
  expect(s.experiment.sections![1]!.name).toBe('Botão');
  s = run(s, { type: 'removeMvt', id: sec2 });
  expect(s.experiment.variations).toHaveLength(2);
  // Desfazer volta as 6 combinações.
  s = run(s, { type: 'undo' });
  expect(s.experiment.variations).toHaveLength(6);
});

test('multipágina: cada página com as alterações dela, mesma variação; remover volta a página única', () => {
  const P2 = 'http://localhost:5180/produto.html';
  // Alteração feita antes de virar multipágina fica na 1ª página.
  let s = run(start(), { type: 'addOperation', draft: draft('home') }, { type: 'addPage', url: URL_ });
  expect(s.experiment.pages).toMatchObject([{ name: 'Página 1', url: URL_, match: { value: URL_ } }]);
  expect(s.experiment.segmentation.urls).toEqual([]);
  expect(pageOperations(s)).toHaveLength(1);

  // Página fora do funil: nada para editar, alteração ignorada.
  s = run(s, { type: 'setUrl', url: P2 }, { type: 'addOperation', draft: draft('ignorada') });
  expect(currentPage(s)).toBeUndefined();
  expect(pageOperations(s)).toEqual([]);
  expect(activeVariation(s).operations).toHaveLength(1);

  s = run(s, { type: 'addPage', url: P2 }, { type: 'addOperation', draft: draft('produto') });
  expect(currentPage(s)?.name).toBe('Página 2');
  const p2 = s.experiment.pages![1]!.id;
  expect(pageOperations(s).map((o) => [o.page, (o as { value: string }).value])).toEqual([[p2, 'produto']]);
  // Mesmo alvo e tipo na outra página não é "equivalente": cada página tem a sua.
  s = run(s, { type: 'upsertOperation', draft: draft('produto 2') });
  expect(pageOperations(s).map((o) => (o as { value: string }).value)).toEqual(['produto 2']);
  // Atualizar pelo painel mantém a página.
  s = run(s, { type: 'updateOperation', id: pageOperations(s)[0]!.id, draft: draft('produto 3') });
  expect(pageOperations(s)[0]!.page).toBe(p2);
  s = run(s, { type: 'setUrl', url: URL_ });
  expect(pageOperations(s).map((o) => (o as { value: string }).value)).toEqual(['home']);

  // Remover a página 2 leva as alterações dela; remover a última volta a página única com a regra dela.
  s = run(s, { type: 'removePage', id: p2 });
  expect(activeVariation(s).operations.map((o) => (o as { value: string }).value)).toEqual(['home']);
  s = run(s, { type: 'removePage', id: s.experiment.pages![0]!.id });
  expect(s.experiment.pages).toBeUndefined();
  expect(s.experiment.segmentation.urls).toEqual([{ match: 'exact', value: URL_, exclude: false }]);
  expect(activeVariation(s).operations[0]).not.toHaveProperty('page');
  s = run(s, { type: 'undo' });
  expect(s.experiment.pages).toHaveLength(1);
});
