/** Auditoria de alterações em transação (1:N transactions → transaction_history). */
export interface TransactionHistory {
  id: number;
  userId: number;
  transactionId: number;
  changeDate: Date;
}
