import type { Category } from '../../models/category.model';
import type { ScheduledTransaction } from '../../models/scheduled-transaction.model';
import type { Transaction } from '../../models/transaction.model';
import type { TransactionHistory } from '../../models/transaction-history.model';
import type { User } from '../../models/user.model';

export type CreateCategoryPayload = Omit<Category, 'id'>;

export type UpdateCategoryPayload = Partial<
  Pick<Category, 'name' | 'favorite' | 'color' | 'icon'>
> & { id: number };

export type CreateScheduledPayload = Omit<ScheduledTransaction, 'id'>;

export type UpdateScheduledPayload = Partial<
  Pick<ScheduledTransaction, 'description' | 'amount' | 'type' | 'categoryId' | 'scheduledDate'>
> & { id: number };

/** Porta de dados financeiros — implementação substituível (mock, HTTP, etc.). */
export interface FinancePort {
  getCurrentUser(): User;
  getCategories(): Category[];
  createCategory(payload: CreateCategoryPayload): Category;
  updateCategory(payload: UpdateCategoryPayload): Category | undefined;
  deleteCategory(id: number): boolean;

  /** Indica se a categoria pode ser excluída (sem transações nem agendamentos vinculados). */
  canDeleteCategory(id: number): boolean;

  listTransactions(): Transaction[];
  createTransaction(payload: Omit<Transaction, 'id'>): Transaction;
  findById(id: number): Transaction | undefined;
  deleteTransaction(id: number): boolean;

  listHistories(): TransactionHistory[];

  listScheduledTransactions(): ScheduledTransaction[];
  createScheduledTransaction(payload: CreateScheduledPayload): ScheduledTransaction;
  updateScheduledTransaction(payload: UpdateScheduledPayload): ScheduledTransaction | undefined;
  deleteScheduledTransaction(id: number): boolean;
}
