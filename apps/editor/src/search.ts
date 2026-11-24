/** Texto de busca: sem acento, sem diferença de maiúsculas e com espaços normalizados. */
export const searchKey = (s: string) =>
  s.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/\s+/g, ' ').trim();
