import type { Category } from '../../models/category.model';
import type { Transaction } from '../../models/transaction.model';
import type { TransactionHistory } from '../../models/transaction-history.model';

/** Porta de dados financeiros — implementação substituível (mock, HTTP, etc.). */
export interface FinancePort {
  getCategories(): Category[];
  listTransactions(): Transaction[];
  createTransaction(payload: Omit<Transaction, 'id'>): Transaction;
  findById(id: number): Transaction | undefined;
  deleteTransaction(id: number): boolean;
  listHistories(): TransactionHistory[];
}
