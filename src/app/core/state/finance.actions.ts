import type { Category } from '../models/category.model';
import type { ScheduledTransaction } from '../models/scheduled-transaction.model';
import type { Transaction } from '../models/transaction.model';
import type {
  CreateCategoryPayload,
  CreateScheduledPayload,
  UpdateCategoryPayload,
  UpdateScheduledPayload,
} from '../domain/ports/finance.port';

const PREFIX = '[Finance]';

export class HydrateFinance {
  static readonly type = `${PREFIX} Hydrate`;
}

export class RefreshFinanceData {
  static readonly type = `${PREFIX} Refresh Data`;
}

export class AddTransaction {
  static readonly type = `${PREFIX} Add Transaction`;

  constructor(public readonly payload: Omit<Transaction, 'id'>) {}
}

export class DeleteTransaction {
  static readonly type = `${PREFIX} Delete Transaction`;

  constructor(public readonly id: number) {}
}

export class SetDashboardCategoryFilter {
  static readonly type = `${PREFIX} Set Dashboard Category`;

  constructor(public readonly categoryId: number | null) {}
}

export interface TransactionListFilters {
  categoryId: number | null;
  searchText: string;
  typeFilter: 'all' | 'entrada' | 'saida';
}

export class PatchTransactionListFilters {
  static readonly type = `${PREFIX} Patch List Filters`;

  constructor(public readonly patch: Partial<TransactionListFilters>) {}
}

export class AddCategory {
  static readonly type = `${PREFIX} Add Category`;

  constructor(public readonly payload: CreateCategoryPayload) {}
}

export class UpdateCategory {
  static readonly type = `${PREFIX} Update Category`;

  constructor(public readonly payload: UpdateCategoryPayload) {}
}

export class DeleteCategory {
  static readonly type = `${PREFIX} Delete Category`;

  constructor(public readonly id: number) {}
}

export class AddScheduledTransaction {
  static readonly type = `${PREFIX} Add Scheduled`;

  constructor(public readonly payload: CreateScheduledPayload) {}
}

export class UpdateScheduledTransaction {
  static readonly type = `${PREFIX} Update Scheduled`;

  constructor(public readonly payload: UpdateScheduledPayload) {}
}

export class DeleteScheduledTransaction {
  static readonly type = `${PREFIX} Delete Scheduled`;

  constructor(public readonly id: number) {}
}
