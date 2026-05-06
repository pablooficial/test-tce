/** Helpers de formatação centralizados para eventual i18n ou testes. */
export function formatTransactionType(type: 'entrada' | 'saida'): string {
  return type === 'entrada' ? 'Entrada' : 'Saída';
}
