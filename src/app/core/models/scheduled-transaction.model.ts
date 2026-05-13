/**
 * Transação agendada (lembrete / lançamento futuro).
 * Categoria obrigatória — alinhado ao modelo de domínio.
 */
export interface ScheduledTransaction {
  id: number;
  userId: number;
  description: string;
  amount: number;
  type: 'entrada' | 'saida';
  categoryId: number;
  /** Data prevista (execução / vencimento) */
  scheduledDate: Date;
}
