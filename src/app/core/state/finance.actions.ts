import type { Transaction } from '../models/transaction.model';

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
