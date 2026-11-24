import { expect, test } from 'vitest';
import { formName } from './Forms';

test('nome legível do formulário: id ou campos', () => {
  expect(formName('#newsletter-form', [])).toBe('Newsletter');
  expect(formName('#topo > div > form', [{ name: 'nome' }, { name: 'email' }])).toBe(
    'Formulário com nome, email',
  );
  expect(formName('#form', [])).toBe('Formulário');
});
