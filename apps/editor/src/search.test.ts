import { expect, test } from 'vitest';
import { searchKey } from './search';

test('busca ignora acento, maiúsculas e espaços extras', () => {
  expect(searchKey('Título com  Benefício').includes(searchKey('titulo com beneficio'))).toBe(true);
  expect(searchKey('QA Lucas 1').includes(searchKey('  qa  lucas  '))).toBe(true);
});
